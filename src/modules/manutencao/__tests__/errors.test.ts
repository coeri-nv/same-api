import { describe, expect, it } from 'bun:test'

import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'

import {
  ManutencaoCalendariosFailedError,
  ManutencaoCursosFailedError,
  ManutencaoOperacaoConcorrenteError,
  ManutencaoResetSistemaFailedError,
} from '../errors'

describe('ManutencaoCalendariosFailedError', () => {
  it('deve ser instância de AppError', () => {
    expect(new ManutencaoCalendariosFailedError()).toBeInstanceOf(AppError)
  })

  it('deve ter code MANUTENCAO_CALENDARIOS_FAILED', () => {
    expect(new ManutencaoCalendariosFailedError().code).toBe(
      ErrorCode.MANUTENCAO_CALENDARIOS_FAILED,
    )
  })

  it('deve ter status 500', () => {
    expect(new ManutencaoCalendariosFailedError().statusCode).toBe(
      HttpStatusCode.INTERNAL_SERVER_ERROR,
    )
  })

  it('deve ter mensagem padrão', () => {
    expect(new ManutencaoCalendariosFailedError().message).toBe('Erro ao apagar calendários')
  })

  it('deve aceitar mensagem personalizada', () => {
    const error = new ManutencaoCalendariosFailedError('Falha no banco')
    expect(error.message).toBe('Falha no banco')
  })
})

describe('ManutencaoCursosFailedError', () => {
  it('deve ser instância de AppError', () => {
    expect(new ManutencaoCursosFailedError()).toBeInstanceOf(AppError)
  })

  it('deve ter code MANUTENCAO_CURSOS_FAILED', () => {
    expect(new ManutencaoCursosFailedError().code).toBe(ErrorCode.MANUTENCAO_CURSOS_FAILED)
  })

  it('deve ter status 500', () => {
    expect(new ManutencaoCursosFailedError().statusCode).toBe(HttpStatusCode.INTERNAL_SERVER_ERROR)
  })

  it('deve ter mensagem padrão', () => {
    expect(new ManutencaoCursosFailedError().message).toBe('Erro ao apagar cursos')
  })

  it('deve aceitar mensagem personalizada', () => {
    const error = new ManutencaoCursosFailedError('Falha ao deletar cursos')
    expect(error.message).toBe('Falha ao deletar cursos')
  })
})

describe('ManutencaoResetSistemaFailedError', () => {
  it('deve ser instância de AppError', () => {
    expect(new ManutencaoResetSistemaFailedError()).toBeInstanceOf(AppError)
  })

  it('deve ter code MANUTENCAO_RESET_SISTEMA_FAILED', () => {
    expect(new ManutencaoResetSistemaFailedError().code).toBe(
      ErrorCode.MANUTENCAO_RESET_SISTEMA_FAILED,
    )
  })

  it('deve ter status 500', () => {
    expect(new ManutencaoResetSistemaFailedError().statusCode).toBe(
      HttpStatusCode.INTERNAL_SERVER_ERROR,
    )
  })

  it('deve ter mensagem padrão', () => {
    expect(new ManutencaoResetSistemaFailedError().message).toBe('Erro ao resetar o sistema')
  })

  it('deve aceitar mensagem personalizada', () => {
    const error = new ManutencaoResetSistemaFailedError('Reset do sistema falhou')
    expect(error.message).toBe('Reset do sistema falhou')
  })
})

describe('ManutencaoOperacaoConcorrenteError', () => {
  it('deve ser instância de AppError', () => {
    expect(new ManutencaoOperacaoConcorrenteError()).toBeInstanceOf(AppError)
  })

  it('deve ter code IMPORTACAO_CONCORRENTE (lock global compartilhado)', () => {
    expect(new ManutencaoOperacaoConcorrenteError().code).toBe(ErrorCode.IMPORTACAO_CONCORRENTE)
  })

  it('deve ter status 503', () => {
    expect(new ManutencaoOperacaoConcorrenteError().statusCode).toBe(
      HttpStatusCode.SERVICE_UNAVAILABLE,
    )
  })

  it('deve ter mensagem padrão', () => {
    expect(new ManutencaoOperacaoConcorrenteError().message).toContain(
      'operação pesada em andamento',
    )
  })

  it('deve aceitar mensagem personalizada', () => {
    const error = new ManutencaoOperacaoConcorrenteError('Operação em andamento')
    expect(error.message).toBe('Operação em andamento')
  })
})
