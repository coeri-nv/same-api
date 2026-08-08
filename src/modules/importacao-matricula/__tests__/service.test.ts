import type { WorkBook } from 'xlsx'

import { afterAll, beforeAll, beforeEach, describe, expect, it, mock } from 'bun:test'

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
  cursos: [] as unknown[],
  failTxDelete: false,
  insertReturning: mock<(table: unknown, data: unknown) => unknown[]>(),
  txInsertReturning: mock<(table: unknown, data: unknown) => unknown[]>(),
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
          limit: () => [],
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
      select: () => ({
        from: () => cfg.cursos,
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

const { ImportacaoMatriculaService } = await import('../service')

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const MOCK_REPORT = { id: 'report-1' }
const MOCK_CURSO = {
  id: 'curso-1',
  matrizVinculo: 1,
  nome: 'Análise e Desenvolvimento de Sistemas',
  prazoIntegralizacaoSemestres: 4,
  prazoLimiteIntegralizacaoSemestres: 8,
}
const MOCK_CURSO_EXISTENTE = {
  id: 'curso-existente',
  matrizVinculo: 1,
  nome: 'Análise e Desenvolvimento de Sistemas',
  prazoIntegralizacaoSemestres: 4,
  prazoLimiteIntegralizacaoSemestres: 8,
}
const MOCK_ESTUDANTE = { id: 'estudante-1' }
const MOCK_MATRICULA = { id: 'matricula-1' }

const BUFFER = new ArrayBuffer(8)

async function capturarErro(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise
  } catch (error) {
    return error
  }
  throw new Error('Esperava que a promise rejeitasse')
}

function linhaMatricula(overrides: Partial<XLSXRow> = {}): XLSXRow {
  return {
    atividade_complementar: 'Não',
    campus: 'Campus Central',
    celular: '11999999999',
    coordenacao: 'Coordenação de TI',
    curso: 'Análise e Desenvolvimento de Sistemas',
    data_de_ingresso: '01/01/2024',
    data_provavel_conclusao: '31/12/2027',
    email_institucional: 'Joao.Silva@Faculdade.Edu.Br',
    estagio: 'Não',
    integralizacao_porcentagem_disciplinas: '50',
    matricula: '2024.1.0001',
    matriz_de_vinculo: '1',
    nome_estudante: 'João Silva',
    nome_social: '',
    periodo_atual: '3',
    periodo_entrada: '2024.1',
    polo: 'Polo Central',
    situacao: 'Em curso',
    tcc: 'Não',
    ultima_modificacao_status: '01/01/2024',
    ...overrides,
  }
}

function linhaMatriculaDe(index: number): XLSXRow {
  return linhaMatricula({
    email_institucional: `estudante${index}@faculdade.edu.br`,
    matricula: `2024.1.${String(index).padStart(4, '0')}`,
    nome_estudante: `Estudante ${index}`,
  })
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
  cfg.cursos = []
  cfg.failTxDelete = false

  insertCalls.length = 0
  txInsertCalls.length = 0
  updateCalls.length = 0
  txDeleteCalls.length = 0

  mockBatchInsert.mockClear()
  mockXlsxRead.mockClear()
  mockSheetToJson.mockClear()

  mockXlsxRead.mockImplementation(() => workbookComRef('A1:Z1'))
  mockSheetToJson.mockImplementation(() => [])

  cfg.insertReturning.mockImplementation((table) =>
    table === importReportTable ? [MOCK_REPORT] : [],
  )
  cfg.updateReturning.mockImplementation(() => [MOCK_REPORT])
  cfg.txInsertReturning.mockImplementation((table) => {
    if (table === cursoTable) return [MOCK_CURSO]
    if (table === estudanteTable) return [MOCK_ESTUDANTE]
    if (table === matriculaTable) return [MOCK_MATRICULA]
    return []
  })
})

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('ImportacaoMatriculaService.importar - arquivo válido', () => {
  it('deve importar linha válida criando curso, estudante e matrícula', async () => {
    mockSheetToJson.mockImplementation(() => [linhaMatricula()])

    const result = await ImportacaoMatriculaService.importar(BUFFER, 'matriculas.xlsx')

    expect(result).toMatchObject({
      coursesCreated: 1,
      errors: [],
      filename: 'matriculas.xlsx',
      processedRows: 1,
      reportId: 'report-1',
      status: 'success',
      successRows: 1,
      totalRows: 1,
    })

    // Curso criado com prazo de integralização inferido (ADS = 4 semestres, limite +4)
    const cursoInsert = txInsertCalls.find((c) => c.table === cursoTable)
    expect(cursoInsert?.data).toMatchObject({
      matrizVinculo: 1,
      nome: 'Análise e Desenvolvimento de Sistemas',
      prazoIntegralizacaoSemestres: 4,
      prazoLimiteIntegralizacaoSemestres: 8,
    })

    // Estudante criado com dados normalizados
    const estudanteInsert = txInsertCalls.find((c) => c.table === estudanteTable)
    expect(estudanteInsert?.data).toMatchObject({
      celular: '11999999999',
      email: 'joao.silva@faculdade.edu.br',
      nome: 'João Silva',
      nomeSocial: null,
    })

    // Matrícula com dados convertidos e formatados
    const matriculaInsert = txInsertCalls.find((c) => c.table === matriculaTable)
    expect(matriculaInsert?.data).toMatchObject({
      atividadeComplementar: false,
      codigoMatricula: '2024.1.0001',
      cursoId: 'curso-1',
      dataIngresso: '2024-01-01',
      dataProvavelConclusao: '2027-12-31',
      estagio: false,
      estudanteId: 'estudante-1',
      integralizacaoPorcentagemDisciplinas: 50,
      periodoAtual: 3,
      periodoEntrada: '2024.1',
      situacao: 'Em curso',
      tcc: false,
    })
    expect(matriculaInsert?.data.ultimaModificacaoStatus).toBeInstanceOf(Date)

    // Limpeza dos dados antigos antes da importação
    expect(txDeleteCalls).toContain(frequenciaTable)
    expect(txDeleteCalls).toContain(matriculaTable)
    expect(txDeleteCalls).toContain(estudanteTable)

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
    expect(mockBatchInsert.mock.calls[0][1]).toEqual([])
  })

  it('deve reutilizar curso e estudante quando as linhas repetem', async () => {
    mockSheetToJson.mockImplementation(() => [
      linhaMatricula(),
      linhaMatricula({ matricula: '2024.1.0002', nome_estudante: 'João Silva' }),
    ])

    const result = await ImportacaoMatriculaService.importar(BUFFER, 'matriculas.xlsx')

    expect(result).toMatchObject({
      coursesCreated: 1,
      processedRows: 2,
      successRows: 2,
      totalRows: 2,
    })

    expect(txInsertCalls.filter((c) => c.table === cursoTable)).toHaveLength(1)
    expect(txInsertCalls.filter((c) => c.table === estudanteTable)).toHaveLength(1)
    expect(txInsertCalls.filter((c) => c.table === matriculaTable)).toHaveLength(2)
  })

  it('deve reutilizar curso já existente no banco', async () => {
    cfg.cursos = [MOCK_CURSO_EXISTENTE]
    mockSheetToJson.mockImplementation(() => [linhaMatricula()])

    const result = await ImportacaoMatriculaService.importar(BUFFER, 'matriculas.xlsx')

    expect(result.coursesCreated).toBe(0)
    expect(txInsertCalls.filter((c) => c.table === cursoTable)).toHaveLength(0)
  })

  it('deve converter booleanos, decimal com vírgula e período atual', async () => {
    mockSheetToJson.mockImplementation(() => [
      linhaMatricula({
        atividade_complementar: 'sim',
        estagio: 'S',
        integralizacao_porcentagem_disciplinas: '25,5',
        periodo_atual: '2',
        tcc: 'true',
      }),
    ])

    await ImportacaoMatriculaService.importar(BUFFER, 'matriculas.xlsx')

    const matriculaInsert = txInsertCalls.find((c) => c.table === matriculaTable)
    expect(matriculaInsert?.data).toMatchObject({
      atividadeComplementar: true,
      estagio: true,
      integralizacaoPorcentagemDisciplinas: 25.5,
      periodoAtual: 2,
      tcc: true,
    })
  })

  it('deve converter valores de célula variados (número, booleano, data, nulo)', async () => {
    mockSheetToJson.mockImplementation(() => [
      {
        ...linhaMatricula(),
        atividade_complementar: true,
        celular: null,
        estagio: '1',
        periodo_atual: 4,
        situacao: '',
        tcc: '',
        ultima_modificacao_status: new Date('2024-01-01T00:00:00.000Z'),
      },
    ])

    await ImportacaoMatriculaService.importar(BUFFER, 'matriculas.xlsx')

    const matriculaInsert = txInsertCalls.find((c) => c.table === matriculaTable)
    expect(matriculaInsert?.data).toMatchObject({
      atividadeComplementar: true,
      estagio: true,
      periodoAtual: 4,
      situacao: 'Em curso',
      tcc: false,
    })
    expect(matriculaInsert?.data.ultimaModificacaoStatus).toBeInstanceOf(Date)

    const estudanteInsert = txInsertCalls.find((c) => c.table === estudanteTable)
    expect(estudanteInsert?.data).toMatchObject({ celular: null })
  })
})

describe('ImportacaoMatriculaService.importar - linhas com erro', () => {
  it('deve registrar erro de linha e continuar a importação', async () => {
    mockSheetToJson.mockImplementation(() => [
      linhaMatricula(),
      linhaMatricula({
        email_institucional: 'email-invalido',
        matricula: '2024.1.0002',
        nome_estudante: 'Maria Souza',
      }),
    ])

    const result = await ImportacaoMatriculaService.importar(BUFFER, 'matriculas.xlsx')

    expect(result.status).toBe('success')
    expect(result.successRows).toBe(1)
    expect(result.processedRows).toBe(2)
    expect(result.errors).toHaveLength(1)
    expect(result.errors[0]).toMatchObject({
      column: null,
      registration: '2024.1.0002',
      rowNumber: 3,
      studentName: 'Maria Souza',
      value: null,
    })
    expect(result.errors[0].error).toContain('Email institucional inválido')

    const finalUpdate = updateCalls[updateCalls.length - 1]
    expect(finalUpdate?.data).toMatchObject({
      failedRows: 1,
      processedRows: 2,
      status: 'success',
      successRows: 1,
    })

    // Erros persistidos via batchInsert
    expect(mockBatchInsert.mock.calls).toHaveLength(1)
    expect(mockBatchInsert.mock.calls[0][0]).toBe(importReportErrorTable)
    expect(mockBatchInsert.mock.calls[0][1]).toHaveLength(1)
  })

  it('deve truncar registration longo registrado no erro de linha', async () => {
    const matriculaLonga = `2024.1.${'9'.repeat(50)}`
    mockSheetToJson.mockImplementation(() => [
      linhaMatricula(),
      linhaMatricula({ email_institucional: 'x', matricula: matriculaLonga }),
    ])

    const result = await ImportacaoMatriculaService.importar(BUFFER, 'matriculas.xlsx')

    expect(result.errors).toHaveLength(1)
    expect(result.errors[0].registration).toHaveLength(30)
  })

  it('deve registrar erros de validação dos campos obrigatórios', async () => {
    mockSheetToJson.mockImplementation(() => [
      linhaMatricula({ nome_estudante: '' }),
      linhaMatricula({ data_de_ingresso: '' }),
      linhaMatricula({ periodo_entrada: '' }),
      linhaMatricula({ data_provavel_conclusao: '' }),
      linhaMatricula({ periodo_atual: '0' }),
    ])

    const result = await ImportacaoMatriculaService.importar(BUFFER, 'matriculas.xlsx')

    expect(result.errors).toHaveLength(5)
    expect(result.errors[0].error).toContain('Nome do estudante é obrigatório')
    expect(result.errors[1].error).toContain('Data de ingresso inválida ou vazia')
    expect(result.errors[2].error).toContain('Período de entrada é obrigatório')
    expect(result.errors[3].error).toContain('Data provável de conclusão inválida ou vazia')
    expect(result.errors[4].error).toContain('Período atual inválido')
    expect(txInsertCalls.filter((c) => c.table === matriculaTable)).toHaveLength(0)
  })

  it('deve registrar erro quando o curso ou matriz de vínculo é inválido', async () => {
    mockSheetToJson.mockImplementation(() => [linhaMatricula({ curso: '' })])

    const result = await ImportacaoMatriculaService.importar(BUFFER, 'matriculas.xlsx')

    expect(result.errors).toHaveLength(1)
    expect(result.errors[0].error).toContain('Nome do curso ou matriz de vínculo inválidos')
    expect(txInsertCalls.filter((c) => c.table === matriculaTable)).toHaveLength(0)
  })

  it('deve registrar erro quando falha ao criar curso no banco', async () => {
    cfg.txInsertReturning.mockImplementation((table) => {
      if (table === cursoTable) return []
      if (table === estudanteTable) return [MOCK_ESTUDANTE]
      if (table === matriculaTable) return [MOCK_MATRICULA]
      return []
    })
    mockSheetToJson.mockImplementation(() => [linhaMatricula()])

    const result = await ImportacaoMatriculaService.importar(BUFFER, 'matriculas.xlsx')

    expect(result.errors).toHaveLength(1)
    expect(result.errors[0].error).toContain('Falha ao criar curso')
  })

  it('deve registrar erro quando falha ao criar estudante no banco', async () => {
    cfg.txInsertReturning.mockImplementation((table) => {
      if (table === cursoTable) return [MOCK_CURSO]
      if (table === estudanteTable) return []
      if (table === matriculaTable) return [MOCK_MATRICULA]
      return []
    })
    mockSheetToJson.mockImplementation(() => [linhaMatricula()])

    const result = await ImportacaoMatriculaService.importar(BUFFER, 'matriculas.xlsx')

    expect(result.errors).toHaveLength(1)
    expect(result.errors[0].error).toContain('Falha ao criar estudante')
  })
})

describe('ImportacaoMatriculaService.importar - arquivo inválido', () => {
  it('deve rejeitar arquivo com colunas obrigatórias ausentes', async () => {
    const row = linhaMatricula()
    delete row.tcc
    mockSheetToJson.mockImplementation(() => [row])

    const error = await capturarErro(ImportacaoMatriculaService.importar(BUFFER, 'matriculas.xlsx'))

    expect(error).toBeInstanceOf(ImportacaoColunasInvalidasError)
    const details = (error as AppError).details as { columns: string[]; rollback: boolean }
    expect(details.columns.some((c) => c.includes('tcc'))).toBe(true)
    expect(details.rollback).toBe(false)
  })

  it('deve rejeitar arquivo com colunas não reconhecidas', async () => {
    mockSheetToJson.mockImplementation(() => [{ ...linhaMatricula(), coluna_extra: 'x' }])

    const error = await capturarErro(ImportacaoMatriculaService.importar(BUFFER, 'matriculas.xlsx'))

    expect(error).toBeInstanceOf(ImportacaoColunasInvalidasError)
    const details = (error as AppError).details as { columns: string[] }
    expect(details.columns.some((c) => c.includes('coluna_extra'))).toBe(true)
  })

  it('deve rejeitar planilha sem linhas de dados', async () => {
    mockSheetToJson.mockImplementation(() => [])

    const error = await capturarErro(ImportacaoMatriculaService.importar(BUFFER, 'matriculas.xlsx'))

    expect(error).toBeInstanceOf(ImportacaoArquivoInvalidoError)
    expect((error as AppError).message).toContain('nenhuma linha de dados')
  })

  it('deve lançar ImportacaoArquivoCorrompidoError quando o parse do XLSX falha', async () => {
    mockXlsxRead.mockImplementation(() => {
      throw new Error('arquivo zip inválido')
    })

    const error = await capturarErro(ImportacaoMatriculaService.importar(BUFFER, 'matriculas.xlsx'))

    expect(error).toBeInstanceOf(ImportacaoArquivoCorrompidoError)
    expect((error as AppError).message).toContain('arquivo zip inválido')
    expect((error as AppError).details).toEqual({ rollback: false })
  })

  it('deve lançar ImportacaoArquivoInvalidoError quando não há planilhas', async () => {
    mockXlsxRead.mockImplementation(() => ({ SheetNames: [], Sheets: {} }) as unknown as WorkBook)

    const error = await capturarErro(ImportacaoMatriculaService.importar(BUFFER, 'matriculas.xlsx'))

    expect(error).toBeInstanceOf(ImportacaoArquivoInvalidoError)
    expect((error as AppError).message).toContain('nenhuma planilha')
  })

  it('deve lançar ImportacaoArquivoInvalidoError quando a planilha não possui células', async () => {
    mockXlsxRead.mockImplementation(() => workbookComRef(undefined))

    const error = await capturarErro(ImportacaoMatriculaService.importar(BUFFER, 'matriculas.xlsx'))

    expect(error).toBeInstanceOf(ImportacaoArquivoInvalidoError)
    expect((error as AppError).message).toContain('vazia ou corrompida')
  })

  it('deve lançar ImportacaoArquivoCorrompidoError quando sheet_to_json falha', async () => {
    mockSheetToJson.mockImplementation(() => {
      throw new Error('falha ao converter')
    })

    const error = await capturarErro(ImportacaoMatriculaService.importar(BUFFER, 'matriculas.xlsx'))

    expect(error).toBeInstanceOf(ImportacaoArquivoCorrompidoError)
    expect((error as AppError).message).toContain('Erro ao converter linhas')
  })

  it('deve lançar ImportacaoArquivoInvalidoError quando a primeira linha é inválida', async () => {
    mockSheetToJson.mockImplementation(() => [null])

    const error = await capturarErro(ImportacaoMatriculaService.importar(BUFFER, 'matriculas.xlsx'))

    expect(error).toBeInstanceOf(ImportacaoArquivoInvalidoError)
    expect((error as AppError).message).toContain('cabeçalho')
  })
})

describe('ImportacaoMatriculaService.importar - falhas de infraestrutura', () => {
  it('deve lançar ImportacaoReportError quando o relatório não é criado', async () => {
    cfg.insertReturning.mockImplementation(() => [])
    mockSheetToJson.mockImplementation(() => [linhaMatricula()])

    const error = await capturarErro(ImportacaoMatriculaService.importar(BUFFER, 'matriculas.xlsx'))

    expect(error).toBeInstanceOf(ImportacaoReportError)
    expect((error as AppError).details).toEqual({ rollback: false })
    expect(updateCalls).toHaveLength(0)
  })

  it('deve marcar relatório como failed e encapsular erro em AppError com rollback', async () => {
    cfg.failTxDelete = true
    mockSheetToJson.mockImplementation(() => [linhaMatricula()])

    const error = await capturarErro(ImportacaoMatriculaService.importar(BUFFER, 'matriculas.xlsx'))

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
    mockSheetToJson.mockImplementation(() => [linhaMatricula()])

    const errosLog: unknown[][] = []
    const originalConsoleError = console.error
    console.error = (...args: unknown[]) => {
      errosLog.push(args)
    }

    let error: unknown
    try {
      error = await capturarErro(ImportacaoMatriculaService.importar(BUFFER, 'matriculas.xlsx'))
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
    mockSheetToJson.mockImplementation(() => [linhaMatricula()])

    const primeira = ImportacaoMatriculaService.importar(BUFFER, 'a.xlsx')

    const error = await capturarErro(ImportacaoMatriculaService.importar(BUFFER, 'b.xlsx'))

    expect(error).toBeInstanceOf(ImportacaoConcorrenteError)
    expect((error as AppError).details).toEqual({ rollback: false })

    await primeira
  })

  it('deve atualizar o relatório a cada 50 linhas processadas', async () => {
    const rows = Array.from({ length: 60 }, (_, i) => linhaMatriculaDe(i))
    mockSheetToJson.mockImplementation(() => rows)

    const result = await ImportacaoMatriculaService.importar(BUFFER, 'matriculas.xlsx')

    expect(result.successRows).toBe(60)

    const progresso = updateCalls.filter(
      (c) => c.data.processedRows === 50 && c.data.status === undefined,
    )
    expect(progresso).toHaveLength(1)

    const finalUpdate = updateCalls[updateCalls.length - 1]
    expect(finalUpdate?.data).toMatchObject({ processedRows: 60, status: 'success' })
  })
})
