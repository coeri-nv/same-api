import * as XLSX from 'xlsx'

import { db } from '@/database/client'
import {
  curso as cursoTable,
  estudante as estudanteTable,
  frequencia as frequenciaTable,
  matricula as matriculaTable,
} from '@/database/schema'
import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'
import { finishProcessing, tryStartProcessing } from '@/modules/health/processing'
import { extrairMensagemErro, LIMITES_COLUNAS, truncarTexto } from '@/utils/error-messages'
import { formatDateISO, parseDateFlexivel } from '@/validation/parse-date'
import { sanitizeString } from '@/validation/sanitize'

import type { XLSXRow } from './dtos'

import { COLUNAS_OBRIGATORIAS } from './dtos'
import {
  ImportacaoArquivoCorrompidoError,
  ImportacaoArquivoInvalidoError,
  ImportacaoColunasInvalidasError,
  ImportacaoConcorrenteError,
} from './errors'

// ---------------------------------------------------------------------------
// Constantes
// ---------------------------------------------------------------------------

/** Limite da coluna de texto livre usada em tcc/estagio/atividade_complementar. */
const STATUS_MAX_LENGTH = 255

// ---------------------------------------------------------------------------
// Tipos
// ---------------------------------------------------------------------------

interface AlteracoesCache {
  cursos: string[]
  estudantes: string[]
}

interface CursoCache {
  id: string
  matrizVinculo: number
  nome: string
  prazoIntegralizacaoSemestres: number
  prazoLimiteIntegralizacaoSemestres: number
}

interface DadosLinha {
  atividadeComplementar: null | string
  celular: null | string
  codigoMatricula: string
  dataIngresso: string
  dataProvavelConclusao: string
  email: string
  estagio: null | string
  integralizacaoPorcentagemDisciplinas: number
  nome: string
  nomeSocial: null | string
  periodoAtual: number
  periodoEntrada: string
  situacao: string
  tcc: null | string
  ultimaModificacaoStatus: Date | null
}

interface ErroLinha {
  column: null | string
  error: string
  registration: null | string
  rowNumber: number
  studentName: null | string
  value: null | string
}

interface EstudanteCache {
  id: string
}

type TxClient = Parameters<Parameters<typeof db.transaction>[0]>[0]

// ---------------------------------------------------------------------------
// Service
// ---------------------------------------------------------------------------

export abstract class ImportacaoMatriculaService {
  /**
   * Executa a importação completa de matrículas a partir de um arquivo XLSX.
   *
   * Fluxo:
   * 1. Parse e validação estrutural do XLSX (fora de transação)
   * 2. Carregamento dos cursos existentes (preservados)
   * 3. Operações de dados em transação: exclusão de registros antigos +
   *    processamento linha a linha com criação de cursos/estudantes/matrículas
   *
   * Durante toda a execução o servidor fica em modo de processamento,
   * com /health retornando 503 e as demais rotas bloqueadas pelo db-guard.
   */
  static async importar(buffer: ArrayBuffer, filename: string) {
    // --- Prevenção de concorrência (lock global compartilhado com o módulo de frequências) ---
    if (!tryStartProcessing(`Importação de matrículas: ${filename}`)) {
      throw new ImportacaoConcorrenteError()
    }

    const startTime = Date.now()
    const erros: ErroLinha[] = []
    let transacaoIniciada = false

    try {
      // --- 1. Parse do XLSX ---
      let workbook: XLSX.WorkBook

      try {
        workbook = XLSX.read(buffer, { type: 'array' })
      } catch (parseError) {
        const detail =
          parseError instanceof Error ? parseError.message : 'Não foi possível ler o arquivo'
        throw new ImportacaoArquivoCorrompidoError(detail)
      }

      const sheetName = workbook.SheetNames[0]

      if (!sheetName) {
        throw new ImportacaoArquivoInvalidoError('O arquivo XLSX não contém nenhuma planilha')
      }

      const sheet = workbook.Sheets[sheetName]

      if (!sheet || !sheet['!ref']) {
        throw new ImportacaoArquivoInvalidoError('A planilha está vazia ou corrompida')
      }

      let rawData: XLSXRow[]

      try {
        rawData = XLSX.utils.sheet_to_json<XLSXRow>(sheet, {
          defval: '',
          raw: false,
        })
      } catch (parseError) {
        const detail =
          parseError instanceof Error ? parseError.message : 'Erro ao extrair dados da planilha'
        throw new ImportacaoArquivoCorrompidoError(`Erro ao converter linhas: ${detail}`)
      }

      if (!Array.isArray(rawData) || rawData.length === 0) {
        throw new ImportacaoArquivoInvalidoError('O arquivo XLSX não contém nenhuma linha de dados')
      }

      // --- 2. Validação da primeira linha (cabeçalho) ---
      const primeiraLinha = rawData[0]

      if (typeof primeiraLinha !== 'object' || primeiraLinha === null) {
        throw new ImportacaoArquivoInvalidoError(
          'A primeira linha do arquivo (cabeçalho) é inválida',
        )
      }

      const colunasArquivo = new Set(Object.keys(primeiraLinha).map((k) => k.trim().toLowerCase()))

      const colunasFaltantes = COLUNAS_OBRIGATORIAS.filter(
        (col) => !colunasArquivo.has(col.toLowerCase()),
      )

      const colunasReconhecidas = new Set(COLUNAS_OBRIGATORIAS.map((c) => c.toLowerCase()))
      const colunasExtras = [...colunasArquivo].filter((col) => !colunasReconhecidas.has(col))

      if (colunasFaltantes.length > 0 || colunasExtras.length > 0) {
        throw new ImportacaoColunasInvalidasError(colunasFaltantes, colunasExtras)
      }

      // --- 3. Carregar cursos existentes (preservados) ---
      const cursosExistentes = await db.select().from(cursoTable)
      const cursoCache = new Map<string, CursoCache>()
      for (const c of cursosExistentes) {
        const key = `${c.nome.toLowerCase().trim()}|${c.matrizVinculo}`
        cursoCache.set(key, {
          id: c.id,
          matrizVinculo: c.matrizVinculo,
          nome: c.nome,
          prazoIntegralizacaoSemestres: c.prazoIntegralizacaoSemestres,
          prazoLimiteIntegralizacaoSemestres: c.prazoLimiteIntegralizacaoSemestres,
        })
      }

      // --- 4. Deduplicação por código de matrícula (a última ocorrência vence) ---
      //
      // A importação apaga todas as matrículas antes de inserir, então a única
      // forma de violar `matricula_codigo_matricula_unique` é o próprio arquivo
      // repetir o mesmo código em mais de uma linha. As linhas anteriores são
      // descartadas aqui (fora da transação) e reportadas na resposta.
      const descartadas = this.deduplicarPorCodigo(rawData)

      // --- 5. Transação de dados ---
      let successRows = 0
      let processedRows = 0

      await db.transaction(async (tx) => {
        transacaoIniciada = true
        // Remove registros antigos (ordem explícita para clareza, sem depender só de CASCADE)
        await tx.delete(frequenciaTable)
        await tx.delete(matriculaTable)
        await tx.delete(estudanteTable)

        // Cache de estudantes por email (evita duplicidade no mesmo arquivo)
        const estudanteCache = new Map<string, EstudanteCache>()

        // Processa cada linha
        for (let i = 0; i < rawData.length; i++) {
          const row = rawData[i]
          const rowNumber = i + 2 // +2 = header + first data row
          const descartada = descartadas.get(i)

          // Código repetido no arquivo: vale apenas a última ocorrência
          if (descartada) {
            processedRows++

            erros.push({
              column: 'matricula',
              error:
                `Matrícula "${descartada.codigo}" duplicada no arquivo — mantida a última ` +
                `ocorrência (linha ${descartada.mantidaNaLinha})`,
              registration: truncarTexto(descartada.codigo, LIMITES_COLUNAS.registration),
              rowNumber,
              studentName: truncarTexto(
                row.nome_estudante?.trim() ?? null,
                LIMITES_COLUNAS.studentName,
              ),
              value: truncarTexto(descartada.codigo, LIMITES_COLUNAS.value),
            })

            console.log(
              `[Importacao] Matrícula duplicada: linha ${rowNumber} descartada ` +
                `(mantida a linha ${descartada.mantidaNaLinha}, código ${descartada.codigo})`,
            )
            continue
          }

          // Cada linha roda em um savepoint: se o banco rejeitar a inserção, o
          // rollback desfaz só esta linha e as seguintes continuam. Sem isso, o
          // primeiro erro aborta a transação e todas as linhas seguintes falham
          // com 25P02 ("current transaction is aborted").
          const alteracoesCache: AlteracoesCache = { cursos: [], estudantes: [] }

          try {
            const ok = await tx.transaction((txLinha) =>
              this.processarLinha(
                txLinha,
                row,
                rowNumber,
                cursoCache,
                estudanteCache,
                alteracoesCache,
              ),
            )

            if (ok) {
              successRows++
            }

            processedRows++
          } catch (error) {
            // O savepoint foi revertido: desfaz também o que esta linha
            // adicionou aos caches, senão as próximas linhas reutilizariam
            // curso/estudante que não existem mais no banco
            for (const cursoKey of alteracoesCache.cursos) {
              cursoCache.delete(cursoKey)
            }

            for (const emailKey of alteracoesCache.estudantes) {
              estudanteCache.delete(emailKey)
            }

            // Erro inesperado na linha → registra e continua
            processedRows++
            const errorMessage = extrairMensagemErro(error)

            erros.push({
              column: null,
              error: truncarTexto(errorMessage, LIMITES_COLUNAS.error) ?? '',
              registration: truncarTexto(
                row.matricula?.trim() ?? null,
                LIMITES_COLUNAS.registration,
              ),
              rowNumber,
              studentName: truncarTexto(
                row.nome_estudante?.trim() ?? null,
                LIMITES_COLUNAS.studentName,
              ),
              value: null,
            })

            console.error(
              `[Importacao] Erro na linha ${rowNumber} (${row.nome_estudante ?? 'N/A'}):`,
              errorMessage,
            )
          }
        }
      })

      // --- 5. Resultado ---
      const durationMs = Date.now() - startTime

      // Quantos cursos foram criados durante esta importação
      const coursesCreated = cursoCache.size - cursosExistentes.length

      return {
        coursesCreated,
        durationMs,
        errors: erros.map((e) => ({
          column: e.column,
          error: e.error,
          registration: e.registration,
          rowNumber: e.rowNumber,
          studentName: e.studentName,
          value: e.value,
        })),
        filename,
        processedRows,
        status: 'success',
        successRows,
        totalRows: rawData.length,
      }
    } catch (error) {
      // Erro fatal — a transação foi revertida (rollback automático do PostgreSQL)
      // se `transacaoIniciada === true`, o banco já voltou ao estado anterior.
      // Se `transacaoIniciada === false`, o erro ocorreu antes de qualquer
      // modificação no banco (nada a reverter).
      if (
        error instanceof AppError &&
        typeof error.details === 'object' &&
        error.details !== null
      ) {
        // Mutação segura: todas as classes de erro passam { rollback } como objeto
        ;(error.details as Record<string, unknown>).rollback = transacaoIniciada
        throw error
      }

      // Erro genérico (não AppError ou sem details) — encapsula em AppError
      throw new AppError(
        ErrorCode.INTERNAL_ERROR,
        extrairMensagemErro(error),
        HttpStatusCode.INTERNAL_SERVER_ERROR,
        { rollback: transacaoIniciada },
      )
    } finally {
      finishProcessing()
      console.log(`[Importacao] Finalizada: ${filename} (${Date.now() - startTime}ms)`)
    }
  }

  // -----------------------------------------------------------------------
  // Processamento de uma única linha (dentro da transação)
  // -----------------------------------------------------------------------

  /** Converte qualquer valor de célula XLSX para string de forma segura. */
  private static cellToString(val: unknown): string {
    if (val === null || val === undefined) return ''
    if (typeof val === 'string') return val
    if (typeof val === 'number') return String(val)
    if (typeof val === 'boolean') return val ? 'sim' : 'não'
    if (val instanceof Date) return val.toISOString().split('T')[0]
    return String(val)
  }

  /**
   * Mapeia as linhas descartadas por terem código de matrícula repetido.
   *
   * Vale sempre a ÚLTIMA ocorrência do código no arquivo (a linha mais abaixo):
   * as anteriores são ignoradas e reportadas na resposta da importação.
   * Linhas sem código continuam no fluxo normal para que a validação
   * "Matrícula (código) é obrigatório" seja registrada como erro de linha.
   */
  private static deduplicarPorCodigo(
    rawData: XLSXRow[],
  ): Map<number, { codigo: string; mantidaNaLinha: number }> {
    const ultimaOcorrencia = new Map<string, number>()

    for (let i = 0; i < rawData.length; i++) {
      const codigo = this.cellToString(rawData[i].matricula).trim()

      if (codigo) {
        ultimaOcorrencia.set(codigo, i)
      }
    }

    const descartadas = new Map<number, { codigo: string; mantidaNaLinha: number }>()

    for (let i = 0; i < rawData.length; i++) {
      const codigo = this.cellToString(rawData[i].matricula).trim()

      if (!codigo) continue

      const ultima = ultimaOcorrencia.get(codigo)

      if (ultima !== i) {
        descartadas.set(i, { codigo, mantidaNaLinha: (ultima ?? i) + 2 })
      }
    }

    return descartadas
  }

  // -----------------------------------------------------------------------
  // Extração e validação de dados da linha
  // -----------------------------------------------------------------------

  private static extrairDadosLinha(row: XLSXRow): DadosLinha {
    const nome = sanitizeString(this.cellToString(row.nome_estudante))
    const email = this.cellToString(row.email_institucional).toLowerCase().trim()
    const codigoMatricula = this.cellToString(row.matricula).trim()
    const periodoEntrada = this.cellToString(row.periodo_entrada).trim()

    const rawDataIngresso = this.cellToString(row.data_de_ingresso)
    const rawDataConclusao = this.cellToString(row.data_provavel_conclusao)

    const dataIngresso = formatDateISO(rawDataIngresso) ?? rawDataIngresso
    const dataProvavelConclusao = formatDateISO(rawDataConclusao) ?? rawDataConclusao

    const situacao = sanitizeString(this.cellToString(row.situacao)) || 'Em curso'

    if (!nome) {
      throw new Error('Nome do estudante é obrigatório')
    }

    if (!email || !email.includes('@')) {
      throw new Error(
        `Email institucional inválido: "${this.cellToString(row.email_institucional)}"`,
      )
    }

    if (!codigoMatricula) {
      throw new Error('Matrícula (código) é obrigatório')
    }

    if (!dataIngresso) {
      throw new Error(`Data de ingresso inválida ou vazia: "${rawDataIngresso}"`)
    }

    if (!periodoEntrada) {
      throw new Error('Período de entrada é obrigatório')
    }

    if (!dataProvavelConclusao) {
      throw new Error(`Data provável de conclusão inválida ou vazia: "${rawDataConclusao}"`)
    }

    // Acompanhamento de TCC, estágio e atividades complementares — texto livre
    // vindo da planilha (ex.: "Aprovado por Nota", "Em curso", "Concluído").
    // Não há vocabulário fixo: o valor é preservado como veio; célula vazia vira null.
    const atividadeComplementar = this.statusText(
      row.atividade_complementar,
      'atividade complementar',
    )
    const estagio = this.statusText(row.estagio, 'estágio')
    const tcc = this.statusText(row.tcc, 'TCC')

    // Integralização — aceita tanto número quanto string; célula vazia/nula vale 0
    const rawIntegralizacao = this.cellToString(row.integralizacao_porcentagem_disciplinas).trim()
    const integralizacao =
      rawIntegralizacao === '' ? 0 : Number.parseFloat(rawIntegralizacao.replace(',', '.'))

    if (Number.isNaN(integralizacao) || integralizacao < 0 || integralizacao > 100) {
      throw new Error(`Porcentagem de integralização inválida: "${rawIntegralizacao}"`)
    }

    // Período atual — aceita número (ex.: 3) ou string (ex.: "3")
    const rawPeriodoAtual = this.cellToString(row.periodo_atual)
    const periodoAtual = Number.parseInt(rawPeriodoAtual || '1', 10)
    if (Number.isNaN(periodoAtual) || periodoAtual < 1) {
      throw new Error(`Período atual inválido: "${rawPeriodoAtual}"`)
    }

    const celular = this.cellToString(row.celular).trim() || null
    const nomeSocial = this.cellToString(row.nome_social).trim() || null

    const ultimaModificacaoStatus = parseDateFlexivel(
      this.cellToString(row.ultima_modificacao_status),
    )

    return {
      atividadeComplementar,
      celular,
      codigoMatricula,
      dataIngresso,
      dataProvavelConclusao,
      email,
      estagio,
      integralizacaoPorcentagemDisciplinas: integralizacao,
      nome,
      nomeSocial,
      periodoAtual,
      periodoEntrada,
      situacao,
      tcc,
      ultimaModificacaoStatus,
    }
  }

  // -----------------------------------------------------------------------
  // Inferência de prazo de integralização
  // -----------------------------------------------------------------------

  private static inferirPrazoIntegralizacao(nomeCurso: string): number {
    const nome = nomeCurso
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')

    if (nome.includes('medicina')) return 12

    const cursos10Semestres = [
      'direito',
      'engenharia civil',
      'engenharia eletrica',
      'engenharia mecanica',
      'engenharia de producao',
      'engenharia quimica',
      'arquitetura',
      'psicologia',
      'farmacia',
      'odontologia',
      'veterinaria',
    ]
    if (cursos10Semestres.some((c) => nome.includes(c))) return 10

    const cursos4Semestres = [
      'analise e desenvolvimento de sistemas',
      'gestao de rh',
      'gestao financeira',
      'logistica',
      'marketing',
      'processos gerenciais',
      'tecnologo',
    ]
    if (cursos4Semestres.some((c) => nome.includes(c))) return 4

    return 8
  }

  private static async processarLinha(
    tx: TxClient,
    row: XLSXRow,
    rowNumber: number,
    cursoCache: Map<string, CursoCache>,
    estudanteCache: Map<string, EstudanteCache>,
    alteracoesCache: AlteracoesCache,
  ): Promise<boolean> {
    // Extrair dados da linha (lança erro se inválido)
    const dados = this.extrairDadosLinha(row)

    // --- Curso: buscar existente ou criar ---
    const cursoNome = sanitizeString(row.curso ?? '')
      .toLowerCase()
      .trim()
    const matrizVinculo = Number(row.matriz_de_vinculo ?? '0')

    if (!cursoNome || !matrizVinculo || matrizVinculo < 1) {
      // Erros de validação são registrados como exceções para o caller tratar
      throw new Error(
        `Nome do curso ou matriz de vínculo inválidos: curso="${row.curso}", matriz="${row.matriz_de_vinculo}"`,
      )
    }

    const cursoKey = `${cursoNome}|${matrizVinculo}`
    let curso = cursoCache.get(cursoKey)

    if (!curso) {
      // Cria o curso dentro da transação
      const prazoIntegralizacao = this.inferirPrazoIntegralizacao(cursoNome)
      const prazoLimite = prazoIntegralizacao + 4

      const [novoCurso] = await tx
        .insert(cursoTable)
        .values({
          matrizVinculo,
          nome: row.curso ?? '',
          prazoIntegralizacaoSemestres: prazoIntegralizacao,
          prazoLimiteIntegralizacaoSemestres: prazoLimite,
        })
        .returning()

      if (!novoCurso) {
        throw new Error(`Falha ao criar curso "${row.curso}" no banco`)
      }

      curso = {
        id: novoCurso.id,
        matrizVinculo: novoCurso.matrizVinculo,
        nome: novoCurso.nome,
        prazoIntegralizacaoSemestres: novoCurso.prazoIntegralizacaoSemestres,
        prazoLimiteIntegralizacaoSemestres: novoCurso.prazoLimiteIntegralizacaoSemestres,
      }
      cursoCache.set(cursoKey, curso)
      alteracoesCache.cursos.push(cursoKey)

      console.log(
        `[Importacao] Curso criado automaticamente: ${novoCurso.nome} (matriz ${novoCurso.matrizVinculo})`,
      )
    }

    // --- Estudante: buscar no cache por email ou criar ---
    const emailKey = dados.email
    let estudante = estudanteCache.get(emailKey)

    if (!estudante) {
      const [novoEstudante] = await tx
        .insert(estudanteTable)
        .values({
          celular: dados.celular,
          email: dados.email,
          nome: dados.nome,
          nomeSocial: dados.nomeSocial,
        })
        .returning()

      if (!novoEstudante) {
        throw new Error('Falha ao criar estudante no banco')
      }

      estudante = { id: novoEstudante.id }
      estudanteCache.set(emailKey, estudante)
      alteracoesCache.estudantes.push(emailKey)

      console.log(`[Importacao] Estudante criado: ${dados.nome} (${dados.email})`)
    } else {
      console.log(
        `[Importacao] Estudante reutilizado via email duplicado: ${dados.nome} (${dados.email}) -> estudanteId: ${estudante.id}`,
      )
    }

    // --- Matrícula: criar dentro da transação ---
    const [novaMatricula] = await tx
      .insert(matriculaTable)
      .values({
        atividadeComplementar: dados.atividadeComplementar,
        codigoMatricula: dados.codigoMatricula,
        cursoId: curso.id,
        dataIngresso: dados.dataIngresso,
        dataProvavelConclusao: dados.dataProvavelConclusao,
        estagio: dados.estagio,
        estudanteId: estudante.id,
        integralizacaoPorcentagemDisciplinas: dados.integralizacaoPorcentagemDisciplinas,
        periodoAtual: dados.periodoAtual,
        periodoEntrada: dados.periodoEntrada,
        situacao: dados.situacao,
        tcc: dados.tcc,
        ultimaModificacaoStatus: dados.ultimaModificacaoStatus,
      })
      .returning()

    if (!novaMatricula) {
      throw new Error('Falha ao criar matrícula no banco')
    }

    return true
  }

  /**
   * Normaliza o texto de acompanhamento (TCC/estágio/atividade complementar).
   * Não interpreta o conteúdo — apenas remove espaços/caracteres de controle.
   * Célula vazia vira `null`; valores acima do limite da coluna geram erro de linha.
   */
  private static statusText(val: unknown, campo: string): null | string {
    const texto = sanitizeString(this.cellToString(val))

    if (!texto) return null

    if (texto.length > STATUS_MAX_LENGTH) {
      throw new Error(`Valor de ${campo} excede ${STATUS_MAX_LENGTH} caracteres`)
    }

    return texto
  }
}
