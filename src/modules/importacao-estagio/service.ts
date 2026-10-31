import * as XLSX from 'xlsx'

import { db } from '@/database/client'
import { estagio as estagioTable } from '@/database/schema'
import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'
import { finishProcessing, tryStartProcessing } from '@/modules/health/processing'
import { extrairMensagemErro, LIMITES_COLUNAS, truncarTexto } from '@/utils/error-messages'
import { formatDateISO } from '@/validation/parse-date'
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
// Tipos
// ---------------------------------------------------------------------------

interface DadosLinha {
  cargaHoraria: null | number
  codigoExterno: number
  convenio: null | string
  cursoCodigo: null | string
  cursoNome: null | string
  dataFechamento: null | string
  dataInicio: string
  dataPrevisaoEncerramento: null | string
  estudanteNome: null | string
  orientador: null | string
  planoAtividades: boolean | null
  situacao: string
  tipo: string
}

interface ErroLinha {
  column: null | string
  error: string
  registration: null | string
  rowNumber: number
  studentName: null | string
  value: null | string
}

// ---------------------------------------------------------------------------
// Service
// ---------------------------------------------------------------------------

export abstract class ImportacaoEstagioService {
  /**
   * Executa a importação de estágios a partir de um relatório XLSX.
   *
   * Fluxo:
   * 1. Parse e validação estrutural do XLSX (fora de transação), com os
   *    cabeçalhos do relatório normalizados para snake_case
   * 2. Operações de dados em transação: substituição completa — remove os
   *    registros anteriores e insere linha a linha, com erro de linha para
   *    `codigoExterno` duplicado dentro do próprio arquivo
   *
   * A tabela `estagio` é autônoma: a importação NÃO remove nem altera
   * estudantes, cursos, matrículas ou frequências. Durante toda a execução
   * o servidor fica em modo de processamento, com /health retornando 503
   * e as demais rotas bloqueadas pelo db-guard.
   */
  static async importar(
    buffer: ArrayBuffer,
    filename: string,
  ): Promise<{
    durationMs: number
    errors: ErroLinha[]
    filename: string
    processedRows: number
    status: string
    successRows: number
    totalRows: number
  }> {
    // --- Prevenção de concorrência (lock global compartilhado com os outros módulos de importação) ---
    if (!tryStartProcessing(`Importação de estágios: ${filename}`)) {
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
      } catch (error) {
        const detail = extrairMensagemErro(error)

        throw new ImportacaoArquivoCorrompidoError(detail)
      }

      if (workbook.SheetNames.length === 0) {
        throw new ImportacaoArquivoInvalidoError('O arquivo XLSX não contém nenhuma planilha')
      }

      const sheet = workbook.Sheets[workbook.SheetNames[0]]

      if (!sheet || !sheet['!ref']) {
        throw new ImportacaoArquivoInvalidoError('A planilha está vazia ou corrompida')
      }

      let linhasBrutas: unknown[][]

      try {
        linhasBrutas = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
          blankrows: false,
          header: 1,
        })
      } catch (error) {
        const detail = extrairMensagemErro(error)

        throw new ImportacaoArquivoCorrompidoError(`Erro ao converter linhas: ${detail}`)
      }

      if (linhasBrutas.length === 0) {
        throw new ImportacaoArquivoInvalidoError('A planilha está vazia ou corrompida')
      }

      const [linhaCabecalho, ...linhasDeDados] = linhasBrutas

      // --- 2. Cabeçalhos: normalização e validação das colunas ---
      const mapaColunas: { indice: number; nome: string }[] = []
      const indicesSemCabecalho: number[] = []

      for (const [indice, valor] of (linhaCabecalho ?? []).entries()) {
        const nome = normalizarCabecalho(this.cellToString(valor))

        if (nome) {
          mapaColunas.push({ indice, nome })
        } else {
          // Relatório real: a coluna de carga horária sai SEM cabeçalho
          // (o dado fica na célula de título vazia)
          indicesSemCabecalho.push(indice)
        }
      }

      const nomesColunas = mapaColunas.map((c) => c.nome)
      let colunasFaltantes = COLUNAS_OBRIGATORIAS.filter((coluna) => !nomesColunas.includes(coluna))
      const colunasExtras = nomesColunas.filter(
        (coluna) => !COLUNAS_OBRIGATORIAS.includes(coluna as (typeof COLUNAS_OBRIGATORIAS)[number]),
      )

      // Carga horária sem cabeçalho: quando é a única coluna sem título do
      // arquivo, atribui a posição dela ao campo `carga_horaria`
      const atribuiuCargaSemNome =
        colunasFaltantes.includes('carga_horaria') &&
        indicesSemCabecalho.length === 1 &&
        colunasExtras.length === 0

      if (atribuiuCargaSemNome) {
        mapaColunas.push({ indice: indicesSemCabecalho[0], nome: 'carga_horaria' })
        colunasFaltantes = colunasFaltantes.filter((coluna) => coluna !== 'carga_horaria')
      }

      // Colunas sem título restantes não podem ser identificadas — tratam-se
      // como coluna extra não reconhecida
      const indicesSemTituloRestantes = indicesSemCabecalho.length - (atribuiuCargaSemNome ? 1 : 0)

      if (indicesSemTituloRestantes > 0) {
        colunasExtras.push(`${indicesSemTituloRestantes} coluna(s) sem cabeçalho`)
      }

      if (colunasFaltantes.length > 0 || colunasExtras.length > 0) {
        throw new ImportacaoColunasInvalidasError(colunasFaltantes, colunasExtras)
      }

      const rawData: XLSXRow[] = linhasDeDados.map((linha) => {
        const objeto: XLSXRow = {}

        for (const { indice, nome } of mapaColunas) {
          objeto[nome] = this.cellToString(linha[indice])
        }

        return objeto
      })

      if (rawData.length === 0) {
        throw new ImportacaoArquivoInvalidoError('O arquivo XLSX não contém nenhuma linha de dados')
      }

      // --- 3. Transação de dados ---
      let processedRows = 0
      let successRows = 0

      await db.transaction(async (tx) => {
        transacaoIniciada = true

        // Remove registros antigos (importação substitui todos os dados)
        await tx.delete(estagioTable)

        // IDs externos já vistos nesta planilha — duplicado vira erro de linha
        const codigosNaPlanilha = new Set<number>()

        for (let i = 0; i < rawData.length; i++) {
          const row = rawData[i]
          const rowNumber = i + 2 // +2 = header + first data row

          try {
            const dados = this.extrairDadosLinha(row)

            if (codigosNaPlanilha.has(dados.codigoExterno)) {
              throw new Error(
                `Estágio já registrado nesta planilha para o ID externo "${dados.codigoExterno}" (linha duplicada)`,
              )
            }

            const [criado] = await tx.insert(estagioTable).values(dados).returning()

            if (!criado) {
              throw new Error('Falha ao criar estágio no banco')
            }

            codigosNaPlanilha.add(dados.codigoExterno)

            successRows++
            processedRows++
          } catch (error) {
            // Erro na linha → registra e continua
            processedRows++
            const errorMessage = extrairMensagemErro(error)

            erros.push({
              column: null,
              error: truncarTexto(errorMessage, LIMITES_COLUNAS.error) ?? '',
              registration: truncarTexto(
                this.cellToString(row.id).trim() || null,
                LIMITES_COLUNAS.registration,
              ),
              rowNumber,
              studentName: truncarTexto(
                this.cellToString(row.estudante).trim() || null,
                LIMITES_COLUNAS.studentName,
              ),
              value: null,
            })

            console.error(`[Importacao] Erro na linha ${rowNumber}:`, errorMessage)
          }
        }
      })

      // --- 4. Resultado ---
      const durationMs = Date.now() - startTime

      return {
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

  private static extrairDadosLinha(row: XLSXRow): DadosLinha {
    // ID externo — obrigatório, é a chave de idempotência
    const rawId = this.cellToString(row.id).trim()
    const codigoExterno = Number.parseInt(rawId, 10)

    if (Number.isNaN(codigoExterno) || codigoExterno < 1) {
      throw new Error(`ID externo inválido: "${rawId}"`)
    }

    const estudanteNome = this.textoOpcional(row.estudante, 'estudante', 255)

    if (!estudanteNome) {
      throw new Error('Nome do estudante é obrigatório')
    }

    const tipo = this.textoOpcional(row.tipo, 'tipo', 50)

    if (!tipo) {
      throw new Error('Tipo de estágio é obrigatório')
    }

    // Datas — obrigatória a de início, previsão/fechamento opcionais
    const rawInicio = this.cellToString(row.data_de_inicio)
    const dataInicio = formatDateISO(rawInicio)

    if (!dataInicio) {
      throw new Error(`Data de início inválida ou vazia: "${rawInicio}"`)
    }

    const rawPrevisao = this.cellToString(row.data_de_previsao_de_encerramento)
    const dataPrevisaoEncerramento = rawPrevisao ? formatDateISO(rawPrevisao) : null

    if (rawPrevisao && !dataPrevisaoEncerramento) {
      throw new Error(`Data de previsão de encerramento inválida: "${rawPrevisao}"`)
    }

    const rawFechamento = this.cellToString(row.data_fechamento)
    const dataFechamento = rawFechamento ? formatDateISO(rawFechamento) : null

    if (rawFechamento && !dataFechamento) {
      throw new Error(`Data de fechamento inválida: "${rawFechamento}"`)
    }

    // Lançamento do plano de atividades — "Sim"/"Não" do relatório
    const rawPlano = this.cellToString(row.lancamento_plano_de_atividades_avaliacao).trim()
    const planoNormalizado = rawPlano
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
    let planoAtividades: boolean | null = null

    if (planoNormalizado) {
      if (planoNormalizado === 'sim' || planoNormalizado === 's' || planoNormalizado === 'true') {
        planoAtividades = true
      } else if (
        planoNormalizado === 'nao' ||
        planoNormalizado === 'n' ||
        planoNormalizado === 'false'
      ) {
        planoAtividades = false
      } else {
        throw new Error(`Lançamento do plano de atividades inválido: "${rawPlano}"`)
      }
    }

    // Carga horária — número inteiro opcional
    const rawCarga = this.cellToString(row.carga_horaria).replace(',', '.').trim()
    let cargaHoraria: null | number = null

    if (rawCarga) {
      cargaHoraria = Number.parseInt(rawCarga, 10)

      if (Number.isNaN(cargaHoraria) || cargaHoraria < 0) {
        throw new Error(`Carga horária inválida: "${rawCarga}"`)
      }
    }

    // Curso — "098 - Técnico em Informática para Internet"
    const cursoTexto = sanitizeString(this.cellToString(row.curso))
    let cursoCodigo: null | string = null
    let cursoNome: null | string = cursoTexto || null

    if (cursoTexto) {
      const match = cursoTexto.match(/^(\d{1,9})\s*-\s*(.+)$/)

      if (match) {
        cursoCodigo = match[1]
        cursoNome = match[2].trim()
      }
    }

    const orientador = this.textoOpcional(row.orientador, 'orientador', 255)
    const convenio = this.textoOpcional(row.convenio, 'convênio', 255)

    // Situação do estágio — obrigatória (com padrão "Iniciado"). Extraída do
    // cabeçalho "Situ. Estágio" do relatório real (normalizado para situ_estagio).
    const situacao = this.textoOpcional(row.situ_estagio, 'situação do estágio', 50)

    return {
      cargaHoraria,
      codigoExterno,
      convenio,
      cursoCodigo,
      cursoNome,
      dataFechamento,
      dataInicio,
      dataPrevisaoEncerramento,
      estudanteNome,
      orientador,
      planoAtividades,
      situacao: situacao ?? 'Iniciado',
      tipo,
    }
  }

  /**
   * Normaliza o texto opcional de uma coluna. Não interpreta o conteúdo —
   * apenas remove espaços/caracteres de controle. Célula vazia vira `null`;
   * valores acima do limite da coluna geram erro de linha.
   */
  private static textoOpcional(val: unknown, campo: string, limite: number): null | string {
    const texto = sanitizeString(this.cellToString(val))

    if (!texto) return null

    if (texto.length > limite) {
      throw new Error(`Valor de ${campo} excede ${limite} caracteres`)
    }

    return texto
  }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Normaliza um cabeçalho do relatório para snake_case: remove acentos,
 * minúsculas e troca qualquer sequência não alfanumérica por `_`.
 * Ex.: "Data de início" → "data_de_inicio", "Ações" → "acoes".
 * As colunas de situação saem como "Situ. Estágio"/"Situ. Curso"
 * (→ situ_estagio/situ_curso) e a carga horária em coluna sem cabeçalho —
 * ambas tratadas
 * na validação estrutural abaixo.
 */
export function normalizarCabecalho(valor: string): string {
  return valor
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
}
