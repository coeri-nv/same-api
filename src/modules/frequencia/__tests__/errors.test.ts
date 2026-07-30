import { describe, expect, it } from 'bun:test'

import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'

import {
  FrequenciaCreationError,
  FrequenciaDeleteError,
  FrequenciaMatriculaUCConflictError,
  FrequenciaNotFoundError,
  FrequenciaUpdateError,
} from '../errors'

describe('FrequenciaCreationError', () => {
  it('deve ser instância de AppError', () => {
    expect(new FrequenciaCreationError()).toBeInstanceOf(AppError)
  })

  it('deve ter code FREQUENCIA_NOT_CREATED', () => {
    expect(new FrequenciaCreationError().code).toBe(ErrorCode.FREQUENCIA_NOT_CREATED)
  })

  it('deve ter status 500', () => {
    expect(new FrequenciaCreationError().statusCode).toBe(HttpStatusCode.INTERNAL_SERVER_ERROR)
  })

  it('deve ter mensagem padrão', () => {
    expect(new FrequenciaCreationError().message).toBe('Erro ao criar frequência')
  })

  it('deve aceitar mensagem personalizada', () => {
    const error = new FrequenciaCreationError('Falha no banco')
    expect(error.message).toBe('Falha no banco')
  })

  it('deve ter details null por padrão', () => {
    expect(new FrequenciaCreationError().details).toBeNull()
  })
})

describe('FrequenciaDeleteError', () => {
  it('deve ter code FREQUENCIA_NOT_DELETED', () => {
    expect(new FrequenciaDeleteError().code).toBe(ErrorCode.FREQUENCIA_NOT_DELETED)
  })

  it('deve ter status 500', () => {
    expect(new FrequenciaDeleteError().statusCode).toBe(HttpStatusCode.INTERNAL_SERVER_ERROR)
  })

  it('deve ter mensagem padrão', () => {
    expect(new FrequenciaDeleteError().message).toBe('Erro ao deletar frequência')
  })
})

describe('FrequenciaNotFoundError', () => {
  it('deve ter code FREQUENCIA_NOT_FOUND', () => {
    expect(new FrequenciaNotFoundError().code).toBe(ErrorCode.FREQUENCIA_NOT_FOUND)
  })

  it('deve ter status 404', () => {
    expect(new FrequenciaNotFoundError().statusCode).toBe(HttpStatusCode.NOT_FOUND)
  })

  it('deve ter mensagem fixa', () => {
    expect(new FrequenciaNotFoundError().message).toBe('Frequência não encontrada')
  })
})

describe('FrequenciaUpdateError', () => {
  it('deve ter code FREQUENCIA_NOT_UPDATED', () => {
    expect(new FrequenciaUpdateError().code).toBe(ErrorCode.FREQUENCIA_NOT_UPDATED)
  })

  it('deve ter status 500', () => {
    expect(new FrequenciaUpdateError().statusCode).toBe(HttpStatusCode.INTERNAL_SERVER_ERROR)
  })

  it('deve ter mensagem padrão', () => {
    expect(new FrequenciaUpdateError().message).toBe('Erro ao atualizar frequência')
  })

  it('deve aceitar mensagem personalizada', () => {
    const error = new FrequenciaUpdateError('Falha na atualização')
    expect(error.message).toBe('Falha na atualização')
  })
})

describe('FrequenciaMatriculaUCConflictError', () => {
  it('deve ser instância de AppError', () => {
    expect(new FrequenciaMatriculaUCConflictError()).toBeInstanceOf(AppError)
  })

  it('deve ter code FREQUENCIA_MATRICULA_UC_CONFLICT', () => {
    expect(new FrequenciaMatriculaUCConflictError().code).toBe(
      ErrorCode.FREQUENCIA_MATRICULA_UC_CONFLICT,
    )
  })

  it('deve ter status 409', () => {
    expect(new FrequenciaMatriculaUCConflictError().statusCode).toBe(HttpStatusCode.CONFLICT)
  })

  it('deve ter mensagem fixa', () => {
    expect(new FrequenciaMatriculaUCConflictError().message).toBe(
      'Esta matrícula já possui registro de frequência para esta unidade curricular',
    )
  })
})
