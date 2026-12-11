import type { WorkBook } from 'xlsx'

import { beforeEach, describe, expect, it, mock } from 'bun:test'

import {
  curso as cursoTable,
  estudante as estudanteTable,
  frequencia as frequenciaTable,
  matricula as matriculaTable,
} from '@/database/schema'
import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { silenciarConsole } from '@/test-utils/silence-console'

import type { XLSXRow } from '../dtos'

import {
  ImportacaoArquivoCorrompidoError,
  ImportacaoArquivoInvalidoError,
  ImportacaoColunasInvalidasError,
  ImportacaoConcorrenteError,
} from '../errors'

silenciarConsole('error', 'log')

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

interface DbCall {
  data: Record<string, unknown>
  table: unknown
}

const txInsertCalls: DbCall[] = []
const txDeleteCalls: unknown[] = []

interface TxMock {
  delete: (table: unknown) => Promise<void>
  insert: (table: unknown) => {
    values: (data: unknown) => { returning: () => Promise<unknown[]> }
  }
  select: () => {
    from: () => { where: () => { limit: () => unknown[] } }
  }
  transaction: (callback: (t: TxMock) => Promise<unknown>) => Promise<unknown>
}

const cfg = {
  cursos: [] as unknown[],
  failTxDelete: false,
  txInsertReturning: mock<(table: unknown, data: unknown) => unknown[]>(),
}

mock.module('@/database/client', () => {
  const tx: TxMock = {
    delete: (table) => {
      if (cfg.failTxDelete) return Promise.reject(new Error('Falha no delete da transação'))
      txDeleteCalls.push(table)
      return Promise.resolve()
    },
    insert: (table) => ({
      values: (data) => {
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
    // Savepoint: no mock ele apenas executa o callback (sem rollback real)
    transaction: (callback) => callback(tx),
  }

  return {
    db: {
      select: () => ({
        from: () => cfg.cursos,
      }),
      transaction: (callback: (t: TxMock) => Promise<unknown>) => callback(tx),
    },
  }
})

const { ImportacaoMatriculaService } = await import('../service')

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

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
    atividade_complementar: 'Concluído',
    campus: 'Campus Central',
    celular: '11999999999',
    coordenacao: 'Coordenação de TI',
    curso: 'Análise e Desenvolvimento de Sistemas',
    data_de_ingresso: '01/01/2024',
    data_provavel_conclusao: '31/12/2027',
    email_institucional: 'Joao.Silva@Faculdade.Edu.Br',
    estagio: 'Em curso',
    integralizacao_porcentagem_disciplinas: '50',
    matricula: '2024.1.0001',
    matriz_de_vinculo: '1',
    nome_estudante: 'João Silva',
    nome_social: '',
    periodo_atual: '3',
    periodo_entrada: '2024.1',
    polo: 'Polo Central',
    situacao: 'Em curso',
    tcc: 'Aprovado por Nota',
    ultima_modificacao_status: '01/01/2024',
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
  cfg.cursos = []
  cfg.failTxDelete = false

  txInsertCalls.length = 0
  txDeleteCalls.length = 0

  mockXlsxRead.mockClear()
  mockSheetToJson.mockClear()

  mockXlsxRead.mockImplementation(() => workbookComRef('A1:Z1'))
  mockSheetToJson.mockImplementation(() => [])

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
      atividadeComplementar: 'Concluído',
      codigoMatricula: '2024.1.0001',
      cursoId: 'curso-1',
      dataIngresso: '2024-01-01',
      dataProvavelConclusao: '2027-12-31',
      estagio: 'Em curso',
      estudanteId: 'estudante-1',
      integralizacaoPorcentagemDisciplinas: 50,
      periodoAtual: 3,
      periodoEntrada: '2024.1',
      situacao: 'Em curso',
      tcc: 'Aprovado por Nota',
    })
    expect(matriculaInsert?.data.ultimaModificacaoStatus).toBeInstanceOf(Date)

    // Limpeza dos dados antigos antes da importação
    expect(txDeleteCalls).toContain(frequenciaTable)
    expect(txDeleteCalls).toContain(matriculaTable)
    expect(txDeleteCalls).toContain(estudanteTable)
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

  it('deve manter a última ocorrência quando o código de matrícula se repete', async () => {
    mockSheetToJson.mockImplementation(() => [
      linhaMatricula({
        email_institucional: 'antigo@faculdade.edu.br',
        nome_estudante: 'João Antigo',
      }),
      linhaMatricula({
        email_institucional: 'atual@faculdade.edu.br',
        nome_estudante: 'João Atual',
      }),
    ])

    const result = await ImportacaoMatriculaService.importar(BUFFER, 'matriculas.xlsx')

    expect(result).toMatchObject({
      processedRows: 2,
      successRows: 1,
      totalRows: 2,
    })

    // A linha anterior é reportada como descartada, apontando a linha mantida
    expect(result.errors).toHaveLength(1)
    expect(result.errors[0]).toMatchObject({
      column: 'matricula',
      registration: '2024.1.0001',
      rowNumber: 2,
      studentName: 'João Antigo',
      value: '2024.1.0001',
    })
    expect(result.errors[0].error).toContain('linha 3')

    // Só a última ocorrência é inserida, com os dados dela
    expect(txInsertCalls.filter((c) => c.table === matriculaTable)).toHaveLength(1)

    const estudanteInsert = txInsertCalls.find((c) => c.table === estudanteTable)
    expect(estudanteInsert?.data).toMatchObject({
      email: 'atual@faculdade.edu.br',
      nome: 'João Atual',
    })
  })

  it('deve reutilizar curso já existente no banco', async () => {
    cfg.cursos = [MOCK_CURSO_EXISTENTE]
    mockSheetToJson.mockImplementation(() => [linhaMatricula()])

    const result = await ImportacaoMatriculaService.importar(BUFFER, 'matriculas.xlsx')

    expect(result.coursesCreated).toBe(0)
    expect(txInsertCalls.filter((c) => c.table === cursoTable)).toHaveLength(0)
  })

  it('deve preservar textos dinâmicos, decimal com vírgula e período atual', async () => {
    mockSheetToJson.mockImplementation(() => [
      linhaMatricula({
        atividade_complementar: '  Cumprida parcialmente  ',
        estagio: 'Concluído',
        integralizacao_porcentagem_disciplinas: '25,5',
        periodo_atual: '2',
        tcc: 'Aprovado por Nota',
      }),
    ])

    await ImportacaoMatriculaService.importar(BUFFER, 'matriculas.xlsx')

    const matriculaInsert = txInsertCalls.find((c) => c.table === matriculaTable)
    expect(matriculaInsert?.data).toMatchObject({
      atividadeComplementar: 'Cumprida parcialmente',
      estagio: 'Concluído',
      integralizacaoPorcentagemDisciplinas: 25.5,
      periodoAtual: 2,
      tcc: 'Aprovado por Nota',
    })
  })

  it('deve tratar integralização vazia ou nula como 0', async () => {
    mockSheetToJson.mockImplementation(() => [
      linhaMatricula({ integralizacao_porcentagem_disciplinas: '' }),
      linhaMatricula({
        integralizacao_porcentagem_disciplinas: null as unknown as string,
        matricula: '2024.1.0002',
      }),
      linhaMatricula({ integralizacao_porcentagem_disciplinas: '   ', matricula: '2024.1.0003' }),
    ])

    const result = await ImportacaoMatriculaService.importar(BUFFER, 'matriculas.xlsx')

    expect(result).toMatchObject({ errors: [], successRows: 3, totalRows: 3 })

    const matriculas = txInsertCalls.filter((c) => c.table === matriculaTable)
    expect(matriculas).toHaveLength(3)
    for (const matricula of matriculas) {
      expect(matricula.data.integralizacaoPorcentagemDisciplinas).toBe(0)
    }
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
      atividadeComplementar: 'sim',
      estagio: '1',
      periodoAtual: 4,
      situacao: 'Em curso',
      tcc: null,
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
  })

  it('deve continuar as linhas seguintes quando um insert falha no banco', async () => {
    cfg.txInsertReturning.mockImplementation((table, data) => {
      if (table === cursoTable) return [MOCK_CURSO]
      if (table === estudanteTable) return [MOCK_ESTUDANTE]
      if (table === matriculaTable) {
        const codigo = (data as { codigoMatricula?: string }).codigoMatricula
        return codigo === '2024.1.0001' ? [] : [MOCK_MATRICULA]
      }
      return []
    })

    mockSheetToJson.mockImplementation(() => [
      linhaMatricula({ matricula: '2024.1.0001' }),
      linhaMatricula({ matricula: '2024.1.0002' }),
    ])

    const result = await ImportacaoMatriculaService.importar(BUFFER, 'matriculas.xlsx')

    expect(result.successRows).toBe(1)
    expect(result.processedRows).toBe(2)
    expect(result.errors).toHaveLength(1)
    expect(result.errors[0].error).toContain('Falha ao criar matrícula')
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
      linhaMatricula({ matricula: '2024.1.0001', nome_estudante: '' }),
      linhaMatricula({ data_de_ingresso: '', matricula: '2024.1.0002' }),
      linhaMatricula({ matricula: '2024.1.0003', periodo_entrada: '' }),
      linhaMatricula({ data_provavel_conclusao: '', matricula: '2024.1.0004' }),
      linhaMatricula({ matricula: '2024.1.0005', periodo_atual: '0' }),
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
  it('deve encapsular erro fatal em AppError com rollback', async () => {
    cfg.failTxDelete = true
    mockSheetToJson.mockImplementation(() => [linhaMatricula()])

    const error = await capturarErro(ImportacaoMatriculaService.importar(BUFFER, 'matriculas.xlsx'))

    expect(error).toBeInstanceOf(AppError)
    const appError = error as AppError
    expect(appError.code).toBe(ErrorCode.INTERNAL_ERROR)
    expect(appError.details).toEqual({ rollback: true })
  })

  it('deve lançar ImportacaoConcorrenteError quando já existe importação em andamento', async () => {
    mockSheetToJson.mockImplementation(() => [linhaMatricula()])

    const primeira = ImportacaoMatriculaService.importar(BUFFER, 'a.xlsx')

    const error = await capturarErro(ImportacaoMatriculaService.importar(BUFFER, 'b.xlsx'))

    expect(error).toBeInstanceOf(ImportacaoConcorrenteError)
    expect((error as AppError).details).toEqual({ rollback: false })

    await primeira
  })

  it('deve liberar o lock após falha fatal e permitir nova importação', async () => {
    // Primeira importação falha na transação (rollback) e deve liberar o lock
    cfg.failTxDelete = true
    mockSheetToJson.mockImplementation(() => [linhaMatricula()])

    const primeiroErro = await capturarErro(ImportacaoMatriculaService.importar(BUFFER, 'a.xlsx'))
    expect(primeiroErro).toBeInstanceOf(AppError)
    expect((primeiroErro as AppError).details).toEqual({ rollback: true })

    // Segunda importação (após a falha) adquire o lock normalmente
    cfg.failTxDelete = false
    const result = await ImportacaoMatriculaService.importar(BUFFER, 'b.xlsx')

    expect(result).toMatchObject({ status: 'success', successRows: 1 })
  })
})
