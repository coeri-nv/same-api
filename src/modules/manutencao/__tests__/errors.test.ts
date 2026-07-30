import { describe, expect, it } from 'bun:test'

import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'

import {
  ManutencaoCalendariosFailedError,
  ManutencaoCursosFailedError,
  ManutencaoEstudantesFailedError,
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

describe('ManutencaoEstudantesFailedError', () => {
  it('deve ser instância de AppError', () => {
    expect(new ManutencaoEstudantesFailedError()).toBeInstanceOf(AppError)
  })

  it('deve ter code MANUTENCAO_ESTUDANTES_FAILED', () => {
    expect(new ManutencaoEstudantesFailedError().code).toBe(ErrorCode.MANUTENCAO_ESTUDANTES_FAILED)
  })

  it('deve ter status 500', () => {
    expect(new ManutencaoEstudantesFailedError().statusCode).toBe(
      HttpStatusCode.INTERNAL_SERVER_ERROR,
    )
  })

  it('deve ter mensagem padrão', () => {
    expect(new ManutencaoEstudantesFailedError().message).toBe('Erro ao resetar estudantes')
  })

  it('deve aceitar mensagem personalizada', () => {
    const error = new ManutencaoEstudantesFailedError('Reset falhou')
    expect(error.message).toBe('Reset falhou')
  })
})
