import type { WorkBook } from 'xlsx'

import { afterAll, beforeAll, beforeEach, describe, expect, it, mock } from 'bun:test'

import {
  frequencia as frequenciaTable,
  importReportError as importReportErrorTable,
  importReport as importReportTable,
} from '@/database/schema'
import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'

import type { XLSXRow } from '../dtos'

import {
  ImportacaoArquivoCorrompidoError,
  ImportacaoArquivoInvalidoError,
  ImportacaoColunasInvalidasError,
  ImportacaoConcorrenteError,
  ImportacaoReportError,
} from '../errors'

const originalLog = console.log
const originalError = console.error

beforeAll(() => {
  console.log = () => {}
  console.error = () => {}
})

afterAll(() => {
  console.log = originalLog
  console.error = originalError
})

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------
//
// ⚠️ O `xlsx` é mockado com o MESMO shape em todos os arquivos de teste que
// importam os services de importação (o mock.module vaza entre arquivos no
// mesmo processo). Não use xlsx real em arquivos que importem estes services.

interface MatriculaEncontrada {
  codigoMatricula: string
  cursoId: string
  estudanteId: string
  id: string
}

const MOCK_MATRICULA: MatriculaEncontrada = {
  codigoMatricula: '2024.1.0001',
  cursoId: 'curso-1',
  estudanteId: 'estudante-1',
  id: 'matricula-1',
}

const mockFindMatriculaByCodigo = mock<(codigo: string) => Promise<MatriculaEncontrada | null>>()

mock.module('@/modules/importacao-frequencia/repository', () => ({
  ImportacaoFrequenciaRepository: {
    findErrorsByReportId: mock(),
    findMatriculaByCodigo: mockFindMatriculaByCodigo,
    findReportById: mock(),
    findReports: mock(),
    findReportWithErrors: mock(),
  },
}))

const mockXlsxRead = mock<(data: unknown, options?: unknown) => WorkBook>()
const mockSheetToJson = mock<(sheet: unknown, options?: unknown) => unknown[]>()

mock.module('xlsx', () => ({
  read: mockXlsxRead,
  utils: { sheet_to_json: mockSheetToJson },
}))

const mockBatchInsert = mock<(table: unknown, data: unknown[]) => Promise<void>>()
mockBatchInsert.mockImplementation(async () => {})

mock.module('@/utils/batch-insert', () => ({
  batchInsert: mockBatchInsert,
}))

interface DbCall {
  data: Record<string, unknown>
  table: unknown
}

const insertCalls: DbCall[] = []
const txInsertCalls: DbCall[] = []
const updateCalls: DbCall[] = []
const txDeleteCalls: unknown[] = []

const cfg = {
  failTxDelete: false,
  insertReturning: mock<(table: unknown, data: unknown) => unknown[]>(),
  txInsertReturning: mock<(table: unknown, data: unknown) => unknown[]>(),
  txSelectResults: [] as unknown[],
  updateReturning: mock<(table: unknown, data: unknown) => unknown[]>(),
}

mock.module('@/database/client', () => {
  const tx = {
    delete: (table: unknown) => {
      if (cfg.failTxDelete) return Promise.reject(new Error('Falha no delete da transação'))
      txDeleteCalls.push(table)
      return Promise.resolve()
    },
    insert: (table: unknown) => ({
      values: (data: unknown) => {
        txInsertCalls.push({ data: data as Record<string, unknown>, table })
        return {
          returning: () => Promise.resolve(cfg.txInsertReturning(table, data)),
        }
      },
    }),
    select: () => ({
      from: () => ({
        where: () => ({
          limit: () => cfg.txSelectResults,
        }),
      }),
    }),
  }

  return {
    db: {
      insert: (table: unknown) => ({
        values: (data: unknown) => {
          insertCalls.push({ data: data as Record<string, unknown>, table })
          return {
            returning: () => Promise.resolve(cfg.insertReturning(table, data)),
          }
        },
      }),
      transaction: (callback: (t: typeof tx) => Promise<unknown>) => callback(tx),
      update: (table: unknown) => ({
        set: (data: unknown) => {
          updateCalls.push({ data: data as Record<string, unknown>, table })
          return {
            where: () => ({
              returning: () => Promise.resolve(cfg.updateReturning(table, data)),
            }),
          }
        },
      }),
    },
  }
})

const { ImportacaoFrequenciaService } = await import('../service')

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const MOCK_REPORT = { id: 'report-1' }
const MOCK_FREQUENCIA = { id: 'frequencia-1' }

const BUFFER = new ArrayBuffer(8)

async function capturarErro(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise
  } catch (error) {
    return error
  }
  throw new Error('Esperava que a promise rejeitasse')
}

function linhaFrequencia(overrides: Partial<XLSXRow> = {}): XLSXRow {
  return {
    aulas_periodo: '60',
    campus: 'Campus Central',
    classe: 'Turma A',
    coordenacao: 'Coordenação de TI',
    curso: 'Análise e Desenvolvimento de Sistemas',
    email_institucional: 'Joao.Silva@Faculdade.Edu.Br',
    estudante: 'João Silva',
    faltas: '2',
    matricula: '2024.1.0001',
    percentual_faltas_no_periodo: '3,33',
    percentual_faltas_total: '5',
    professor: 'Prof. Ana',
    quantidade_aulas: '0',
    situacao_uc: 'Em curso',
    unidade_curricular: 'Programação Web',
    ...overrides,
  }
}

function workbookComRef(ref?: string): WorkBook {
  return {
    SheetNames: ['Dados'],
    Sheets: {
      Dados: ref ? { '!ref': ref } : {},
    },
  } as unknown as WorkBook
}

beforeEach(() => {
  cfg.failTxDelete = false
  cfg.txSelectResults = []

  insertCalls.length = 0
  txInsertCalls.length = 0
  updateCalls.length = 0
  txDeleteCalls.length = 0

  mockFindMatriculaByCodigo.mockClear()
  mockFindMatriculaByCodigo.mockResolvedValue(MOCK_MATRICULA)
  mockBatchInsert.mockClear()
  mockXlsxRead.mockClear()
  mockSheetToJson.mockClear()

  mockXlsxRead.mockImplementation(() => workbookComRef('A1:Z1'))
  mockSheetToJson.mockImplementation(() => [])

  cfg.insertReturning.mockImplementation((table) =>
    table === importReportTable ? [MOCK_REPORT] : [],
  )
  cfg.updateReturning.mockImplementation(() => [MOCK_REPORT])
  cfg.txInsertReturning.mockImplementation((table) =>
    table === frequenciaTable ? [MOCK_FREQUENCIA] : [],
  )
})

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('ImportacaoFrequenciaService.importar - arquivo válido', () => {
  it('deve importar linha válida criando registro de frequência', async () => {
    // Código com espaços para validar o trim antes da busca da matrícula
    mockSheetToJson.mockImplementation(() => [linhaFrequencia({ matricula: ' 2024.1.0001 ' })])

    const result = await ImportacaoFrequenciaService.importar(BUFFER, 'frequencias.xlsx')

    expect(result).toMatchObject({
      errors: [],
      filename: 'frequencias.xlsx',
      processedRows: 1,
      reportId: 'report-1',
      status: 'success',
      successRows: 1,
      totalRows: 1,
    })

    // Matrícula resolvida pelo código
    expect(mockFindMatriculaByCodigo).toHaveBeenCalledWith('2024.1.0001')

    // Frequência criada com dados convertidos e referências da matrícula
    const frequenciaInsert = txInsertCalls.find((c) => c.table === frequenciaTable)
    expect(frequenciaInsert?.data).toMatchObject({
      aulasPeriodo: 60,
      classe: 'Turma A',
      cursoId: 'curso-1',
      emailInstitucional: 'joao.silva@faculdade.edu.br',
      estudanteId: 'estudante-1',
      faltas: 2,
      matriculaId: 'matricula-1',
      percentualFaltasNoPeriodo: 3.33,
      percentualFaltasTotal: 5,
      professor: 'Prof. Ana',
      quantidadeAulas: 0,
      situacaoUC: 'Em curso',
      unidadeCurricular: 'Programação Web',
    })

    // Limpeza das frequências antigas antes da importação
    expect(txDeleteCalls).toContain(frequenciaTable)

    // Relatório finalizado como success
    const finalUpdate = updateCalls[updateCalls.length - 1]
    expect(finalUpdate?.data).toMatchObject({
      failedRows: 0,
      processedRows: 1,
      status: 'success',
      successRows: 1,
      totalRows: 1,
    })

    // Relatório criado exatamente uma vez via db.insert
    expect(insertCalls).toHaveLength(1)
    expect(insertCalls[0].table).toBe(importReportTable)

    // Nenhum erro persistido
    expect(mockBatchInsert.mock.calls).toHaveLength(1)
    expect(mockBatchInsert.mock.calls[0][0]).toBe(importReportErrorTable)
    expect(mockBatchInsert.mock.calls[0][1]).toEqual([])
  })

  it('deve converter valores de célula variados (número e booleano)', async () => {
    mockSheetToJson.mockImplementation(() => [
      { ...linhaFrequencia(), aulas_periodo: 60, faltas: 3, situacao_uc: true },
    ])

    await ImportacaoFrequenciaService.importar(BUFFER, 'frequencias.xlsx')

    const frequenciaInsert = txInsertCalls.find((c) => c.table === frequenciaTable)
    expect(frequenciaInsert?.data).toMatchObject({
      aulasPeriodo: 60,
      faltas: 3,
      situacaoUC: 'sim',
    })
  })

  it('deve registrar erro de linha quando a matrícula não existe', async () => {
    mockFindMatriculaByCodigo.mockResolvedValue(null)
    mockSheetToJson.mockImplementation(() => [linhaFrequencia()])

    const result = await ImportacaoFrequenciaService.importar(BUFFER, 'frequencias.xlsx')

    expect(result.status).toBe('success')
    expect(result.successRows).toBe(0)
    expect(result.errors).toHaveLength(1)
    expect(result.errors[0]).toMatchObject({
      registration: '2024.1.0001',
      rowNumber: 2,
      studentName: 'João Silva',
    })
    expect(result.errors[0].error).toContain('Matrícula não encontrada')

    expect(txInsertCalls.filter((c) => c.table === frequenciaTable)).toHaveLength(0)

    const finalUpdate = updateCalls[updateCalls.length - 1]
    expect(finalUpdate?.data).toMatchObject({ failedRows: 1, status: 'success', successRows: 0 })
  })

  it('deve registrar erro quando a frequência já está cadastrada', async () => {
    cfg.txSelectResults = [{ id: 'frequencia-existente' }]
    mockSheetToJson.mockImplementation(() => [linhaFrequencia()])

    const result = await ImportacaoFrequenciaService.importar(BUFFER, 'frequencias.xlsx')

    expect(result.errors).toHaveLength(1)
    expect(result.errors[0].error).toContain('Frequência já cadastrada')
    expect(txInsertCalls.filter((c) => c.table === frequenciaTable)).toHaveLength(0)
  })

  it('deve registrar erros de validação dos dados da linha', async () => {
    mockSheetToJson.mockImplementation(() => [
      linhaFrequencia({ unidade_curricular: '' }),
      linhaFrequencia({ faltas: 'abc', matricula: '2024.1.0002' }),
      linhaFrequencia({ matricula: '2024.1.0003', percentual_faltas_no_periodo: '150' }),
    ])

    const result = await ImportacaoFrequenciaService.importar(BUFFER, 'frequencias.xlsx')

    expect(result.errors).toHaveLength(3)
    expect(result.errors[0].error).toContain('Unidade curricular é obrigatória')
    expect(result.errors[1].error).toContain('Faltas deve ser um número inteiro não negativo')
    expect(result.errors[2].error).toContain(
      'Percentual de faltas no período deve estar entre 0 e 100',
    )
  })

  it('deve registrar erros de validação adicionais dos dados da linha', async () => {
    mockSheetToJson.mockImplementation(() => [
      linhaFrequencia({ professor: '' }),
      linhaFrequencia({ aulas_periodo: '0' }),
      linhaFrequencia({ percentual_faltas_total: '150' }),
      linhaFrequencia({ email_institucional: 'abc' }),
      linhaFrequencia({ matricula: '' }),
    ])

    const result = await ImportacaoFrequenciaService.importar(BUFFER, 'frequencias.xlsx')

    expect(result.errors).toHaveLength(5)
    expect(result.errors[0].error).toContain('Professor é obrigatório')
    expect(result.errors[1].error).toContain(
      'Aulas do período deve ser um número inteiro maior que zero',
    )
    expect(result.errors[2].error).toContain('Percentual de faltas total deve estar entre 0 e 100')
    expect(result.errors[3].error).toContain('Email institucional inválido')
    expect(result.errors[4].error).toContain('Código de matrícula é obrigatório')
    expect(txInsertCalls.filter((c) => c.table === frequenciaTable)).toHaveLength(0)
  })

  it('deve registrar erro quando falha ao criar frequência no banco', async () => {
    cfg.txInsertReturning.mockImplementation(() => [])
    mockSheetToJson.mockImplementation(() => [linhaFrequencia()])

    const result = await ImportacaoFrequenciaService.importar(BUFFER, 'frequencias.xlsx')

    expect(result.errors).toHaveLength(1)
    expect(result.errors[0].error).toContain('Falha ao criar frequência')
  })
})

describe('ImportacaoFrequenciaService.importar - arquivo inválido', () => {
  it('deve rejeitar arquivo com colunas obrigatórias ausentes', async () => {
    const row = linhaFrequencia()
    delete row.faltas
    mockSheetToJson.mockImplementation(() => [row])

    const error = await capturarErro(
      ImportacaoFrequenciaService.importar(BUFFER, 'frequencias.xlsx'),
    )

    expect(error).toBeInstanceOf(ImportacaoColunasInvalidasError)
    const details = (error as AppError).details as { columns: string[]; rollback: boolean }
    expect(details.columns.some((c) => c.includes('faltas'))).toBe(true)
    expect(details.rollback).toBe(false)
  })

  it('deve rejeitar arquivo com colunas não reconhecidas', async () => {
    mockSheetToJson.mockImplementation(() => [{ ...linhaFrequencia(), coluna_extra: 'x' }])

    const error = await capturarErro(
      ImportacaoFrequenciaService.importar(BUFFER, 'frequencias.xlsx'),
    )

    expect(error).toBeInstanceOf(ImportacaoColunasInvalidasError)
    const details = (error as AppError).details as { columns: string[] }
    expect(details.columns.some((c) => c.includes('coluna_extra'))).toBe(true)
  })

  it('deve rejeitar planilha sem linhas de dados', async () => {
    mockSheetToJson.mockImplementation(() => [])

    const error = await capturarErro(
      ImportacaoFrequenciaService.importar(BUFFER, 'frequencias.xlsx'),
    )

    expect(error).toBeInstanceOf(ImportacaoArquivoInvalidoError)
    expect((error as AppError).message).toContain('nenhuma linha de dados')
  })

  it('deve lançar ImportacaoArquivoCorrompidoError quando o parse do XLSX falha', async () => {
    mockXlsxRead.mockImplementation(() => {
      throw new Error('arquivo zip inválido')
    })

    const error = await capturarErro(
      ImportacaoFrequenciaService.importar(BUFFER, 'frequencias.xlsx'),
    )

    expect(error).toBeInstanceOf(ImportacaoArquivoCorrompidoError)
    expect((error as AppError).message).toContain('arquivo zip inválido')
    expect((error as AppError).details).toEqual({ rollback: false })
  })

  it('deve lançar ImportacaoArquivoInvalidoError quando não há planilhas', async () => {
    mockXlsxRead.mockImplementation(() => ({ SheetNames: [], Sheets: {} }) as unknown as WorkBook)

    const error = await capturarErro(
      ImportacaoFrequenciaService.importar(BUFFER, 'frequencias.xlsx'),
    )

    expect(error).toBeInstanceOf(ImportacaoArquivoInvalidoError)
    expect((error as AppError).message).toContain('nenhuma planilha')
  })

  it('deve lançar ImportacaoArquivoInvalidoError quando a planilha não possui células', async () => {
    mockXlsxRead.mockImplementation(() => workbookComRef(undefined))

    const error = await capturarErro(
      ImportacaoFrequenciaService.importar(BUFFER, 'frequencias.xlsx'),
    )

    expect(error).toBeInstanceOf(ImportacaoArquivoInvalidoError)
    expect((error as AppError).message).toContain('vazia ou corrompida')
  })

  it('deve lançar ImportacaoArquivoCorrompidoError quando sheet_to_json falha', async () => {
    mockSheetToJson.mockImplementation(() => {
      throw new Error('falha ao converter')
    })

    const error = await capturarErro(
      ImportacaoFrequenciaService.importar(BUFFER, 'frequencias.xlsx'),
    )

    expect(error).toBeInstanceOf(ImportacaoArquivoCorrompidoError)
    expect((error as AppError).message).toContain('Erro ao converter linhas')
  })

  it('deve lançar ImportacaoArquivoInvalidoError quando a primeira linha é inválida', async () => {
    mockSheetToJson.mockImplementation(() => [null])

    const error = await capturarErro(
      ImportacaoFrequenciaService.importar(BUFFER, 'frequencias.xlsx'),
    )

    expect(error).toBeInstanceOf(ImportacaoArquivoInvalidoError)
    expect((error as AppError).message).toContain('cabeçalho')
  })
})

describe('ImportacaoFrequenciaService.importar - falhas de infraestrutura', () => {
  it('deve lançar ImportacaoReportError quando o relatório não é criado', async () => {
    cfg.insertReturning.mockImplementation(() => [])
    mockSheetToJson.mockImplementation(() => [linhaFrequencia()])

    const error = await capturarErro(
      ImportacaoFrequenciaService.importar(BUFFER, 'frequencias.xlsx'),
    )

    expect(error).toBeInstanceOf(ImportacaoReportError)
    expect((error as AppError).details).toEqual({ rollback: false })
    expect(updateCalls).toHaveLength(0)
  })

  it('deve marcar relatório como failed e encapsular erro em AppError com rollback', async () => {
    cfg.failTxDelete = true
    mockSheetToJson.mockImplementation(() => [linhaFrequencia()])

    const error = await capturarErro(
      ImportacaoFrequenciaService.importar(BUFFER, 'frequencias.xlsx'),
    )

    expect(error).toBeInstanceOf(AppError)
    const appError = error as AppError
    expect(appError.code).toBe(ErrorCode.INTERNAL_ERROR)
    expect(appError.details).toEqual({ rollback: true })

    const finalUpdate = updateCalls[updateCalls.length - 1]
    expect(finalUpdate?.data).toMatchObject({ failedRows: 0, status: 'failed' })
    expect(finalUpdate?.data.errorMessage).toBeTruthy()
  })

  it('deve ignorar falha ao atualizar relatório após erro fatal', async () => {
    cfg.failTxDelete = true
    cfg.updateReturning.mockImplementation(() => {
      throw new Error('falha ao atualizar relatório')
    })
    mockSheetToJson.mockImplementation(() => [linhaFrequencia()])

    const errosLog: unknown[][] = []
    const originalConsoleError = console.error
    console.error = (...args: unknown[]) => {
      errosLog.push(args)
    }

    let error: unknown
    try {
      error = await capturarErro(ImportacaoFrequenciaService.importar(BUFFER, 'frequencias.xlsx'))
    } finally {
      console.error = originalConsoleError
    }

    expect(error).toBeInstanceOf(AppError)
    expect((error as AppError).code).toBe(ErrorCode.INTERNAL_ERROR)
    expect(errosLog.some((args) => String(args[0]).includes('Erro ao atualizar relatório'))).toBe(
      true,
    )
  })

  it('deve lançar ImportacaoConcorrenteError quando já existe importação em andamento', async () => {
    mockSheetToJson.mockImplementation(() => [linhaFrequencia()])

    const primeira = ImportacaoFrequenciaService.importar(BUFFER, 'a.xlsx')

    const error = await capturarErro(ImportacaoFrequenciaService.importar(BUFFER, 'b.xlsx'))

    expect(error).toBeInstanceOf(ImportacaoConcorrenteError)
    expect((error as AppError).details).toEqual({ rollback: false })

    await primeira
  })

  it('deve atualizar o relatório a cada 50 linhas processadas', async () => {
    const rows = Array.from({ length: 60 }, (_, i) =>
      linhaFrequencia({ matricula: `2024.1.${String(i + 1).padStart(4, '0')}` }),
    )
    mockSheetToJson.mockImplementation(() => rows)

    const result = await ImportacaoFrequenciaService.importar(BUFFER, 'frequencias.xlsx')

    expect(result.successRows).toBe(60)

    const progresso = updateCalls.filter(
      (c) => c.data.processedRows === 50 && c.data.status === undefined,
    )
    expect(progresso).toHaveLength(1)

    const finalUpdate = updateCalls[updateCalls.length - 1]
    expect(finalUpdate?.data).toMatchObject({ processedRows: 60, status: 'success' })
  })
})
