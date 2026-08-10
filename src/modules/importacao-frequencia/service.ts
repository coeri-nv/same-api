import { and, eq } from 'drizzle-orm'
import * as XLSX from 'xlsx'

import { db } from '@/database/client'
import { frequencia as frequenciaTable } from '@/database/schema'
import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'
import { finishProcessing, tryStartProcessing } from '@/modules/health/processing'
import { extrairMensagemErro, LIMITES_COLUNAS, truncarTexto } from '@/utils/error-messages'
import { sanitizeString } from '@/validation/sanitize'

import type { XLSXRow } from './dtos'

import { COLUNAS_OBRIGATORIAS } from './dtos'
import {
  ImportacaoArquivoCorrompidoError,
  ImportacaoArquivoInvalidoError,
  ImportacaoColunasInvalidasError,
  ImportacaoConcorrenteError,
} from './errors'
import { ImportacaoFrequenciaRepository } from './repository'

// ---------------------------------------------------------------------------
// Tipos
// ---------------------------------------------------------------------------

interface DadosLinha {
  aulasPeriodo: number
  classe: null | string
  emailInstitucional: null | string
  faltas: number
  percentualFaltasNoPeriodo: null | number
  percentualFaltasTotal: null | number
  professor: string
  quantidadeAulas: null | number
  situacaoUC: string
  unidadeCurricular: string
}

interface ErroLinha {
  column: null | string
  error: string
  registration: null | string
  rowNumber: number
  studentName: null | string
  value: null | string
}

type TxClient = Parameters<Parameters<typeof db.transaction>[0]>[0]

// ---------------------------------------------------------------------------
// Service
// ---------------------------------------------------------------------------

export abstract class ImportacaoFrequenciaService {
  /**
   * Executa a importação completa de frequências a partir de um arquivo XLSX.
   *
   * Fluxo:
   * 1. Parse e validação estrutural do XLSX (fora de transação)
   * 2. Processamento linha a linha em transação:
   *    - Busca a matrícula pelo código (link principal; o código é a fonte da
   *      verdade do vínculo estudante + curso)
   *    - Cria registro de frequência
   *
   * Durante toda a execução o servidor fica em modo de processamento,
   * com /health retornando 503 e as demais rotas bloqueadas pelo db-guard.
   */
  static async importar(buffer: ArrayBuffer, filename: string) {
    // --- Prevenção de concorrência (lock global compartilhado com o módulo de matrículas) ---
    if (!tryStartProcessing(`Importação de frequências: ${filename}`)) {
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

      // --- 3. Transação de dados ---
      let successRows = 0
      let processedRows = 0

      await db.transaction(async (tx) => {
        transacaoIniciada = true

        // Remove registros antigos (importação substitui todos os dados)
        await tx.delete(frequenciaTable)

        // Processa cada linha
        for (let i = 0; i < rawData.length; i++) {
          const row = rawData[i]
          const rowNumber = i + 2 // +2 = header + first data row

          try {
            const ok = await this.processarLinha(tx, row)

            if (ok) {
              successRows++
            }

            processedRows++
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
              studentName: truncarTexto(row.estudante?.trim() ?? null, LIMITES_COLUNAS.studentName),
              value: null,
            })

            console.error(
              `[ImportacaoFrequencia] Erro na linha ${rowNumber} (${row.estudante ?? 'N/A'}):`,
              errorMessage,
            )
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
        ;(error.details as Record<string, unknown>).rollback = transacaoIniciada
        throw error
      }

      throw new AppError(
        ErrorCode.INTERNAL_ERROR,
        extrairMensagemErro(error),
        HttpStatusCode.INTERNAL_SERVER_ERROR,
        { rollback: transacaoIniciada },
      )
    } finally {
      finishProcessing()
      console.log(`[ImportacaoFrequencia] Finalizada: ${filename} (${Date.now() - startTime}ms)`)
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

  // -----------------------------------------------------------------------
  // Extração e validação de dados da linha
  // -----------------------------------------------------------------------

  private static extrairDadosLinha(row: XLSXRow): DadosLinha {
    const unidadeCurricular = sanitizeString(this.cellToString(row.unidade_curricular))
    const professor = sanitizeString(this.cellToString(row.professor))
    const situacaoUC = sanitizeString(this.cellToString(row.situacao_uc)) || 'Em curso'

    if (!unidadeCurricular) {
      throw new Error('Unidade curricular é obrigatória')
    }

    if (!professor) {
      throw new Error('Professor é obrigatório')
    }

    // Faltas
    const rawFaltas = this.cellToString(row.faltas).trim()
    const faltas = rawFaltas ? Number.parseInt(rawFaltas, 10) : 0

    if (rawFaltas && (!Number.isInteger(faltas) || faltas < 0)) {
      throw new Error(`Faltas deve ser um número inteiro não negativo: "${rawFaltas}"`)
    }

    // Aulas do período
    const rawAulasPeriodo = this.cellToString(row.aulas_periodo).trim()
    const aulasPeriodo = Number.parseInt(rawAulasPeriodo, 10)

    if (!rawAulasPeriodo || Number.isNaN(aulasPeriodo) || aulasPeriodo < 1) {
      throw new Error(
        `Aulas do período deve ser um número inteiro maior que zero: "${rawAulasPeriodo}"`,
      )
    }

    // Percentual faltas no período
    const rawPercentualPeriodo = this.cellToString(row.percentual_faltas_no_periodo)
      .replace(',', '.')
      .trim()
    const percentualFaltasNoPeriodo = rawPercentualPeriodo
      ? Number.parseFloat(rawPercentualPeriodo)
      : null

    if (
      percentualFaltasNoPeriodo !== null &&
      (Number.isNaN(percentualFaltasNoPeriodo) ||
        percentualFaltasNoPeriodo < 0 ||
        percentualFaltasNoPeriodo > 100)
    ) {
      throw new Error(
        `Percentual de faltas no período deve estar entre 0 e 100: "${rawPercentualPeriodo}"`,
      )
    }

    // Quantidade de aulas
    const rawQuantidadeAulas = this.cellToString(row.quantidade_aulas).trim()
    const quantidadeAulas = rawQuantidadeAulas ? Number.parseInt(rawQuantidadeAulas, 10) : null

    // Percentual faltas total
    const rawPercentualTotal = this.cellToString(row.percentual_faltas_total)
      .replace(',', '.')
      .trim()
    const percentualFaltasTotal = rawPercentualTotal ? Number.parseFloat(rawPercentualTotal) : null

    if (
      percentualFaltasTotal !== null &&
      (Number.isNaN(percentualFaltasTotal) ||
        percentualFaltasTotal < 0 ||
        percentualFaltasTotal > 100)
    ) {
      throw new Error(
        `Percentual de faltas total deve estar entre 0 e 100: "${rawPercentualTotal}"`,
      )
    }

    // Email institucional
    const emailInstitucional = this.cellToString(row.email_institucional).trim() || null

    if (emailInstitucional && !emailInstitucional.includes('@')) {
      throw new Error(`Email institucional inválido: "${emailInstitucional}"`)
    }

    // Classe
    const classe = sanitizeString(this.cellToString(row.classe)) || null

    return {
      aulasPeriodo,
      classe,
      emailInstitucional: emailInstitucional?.toLowerCase() ?? null,
      faltas,
      percentualFaltasNoPeriodo,
      percentualFaltasTotal,
      professor,
      quantidadeAulas,
      situacaoUC,
      unidadeCurricular,
    }
  }

  // -----------------------------------------------------------------------
  // Resolução de referências (matrícula pelo código)
  // -----------------------------------------------------------------------

  private static async processarLinha(tx: TxClient, row: XLSXRow): Promise<boolean> {
    // Extrair dados da linha (lança erro se inválido)
    const dados = this.extrairDadosLinha(row)

    // Resolver a matrícula pelo código — o código é a fonte da verdade do
    // vínculo estudante + curso (os nomes do arquivo não são consultados)
    const codigoMatricula = this.cellToString(row.matricula).trim()

    if (!codigoMatricula) {
      throw new Error('Código de matrícula é obrigatório para importar a frequência')
    }

    const matricula = await ImportacaoFrequenciaRepository.findMatriculaByCodigo(codigoMatricula)

    if (!matricula) {
      throw new Error(
        `Matrícula não encontrada: "${codigoMatricula}". Verifique se o código está correto.`,
      )
    }

    // Verificar duplicata (matrícula + UC já existe?)
    const existingFrequencia = await tx
      .select({ id: frequenciaTable.id })
      .from(frequenciaTable)
      .where(
        and(
          eq(frequenciaTable.matriculaId, matricula.id),
          eq(frequenciaTable.unidadeCurricular, dados.unidadeCurricular),
        ),
      )
      .limit(1)

    if (existingFrequencia.length > 0) {
      // Se já existe, registra como erro de linha mas não para a importação
      throw new Error(
        `Frequência já cadastrada para a matrícula "${codigoMatricula}" ` +
          `na unidade curricular "${dados.unidadeCurricular}"`,
      )
    }

    // Criar a frequência
    const [criada] = await tx
      .insert(frequenciaTable)
      .values({
        aulasPeriodo: dados.aulasPeriodo,
        classe: dados.classe,
        cursoId: matricula.cursoId,
        emailInstitucional: dados.emailInstitucional,
        estudanteId: matricula.estudanteId,
        faltas: dados.faltas,
        matriculaId: matricula.id,
        percentualFaltasNoPeriodo: dados.percentualFaltasNoPeriodo,
        percentualFaltasTotal: dados.percentualFaltasTotal,
        professor: dados.professor,
        quantidadeAulas: dados.quantidadeAulas,
        situacaoUC: dados.situacaoUC,
        unidadeCurricular: dados.unidadeCurricular,
      })
      .returning()

    if (!criada) {
      throw new Error(
        `Falha ao criar frequência para ${row.estudante ?? 'desconhecido'} na UC "${dados.unidadeCurricular}"`,
      )
    }

    console.log(
      `[ImportacaoFrequencia] Frequência criada: ${row.estudante ?? 'N/A'} -> ${dados.unidadeCurricular}`,
    )

    return true
  }
}
