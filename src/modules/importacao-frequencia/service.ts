import { and, eq } from 'drizzle-orm'
import * as XLSX from 'xlsx'

import { db } from '@/database/client'
import {
  curso as cursoTable,
  frequencia as frequenciaTable,
  importReportError as importReportErrorTable,
  importReport as importReportTable,
} from '@/database/schema'
import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'
import { clearProcessing, setProcessing } from '@/modules/health/processing'
import { batchInsert } from '@/utils/batch-insert'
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

interface ReferenciasLinha {
  cursoId: string
  estudanteId: string
  matriculaId: string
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

export abstract class ImportacaoFrequenciaService {
  /**
   * Busca os erros de um relatório de importação específico.
   */
  static async buscarErrosPorRelatorioId(
    reportId: string,
  ): Promise<ImportReportErrorResponseDTO[]> {
    const report = await ImportacaoFrequenciaRepository.findReportById(reportId)

    if (!report) {
      throw new ImportacaoReportNotFoundError()
    }

    return await ImportacaoFrequenciaRepository.findErrorsByReportId(reportId)
  }

  // -----------------------------------------------------------------------
  // Consultas
  // -----------------------------------------------------------------------

  /**
   * Busca um relatório de importação pelo ID, incluindo seus erros.
   */
  static async buscarRelatorioPorId(id: string): Promise<ImportReportWithErrorsResult> {
    const result = await ImportacaoFrequenciaRepository.findReportWithErrors(id)

    if (!result) {
      throw new ImportacaoReportNotFoundError()
    }

    return result
  }

  /**
   * Executa a importação completa de frequências a partir de um arquivo XLSX.
   *
   * Fluxo:
   * 1. Parse e validação estrutural do XLSX (fora de transação)
   * 2. Criação do relatório de importação (fora de transação)
   * 3. Processamento linha a linha em transação:
   *    - Busca estudante por nome (ou email)
   *    - Busca curso por nome
   *    - Busca matrícula por código
   *    - Cria registro de frequência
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

    setProcessing(`Importação de frequências: ${filename}`)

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

      // --- 4. Carregar referências existentes (cached para buscas rápidas) ---
      const cursosExistentes = await db
        .select({ id: cursoTable.id, nome: cursoTable.nome })
        .from(cursoTable)
      const cursoNomeToId = new Map<string, string>()
      for (const c of cursosExistentes) {
        const key = c.nome.toLowerCase().trim()
        cursoNomeToId.set(key, c.id)
      }

      // --- 5. Transação de dados ---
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
            const ok = await this.processarLinha(tx, row, rowNumber, cursoNomeToId)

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
            const errorMessage = error instanceof Error ? error.message : String(error)

            erros.push({
              column: null,
              error: errorMessage,
              registration: row.matricula?.trim() ?? null,
              rowNumber,
              studentName: row.estudante?.trim() ?? null,
              value: null,
            })

            console.error(
              `[ImportacaoFrequencia] Erro na linha ${rowNumber} (${row.estudante ?? 'N/A'}):`,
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
      if (reportId) {
        const durationMs = Date.now() - startTime
        const errorMessage = error instanceof Error ? error.message : String(error)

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
          console.error(
            '[ImportacaoFrequencia] Erro ao atualizar relatório após falha:',
            updateError,
          )
        })
      }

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
        error instanceof Error ? error.message : String(error),
        HttpStatusCode.INTERNAL_SERVER_ERROR,
        { rollback: transacaoIniciada },
      )
    } finally {
      importacaoEmAndamento = false
      clearProcessing()
      console.log(`[ImportacaoFrequencia] Finalizada: ${filename} (${Date.now() - startTime}ms)`)
    }
  }

  /**
   * Lista todos os relatórios de importação, ordenados do mais recente para o mais antigo.
   */
  static async listarRelatorios() {
    return await ImportacaoFrequenciaRepository.findReports()
  }

  // -----------------------------------------------------------------------
  // Processamento de uma única linha (dentro da transação)
  // -----------------------------------------------------------------------

  private static async buscarReferencias(
    row: XLSXRow,
    cursoNomeToId: Map<string, string>,
  ): Promise<ReferenciasLinha> {
    const nomeEstudante = this.cellToString(row.estudante).trim()
    const nomeCurso = this.cellToString(row.curso).trim()
    const codigoMatricula = this.cellToString(row.matricula).trim()
    const emailInstitucional = this.cellToString(row.email_institucional).toLowerCase().trim()

    // 1. Buscar estudante por nome
    let estudante = await ImportacaoFrequenciaRepository.findEstudanteByNome(nomeEstudante)

    // Se não encontrou por nome, tenta por email
    if (!estudante && emailInstitucional) {
      estudante = await ImportacaoFrequenciaRepository.findEstudanteByEmail(emailInstitucional)
    }

    if (!estudante) {
      throw new Error(
        `Estudante não encontrado: "${nomeEstudante}". Verifique se o estudante está cadastrado no sistema.`,
      )
    }

    // 2. Buscar curso por nome
    const cursoKey = nomeCurso.toLowerCase()
    const cursoId = cursoNomeToId.get(cursoKey)

    if (!cursoId) {
      throw new Error(
        `Curso não encontrado: "${nomeCurso}". Verifique se o curso está cadastrado no sistema.`,
      )
    }

    // 3. Buscar matrícula pelo código
    let matriculaId: string

    if (codigoMatricula) {
      const matricula = await ImportacaoFrequenciaRepository.findMatriculaByCodigo(codigoMatricula)

      if (!matricula) {
        throw new Error(
          `Matrícula não encontrada: "${codigoMatricula}". Verifique se o código está correto.`,
        )
      }

      matriculaId = matricula.id
    } else {
      // Se não tem código, busca pelo par estudante+curso
      const matricula = await ImportacaoFrequenciaRepository.findMatriculaByEstudanteAndCurso(
        estudante.id,
        cursoId,
      )

      if (!matricula) {
        throw new Error(
          `Nenhuma matrícula encontrada para o estudante "${nomeEstudante}" no curso "${nomeCurso}".`,
        )
      }

      matriculaId = matricula.id
    }

    return {
      cursoId,
      estudanteId: estudante.id,
      matriculaId,
    }
  }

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
  // Resolução de referências (estudante, curso, matrícula)
  // -----------------------------------------------------------------------

  private static async processarLinha(
    tx: TxClient,
    row: XLSXRow,
    rowNumber: number,
    cursoNomeToId: Map<string, string>,
  ): Promise<boolean> {
    // Extrair dados da linha (lança erro se inválido)
    const dados = this.extrairDadosLinha(row)

    // Buscar referências (lança erro se não encontrado)
    const refs = await this.buscarReferencias(row, cursoNomeToId)

    // Verificar duplicata (matrícula + UC já existe?)
    const existingFrequencia = await tx
      .select({ id: frequenciaTable.id })
      .from(frequenciaTable)
      .where(
        and(
          eq(frequenciaTable.matriculaId, refs.matriculaId),
          eq(frequenciaTable.unidadeCurricular, dados.unidadeCurricular),
        ),
      )
      .limit(1)

    if (existingFrequencia.length > 0) {
      // Se já existe, registra como erro de linha mas não para a importação
      throw new Error(
        `Frequência já cadastrada para a matrícula "${row.matricula?.trim() ?? refs.matriculaId}" ` +
          `na unidade curricular "${dados.unidadeCurricular}"`,
      )
    }

    // Criar a frequência
    const [criada] = await tx
      .insert(frequenciaTable)
      .values({
        aulasPeriodo: dados.aulasPeriodo,
        classe: dados.classe,
        cursoId: refs.cursoId,
        emailInstitucional: dados.emailInstitucional,
        estudanteId: refs.estudanteId,
        faltas: dados.faltas,
        matriculaId: refs.matriculaId,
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
