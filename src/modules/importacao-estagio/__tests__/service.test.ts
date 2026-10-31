import type { WorkBook } from 'xlsx'

import { beforeEach, describe, expect, it, mock } from 'bun:test'

import { estagio as estagioTable } from '@/database/schema'
import { ErrorCode } from '@/errors/error-codes'
import { silenciarConsole } from '@/test-utils/silence-console'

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
const mockSheetToJsonHeader1 = mockSheetToJson

mock.module('xlsx', () => ({
  read: mockXlsxRead,
  utils: { sheet_to_json: mockSheetToJsonHeader1 },
}))

interface DbCall {
  data: Record<string, unknown>
  table: unknown
}

const txInsertCalls: DbCall[] = []
const txDeleteCalls: unknown[] = []

const cfg = {
  txInsertReturning: mock<(table: unknown, data: unknown) => unknown[]>(),
}

mock.module('@/database/client', () => {
  const tx = {
    delete: (table: unknown) => {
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
  }

  return {
    db: {
      transaction: (callback: (t: typeof tx) => Promise<unknown>) => callback(tx),
    },
  }
})

const { ImportacaoEstagioService, normalizarCabecalho } = await import('../service')

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const BUFFER = new ArrayBuffer(8)

// Cabeçalhos exatamente como saem no relatório do sistema de origem:
// a coluna de carga horária vem SEM cabeçalho e as de situação saem como
// "Situ. Estágio"/"Situ. Curso"
const CABECALHOS_RELATORIO = [
  'ID',
  'Campus',
  'Curso',
  'Estudante',
  'Orientador',
  'Convênio',
  'Tipo',
  'Data de início',
  'Data de Previsão de Encerramento',
  'Lançamento Plano de Atividades/ Avaliação',
  'Data Fechamento',
  '',
  'Situ. Estágio',
  'Situ. Curso',
  'Ações',
]

function linhaRelatorio(overrides: Record<string, unknown> = {}): unknown[] {
  return [
    overrides.id ?? 8112,
    overrides.campus ?? 'NV',
    overrides.curso ?? '098 - Técnico em Informática para Internet',
    overrides.estudante ?? 'JOE DOE',
    overrides.orientador ?? 'PAULO',
    overrides.convenio ?? 'Estágio Interno - Edital nº 010/2023',
    overrides.tipo ?? 'Obrigatório',
    overrides.data_de_inicio ?? '20/03/2023',
    overrides.data_de_previsao_de_encerramento ?? '09/06/2023',
    overrides.lancamento ?? 'Sim',
    overrides.data_fechamento ?? '27/11/2023',
    overrides.carga_horaria ?? 180,
    overrides.situ_estagio ?? 'Finalizado',
    overrides.situ_curso ?? 'Concluído',
    'excluir',
  ]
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
  txDeleteCalls.length = 0
  txInsertCalls.length = 0
  cfg.txInsertReturning.mockClear()
  cfg.txInsertReturning.mockImplementation((_table: unknown, data: unknown) => [data])

  mockXlsxRead.mockClear()
  mockSheetToJson.mockClear()

  mockXlsxRead.mockImplementation(() => workbookComRef('A1:O3'))
  mockSheetToJson.mockImplementation(() => [])
})

async function capturarErro(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise
  } catch (error) {
    return error
  }
  throw new Error('Esperava que a promise rejeitasse')
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('normalizarCabecalho', () => {
  it('normaliza os cabeçalhos do relatório para snake_case', () => {
    for (const [raw, esperado] of [
      ['ID', 'id'],
      ['Campus', 'campus'],
      ['Convênio', 'convenio'],
      ['Data de início', 'data_de_inicio'],
      ['Data de Previsão de Encerramento', 'data_de_previsao_de_encerramento'],
      ['Lançamento Plano de Atividades/ Avaliação', 'lancamento_plano_de_atividades_avaliacao'],
      ['Carga horária', 'carga_horaria'],
      ['Situ. Estágio', 'situ_estagio'],
      ['Situ. Curso', 'situ_curso'],
      ['Ações', 'acoes'],
    ] as const) {
      expect(normalizarCabecalho(raw)).toBe(esperado)
    }
  })
})

describe('ImportacaoEstagioService.importar - arquivo válido', () => {
  it('deve importar linha válida do relatório original', async () => {
    mockSheetToJson.mockImplementation(() => [CABECALHOS_RELATORIO, linhaRelatorio()])

    const result = await ImportacaoEstagioService.importar(BUFFER, 'estagios.xlsx')

    expect(result).toMatchObject({
      errors: [],
      filename: 'estagios.xlsx',
      processedRows: 1,
      status: 'success',
      successRows: 1,
      totalRows: 1,
    })

    // Substituição completa: apaga antes de inserir
    expect(txDeleteCalls).toEqual([estagioTable])

    const [insert] = txInsertCalls
    expect(insert.table).toBe(estagioTable)
    // As colunas "Campus", "Situ. Curso" e "Ações" são aceitas, mas ignoradas
    expect(insert.data).toEqual({
      cargaHoraria: 180,
      codigoExterno: 8112,
      convenio: 'Estágio Interno - Edital nº 010/2023',
      cursoCodigo: '098',
      cursoNome: 'Técnico em Informática para Internet',
      dataFechamento: '2023-11-27',
      dataInicio: '2023-03-20',
      dataPrevisaoEncerramento: '2023-06-09',
      estudanteNome: 'JOE DOE',
      orientador: 'PAULO',
      planoAtividades: true,
      situacao: 'Finalizado',
      tipo: 'Obrigatório',
    })
  })

  it('deve atribuir a carga horária da coluna sem cabeçalho (formato real do relatório)', async () => {
    mockSheetToJson.mockImplementation(() => [CABECALHOS_RELATORIO, linhaRelatorio()])

    const result = await ImportacaoEstagioService.importar(BUFFER, 'estagios.xlsx')

    expect(result).toMatchObject({ errors: [], successRows: 1 })
    expect(txInsertCalls[0].data).toMatchObject({ cargaHoraria: 180 })
  })

  it('deve registrar erro por linha com ID externo duplicado na planilha', async () => {
    mockSheetToJson.mockImplementation(() => [
      CABECALHOS_RELATORIO,
      linhaRelatorio(),
      linhaRelatorio(),
    ])

    const result = await ImportacaoEstagioService.importar(BUFFER, 'estagios.xlsx')

    expect(result.successRows).toBe(1)
    expect(result.errors[0].error).toContain('(linha duplicada)')
  })

  it('deve aceitar células opcionais vazias', async () => {
    mockSheetToJson.mockImplementation(() => [
      CABECALHOS_RELATORIO,
      linhaRelatorio({
        carga_horaria: '',
        convenio: '',
        data_de_previsao_de_encerramento: '',
        data_fechamento: '',
        lancamento: '',
        orientador: '',
        situ_curso: '',
        situ_estagio: '',
      }),
    ])

    const result = await ImportacaoEstagioService.importar(BUFFER, 'estagios.xlsx')

    expect(result.successRows).toBe(1)
    expect(txInsertCalls[0].data).toMatchObject({
      cargaHoraria: null,
      dataFechamento: null,
      dataPrevisaoEncerramento: null,
      orientador: null,
      planoAtividades: null,
      situacao: 'Iniciado',
    })
  })
})

describe('ImportacaoEstagioService.importar - linhas com erro', () => {
  it('deve registrar erro por linha em ID externo inválido e continuar', async () => {
    mockSheetToJson.mockImplementation(() => [
      CABECALHOS_RELATORIO,
      linhaRelatorio({ id: 'abc' }),
      linhaRelatorio(),
    ])

    const result = await ImportacaoEstagioService.importar(BUFFER, 'estagios.xlsx')

    expect(result).toMatchObject({
      processedRows: 2,
      status: 'success',
      successRows: 1,
      totalRows: 2,
    })
    expect(result.errors[0]).toMatchObject({
      error: 'ID externo inválido: "abc"',
      rowNumber: 2,
      studentName: 'JOE DOE',
    })
  })

  it('deve registrar erro por linha com estudante ausente', async () => {
    mockSheetToJson.mockImplementation(() => [
      CABECALHOS_RELATORIO,
      linhaRelatorio({ estudante: '' }),
    ])

    const result = await ImportacaoEstagioService.importar(BUFFER, 'estagios.xlsx')

    expect(result.errors[0].error).toBe('Nome do estudante é obrigatório')
  })

  it('deve registrar erro por linha com data de início inválida', async () => {
    mockSheetToJson.mockImplementation(() => [
      CABECALHOS_RELATORIO,
      linhaRelatorio({ data_de_inicio: '31/99/2026' }),
    ])

    const result = await ImportacaoEstagioService.importar(BUFFER, 'estagios.xlsx')

    expect(result.errors[0].error).toBe('Data de início inválida ou vazia: "31/99/2026"')
  })

  it('deve registrar erro por linha com plano de atividades com valor desconhecido', async () => {
    mockSheetToJson.mockImplementation(() => [
      CABECALHOS_RELATORIO,
      linhaRelatorio({ lancamento: 'talvez' }),
    ])

    const result = await ImportacaoEstagioService.importar(BUFFER, 'estagios.xlsx')

    expect(result.errors[0].error).toBe('Lançamento do plano de atividades inválido: "talvez"')
  })
})

describe('ImportacaoEstagioService.importar - arquivo inválido', () => {
  it('deve rejeitar arquivo corrompido', async () => {
    mockXlsxRead.mockImplementation(() => {
      throw new Error('boom')
    })

    const error = await capturarErro(ImportacaoEstagioService.importar(BUFFER, 'estagios.xlsx'))

    expect(error).toBeInstanceOf(ImportacaoArquivoCorrompidoError)
  })

  it('deve rejeitar planilha sem colunas obrigatórias', async () => {
    mockSheetToJson.mockImplementation(() => [
      ['ID', 'Tipo', 'Ações'],
      [1, 'Obrigatório', 'x'],
    ])

    const error = await capturarErro(ImportacaoEstagioService.importar(BUFFER, 'estagios.xlsx'))

    expect(error).toBeInstanceOf(ImportacaoColunasInvalidasError)
    if (error instanceof ImportacaoColunasInvalidasError) {
      expect(error.code).toBe(ErrorCode.IMPORTACAO_COLUNAS_INVALIDAS)
    }
  })

  it('deve rejeitar arquivo sem linhas de dados', async () => {
    mockSheetToJson.mockImplementation(() => [CABECALHOS_RELATORIO])

    const error = await capturarErro(ImportacaoEstagioService.importar(BUFFER, 'estagios.xlsx'))

    expect(error).toBeInstanceOf(ImportacaoArquivoInvalidoError)
  })

  it('deve rejeitar quando já existe importação em andamento', async () => {
    // Adquire o lock como se outra importação estivesse em execução
    const processing = await import('@/modules/health/processing')

    expect(processing.tryStartProcessing('teste-outro-import')).toBe(true)

    try {
      const error = await capturarErro(ImportacaoEstagioService.importar(BUFFER, 'estagios.xlsx'))

      expect(error).toBeInstanceOf(ImportacaoConcorrenteError)
    } finally {
      processing.finishProcessing()
    }
  })
})
