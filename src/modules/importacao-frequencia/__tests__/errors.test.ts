import { describe, expect, it } from 'bun:test'

import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'

import {
  ImportacaoArquivoCorrompidoError,
  ImportacaoArquivoInvalidoError,
  ImportacaoArquivoMuitoGrandeError,
  ImportacaoColunasInvalidasError,
  ImportacaoConcorrenteError,
  ImportacaoReportError,
  ImportacaoReportNotFoundError,
} from '../errors'

describe('ImportacaoArquivoCorrompidoError', () => {
  it('deve ser instância de AppError', () => {
    expect(new ImportacaoArquivoCorrompidoError()).toBeInstanceOf(AppError)
  })

  it('deve ter code IMPORTACAO_ARQUIVO_CORROMPIDO', () => {
    expect(new ImportacaoArquivoCorrompidoError().code).toBe(
      ErrorCode.IMPORTACAO_ARQUIVO_CORROMPIDO,
    )
  })

  it('deve ter status 422', () => {
    expect(new ImportacaoArquivoCorrompidoError().statusCode).toBe(
      HttpStatusCode.UNPROCESSABLE_ENTITY,
    )
  })

  it('deve ter mensagem padrão', () => {
    expect(new ImportacaoArquivoCorrompidoError().message).toBe(
      'Arquivo XLSX corrompido ou com formato inválido',
    )
  })

  it('deve aceitar detalhes na mensagem', () => {
    const error = new ImportacaoArquivoCorrompidoError('Erro ao ler planilha')
    expect(error.message).toBe(
      'Arquivo XLSX corrompido ou com formato inválido: Erro ao ler planilha',
    )
  })
})

describe('ImportacaoArquivoInvalidoError', () => {
  it('deve ser instância de AppError', () => {
    expect(new ImportacaoArquivoInvalidoError()).toBeInstanceOf(AppError)
  })

  it('deve ter code IMPORTACAO_ARQUIVO_INVALIDO', () => {
    expect(new ImportacaoArquivoInvalidoError().code).toBe(ErrorCode.IMPORTACAO_ARQUIVO_INVALIDO)
  })

  it('deve ter status 400', () => {
    expect(new ImportacaoArquivoInvalidoError().statusCode).toBe(HttpStatusCode.BAD_REQUEST)
  })

  it('deve ter mensagem padrão', () => {
    expect(new ImportacaoArquivoInvalidoError().message).toBe('Arquivo inválido ou vazio')
  })

  it('deve aceitar mensagem personalizada', () => {
    const error = new ImportacaoArquivoInvalidoError('Planilha sem dados')
    expect(error.message).toBe('Planilha sem dados')
  })
})

describe('ImportacaoArquivoMuitoGrandeError', () => {
  it('deve ser instância de AppError', () => {
    expect(new ImportacaoArquivoMuitoGrandeError(50, '65.3')).toBeInstanceOf(AppError)
  })

  it('deve ter code IMPORTACAO_ARQUIVO_MUITO_GRANDE', () => {
    expect(new ImportacaoArquivoMuitoGrandeError(50, '65.3').code).toBe(
      ErrorCode.IMPORTACAO_ARQUIVO_MUITO_GRANDE,
    )
  })

  it('deve ter status 413', () => {
    expect(new ImportacaoArquivoMuitoGrandeError(50, '65.3').statusCode).toBe(
      HttpStatusCode.PAYLOAD_TOO_LARGE,
    )
  })

  it('deve montar mensagem com tamanho máximo e atual', () => {
    const error = new ImportacaoArquivoMuitoGrandeError(50, '65.3')
    expect(error.message).toBe('Arquivo excede o tamanho máximo de 50MB (tamanho: 65.3MB)')
  })
})

describe('ImportacaoColunasInvalidasError', () => {
  it('deve ser instância de AppError', () => {
    expect(new ImportacaoColunasInvalidasError([], [])).toBeInstanceOf(AppError)
  })

  it('deve ter code IMPORTACAO_COLUNAS_INVALIDAS', () => {
    expect(new ImportacaoColunasInvalidasError([], []).code).toBe(
      ErrorCode.IMPORTACAO_COLUNAS_INVALIDAS,
    )
  })

  it('deve ter status 400', () => {
    expect(new ImportacaoColunasInvalidasError([], []).statusCode).toBe(HttpStatusCode.BAD_REQUEST)
  })

  it('deve ter mensagem fixa', () => {
    expect(new ImportacaoColunasInvalidasError([], []).message).toBe(
      'Estrutura do arquivo XLSX inválida',
    )
  })

  it('deve incluir colunas faltantes no details', () => {
    const error = new ImportacaoColunasInvalidasError(['estudante'], [])
    expect(error.details).toEqual({
      columns: ['Colunas obrigatórias ausentes: estudante'],
      rollback: false,
    })
  })

  it('deve incluir colunas extras no details', () => {
    const error = new ImportacaoColunasInvalidasError([], ['coluna_extra'])
    expect(error.details).toEqual({
      columns: ['Colunas não reconhecidas: coluna_extra'],
      rollback: false,
    })
  })

  it('deve incluir ambos os tipos de colunas no details', () => {
    const error = new ImportacaoColunasInvalidasError(['estudante'], ['extra'])
    expect(error.details).toEqual({
      columns: ['Colunas obrigatórias ausentes: estudante', 'Colunas não reconhecidas: extra'],
      rollback: false,
    })
  })
})

describe('ImportacaoConcorrenteError', () => {
  it('deve ser instância de AppError', () => {
    expect(new ImportacaoConcorrenteError()).toBeInstanceOf(AppError)
  })

  it('deve ter code IMPORTACAO_CONCORRENTE', () => {
    expect(new ImportacaoConcorrenteError().code).toBe(ErrorCode.IMPORTACAO_CONCORRENTE)
  })

  it('deve ter status 503', () => {
    expect(new ImportacaoConcorrenteError().statusCode).toBe(HttpStatusCode.SERVICE_UNAVAILABLE)
  })

  it('deve ter mensagem fixa', () => {
    expect(new ImportacaoConcorrenteError().message).toBe(
      'Já existe uma importação em andamento. Aguarde a conclusão.',
    )
  })
})

describe('ImportacaoReportError', () => {
  it('deve ser instância de AppError', () => {
    expect(new ImportacaoReportError()).toBeInstanceOf(AppError)
  })

  it('deve ter code INTERNAL_ERROR', () => {
    expect(new ImportacaoReportError().code).toBe(ErrorCode.INTERNAL_ERROR)
  })

  it('deve ter status 500', () => {
    expect(new ImportacaoReportError().statusCode).toBe(HttpStatusCode.INTERNAL_SERVER_ERROR)
  })

  it('deve ter mensagem padrão', () => {
    expect(new ImportacaoReportError().message).toBe('Erro ao criar relatório de importação')
  })

  it('deve aceitar mensagem personalizada', () => {
    const error = new ImportacaoReportError('Falha ao persistir')
    expect(error.message).toBe('Falha ao persistir')
  })
})

describe('ImportacaoReportNotFoundError', () => {
  it('deve ser instância de AppError', () => {
    expect(new ImportacaoReportNotFoundError()).toBeInstanceOf(AppError)
  })

  it('deve ter code IMPORTACAO_REPORT_NOT_FOUND', () => {
    expect(new ImportacaoReportNotFoundError().code).toBe(ErrorCode.IMPORTACAO_REPORT_NOT_FOUND)
  })

  it('deve ter status 404', () => {
    expect(new ImportacaoReportNotFoundError().statusCode).toBe(HttpStatusCode.NOT_FOUND)
  })

  it('deve ter mensagem padrão', () => {
    expect(new ImportacaoReportNotFoundError().message).toBe(
      'Relatório de importação não encontrado',
    )
  })

  it('deve aceitar mensagem personalizada', () => {
    const error = new ImportacaoReportNotFoundError('Relatório não existe')
    expect(error.message).toBe('Relatório não existe')
  })
})
