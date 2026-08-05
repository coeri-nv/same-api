import { eq } from 'drizzle-orm'
import * as XLSX from 'xlsx'

import { db } from '@/database/client'
import {
  curso as cursoTable,
  estudante as estudanteTable,
  frequencia as frequenciaTable,
  importReportError as importReportErrorTable,
  importReport as importReportTable,
  matricula as matriculaTable,
} from '@/database/schema'
import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'
import { clearProcessing, setProcessing } from '@/modules/health/processing'
import { batchInsert } from '@/utils/batch-insert'
import { extrairMensagemErro, LIMITES_COLUNAS, truncarTexto } from '@/utils/error-messages'
import { formatDateISO, parseDateFlexivel } from '@/validation/parse-date'
import { sanitizeString } from '@/validation/sanitize'

import type {
  CreateImportReportDTO,
  CreateImportReportErrorDTO,
  UpdateImportReportDTO,
  XLSXRow,
} from './dtos'
import type { ImportReportErrorResponseDTO } from './mappers'
import type { ImportReportWithErrorsResult } from './repository'

import { COLUNAS_OBRIGATORIAS } from './dtos'
import {
  ImportacaoArquivoCorrompidoError,
  ImportacaoArquivoInvalidoError,
  ImportacaoColunasInvalidasError,
  ImportacaoConcorrenteError,
  ImportacaoReportError,
  ImportacaoReportNotFoundError,
} from './errors'
import { ImportacaoMatriculaRepository } from './repository'

// ---------------------------------------------------------------------------
// Tipos
// ---------------------------------------------------------------------------

interface CursoCache {
  id: string
  matrizVinculo: number
  nome: string
  prazoIntegralizacaoSemestres: number
  prazoLimiteIntegralizacaoSemestres: number
}

interface DadosLinha {
  atividadeComplementar: boolean
  celular: null | string
  codigoMatricula: string
  dataIngresso: string
  dataProvavelConclusao: string
  email: string
  estagio: boolean
  integralizacaoPorcentagemDisciplinas: number
  nome: string
  nomeSocial: null | string
  periodoAtual: number
  periodoEntrada: string
  situacao: string
  tcc: boolean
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
// Import Report Repository (inline)
// ---------------------------------------------------------------------------

const ImportReportRepository = {
  async addManyErrors(data: CreateImportReportErrorDTO[]) {
    await batchInsert(importReportErrorTable, data)
  },

  async create(data: CreateImportReportDTO) {
    const [created] = await db.insert(importReportTable).values(data).returning()
    return created ?? null
  },

  async update(id: string, data: UpdateImportReportDTO) {
    const [updated] = await db
      .update(importReportTable)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(importReportTable.id, id))
      .returning()

    return updated ?? null
  },
}

// ---------------------------------------------------------------------------
// Service
// ---------------------------------------------------------------------------

let importacaoEmAndamento = false

export abstract class ImportacaoMatriculaService {
  /**
   * Busca os erros de um relatório de importação específico.
   */
  static async buscarErrosPorRelatorioId(
    reportId: string,
  ): Promise<ImportReportErrorResponseDTO[]> {
    // Verifica se o relatório existe
    const report = await ImportacaoMatriculaRepository.findReportById(reportId)

    if (!report) {
      throw new ImportacaoReportNotFoundError()
    }

    return await ImportacaoMatriculaRepository.findErrorsByReportId(reportId)
  }

  // -----------------------------------------------------------------------
  // Consultas
  // -----------------------------------------------------------------------

  /**
   * Busca um relatório de importação pelo ID, incluindo seus erros.
   */
  static async buscarRelatorioPorId(id: string): Promise<ImportReportWithErrorsResult> {
    const result = await ImportacaoMatriculaRepository.findReportWithErrors(id)

    if (!result) {
      throw new ImportacaoReportNotFoundError()
    }

    return result
  }

  /**
   * Executa a importação completa de matrículas a partir de um arquivo XLSX.
   *
   * Fluxo:
   * 1. Parse e validação estrutural do XLSX (fora de transação)
   * 2. Criação do relatório de importação (fora de transação)
   * 3. Operações de dados em transação: exclusão de registros antigos +
   *    processamento linha a linha com criação de cursos/estudantes/matrículas
   * 4. Atualização final do relatório com contagens e erros
   *
   * Durante toda a execução o servidor fica em modo de processamento,
   * com /health retornando 503 e as demais rotas bloqueadas pelo db-guard.
   */
  static async importar(buffer: ArrayBuffer, filename: string) {
    // --- Prevenção de concorrência ---
    if (importacaoEmAndamento) {
      throw new ImportacaoConcorrenteError()
    }
    importacaoEmAndamento = true

    setProcessing(`Importação de matrículas: ${filename}`)

    let reportId: null | string = null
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

      // --- 3. Criar relatório de importação ---
      const report = await ImportReportRepository.create({ filename })

      if (!report) {
        throw new ImportacaoReportError()
      }

      reportId = report.id

      // --- 4. Carregar cursos existentes (preservados) ---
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

          try {
            const ok = await this.processarLinha(tx, row, rowNumber, cursoCache, estudanteCache)

            if (ok) {
              successRows++
            }

            processedRows++

            // Atualiza contagem no relatório a cada 50 linhas
            if (processedRows % 50 === 0) {
              await ImportReportRepository.update(reportId as string, {
                processedRows,
              })
            }
          } catch (error) {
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

      // --- 6. Persistir erros e finalizar relatório ---
      const durationMs = Date.now() - startTime

      await ImportReportRepository.addManyErrors(
        erros.map((e) => ({
          column: e.column,
          error: e.error,
          registration: e.registration,
          reportId: reportId as string,
          rowNumber: e.rowNumber,
          studentName: e.studentName,
          value: e.value,
        })),
      )

      // Quantos cursos foram criados durante esta importação
      const coursesCreated = cursoCache.size - cursosExistentes.length

      // A transação foi concluída → status 'success' mesmo com erros de linha
      await ImportReportRepository.update(reportId, {
        durationMs,
        failedRows: erros.length,
        finishedAt: new Date(),
        processedRows,
        status: 'success',
        successRows,
        totalRows: rawData.length,
      })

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
        reportId,
        status: 'success',
        successRows,
        totalRows: rawData.length,
      }
    } catch (error) {
      // Erro fatal — a transação foi revertida (rollback automático do PostgreSQL)
      // se `transacaoIniciada === true`, o banco já voltou ao estado anterior.
      // Se `transacaoIniciada === false`, o erro ocorreu antes de qualquer
      // modificação no banco (nada a reverter).
      if (reportId) {
        const durationMs = Date.now() - startTime
        const errorMessage =
          truncarTexto(extrairMensagemErro(error), LIMITES_COLUNAS.reportError) ?? ''

        // Persiste erros de linha mesmo em caso de falha fatal
        await ImportReportRepository.addManyErrors(
          erros.map((e) => ({
            column: e.column,
            error: e.error,
            registration: e.registration,
            reportId: reportId as string,
            rowNumber: e.rowNumber,
            studentName: e.studentName,
            value: e.value,
          })),
        )

        await ImportReportRepository.update(reportId, {
          durationMs,
          errorMessage,
          failedRows: erros.length,
          finishedAt: new Date(),
          status: 'failed',
        }).catch((updateError) => {
          console.error('[Importacao] Erro ao atualizar relatório após falha:', updateError)
        })
      }

      // Se a transação foi iniciada, o PostgreSQL já fez rollback automático.
      // Encapsulamos o erro original com rollback para a API responder
      // explicitamente.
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
      importacaoEmAndamento = false
      clearProcessing()
      console.log(`[Importacao] Finalizada: ${filename} (${Date.now() - startTime}ms)`)
    }
  }

  /**
   * Lista todos os relatórios de importação, ordenados do mais recente para o mais antigo.
   */
  static async listarRelatorios() {
    return await ImportacaoMatriculaRepository.findReports()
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

    // Booleanos
    const toBoolean = (val: unknown): boolean => {
      const str = this.cellToString(val)
      if (!str) return false
      const v = str.toLowerCase().trim()
      return ['1', 's', 'sim', 'true', 'y', 'yes'].includes(v)
    }

    const atividadeComplementar = toBoolean(row.atividade_complementar)
    const estagio = toBoolean(row.estagio)
    const tcc = toBoolean(row.tcc)

    // Integralização — aceita tanto número quanto string
    const rawIntegralizacao = this.cellToString(row.integralizacao_porcentagem_disciplinas)
    const integralizacaoStr = rawIntegralizacao.replace(',', '.').trim()
    const integralizacao = Number.parseFloat(integralizacaoStr)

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
  // Extração e validação de dados da linha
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

  // -----------------------------------------------------------------------
  // Inferência de prazo de integralização
  // -----------------------------------------------------------------------

  private static async processarLinha(
    tx: TxClient,
    row: XLSXRow,
    rowNumber: number,
    cursoCache: Map<string, CursoCache>,
    estudanteCache: Map<string, EstudanteCache>,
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
}
