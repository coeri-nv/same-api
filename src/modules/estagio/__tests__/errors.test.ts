import { describe, expect, it } from 'bun:test'

import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'

import {
  EstagioCodigoExternoConflictError,
  EstagioCreationError,
  EstagioDeleteError,
  EstagioNotFoundError,
  EstagioUpdateError,
} from '../errors'

describe('EstagioCreationError', () => {
  it('deve ser instância de AppError', () => {
    expect(new EstagioCreationError()).toBeInstanceOf(AppError)
  })

  it('deve ter code ESTAGIO_NOT_CREATED', () => {
    expect(new EstagioCreationError().code).toBe(ErrorCode.ESTAGIO_NOT_CREATED)
  })

  it('deve ter status 500', () => {
    expect(new EstagioCreationError().statusCode).toBe(HttpStatusCode.INTERNAL_SERVER_ERROR)
  })

  it('deve ter mensagem padrão', () => {
    expect(new EstagioCreationError().message).toBe('Erro ao criar estágio')
  })

  it('deve aceitar mensagem personalizada', () => {
    const error = new EstagioCreationError('Falha no banco')
    expect(error.message).toBe('Falha no banco')
  })
})

describe('EstagioDeleteError', () => {
  it('deve ter code ESTAGIO_NOT_DELETED', () => {
    expect(new EstagioDeleteError().code).toBe(ErrorCode.ESTAGIO_NOT_DELETED)
  })

  it('deve ter status 500', () => {
    expect(new EstagioDeleteError().statusCode).toBe(HttpStatusCode.INTERNAL_SERVER_ERROR)
  })

  it('deve ter mensagem padrão', () => {
    expect(new EstagioDeleteError().message).toBe('Erro ao deletar estágio')
  })
})

describe('EstagioNotFoundError', () => {
  it('deve ter code ESTAGIO_NOT_FOUND', () => {
    expect(new EstagioNotFoundError().code).toBe(ErrorCode.ESTAGIO_NOT_FOUND)
  })

  it('deve ter status 404', () => {
    expect(new EstagioNotFoundError().statusCode).toBe(HttpStatusCode.NOT_FOUND)
  })

  it('deve ter mensagem fixa', () => {
    expect(new EstagioNotFoundError().message).toBe('Estágio não encontrado')
  })
})

describe('EstagioUpdateError', () => {
  it('deve ter code ESTAGIO_NOT_UPDATED', () => {
    expect(new EstagioUpdateError().code).toBe(ErrorCode.ESTAGIO_NOT_UPDATED)
  })

  it('deve ter status 500', () => {
    expect(new EstagioUpdateError().statusCode).toBe(HttpStatusCode.INTERNAL_SERVER_ERROR)
  })

  it('deve ter mensagem padrão', () => {
    expect(new EstagioUpdateError().message).toBe('Erro ao atualizar estágio')
  })

  it('deve aceitar mensagem personalizada', () => {
    const error = new EstagioUpdateError('Falha na atualização')
    expect(error.message).toBe('Falha na atualização')
  })
})

describe('EstagioCodigoExternoConflictError', () => {
  it('deve ser instância de AppError', () => {
    expect(new EstagioCodigoExternoConflictError()).toBeInstanceOf(AppError)
  })

  it('deve ter code ESTAGIO_CODIGO_EXTERNO_CONFLICT', () => {
    expect(new EstagioCodigoExternoConflictError().code).toBe(
      ErrorCode.ESTAGIO_CODIGO_EXTERNO_CONFLICT,
    )
  })

  it('deve ter status 409', () => {
    expect(new EstagioCodigoExternoConflictError().statusCode).toBe(HttpStatusCode.CONFLICT)
  })

  it('deve ter mensagem fixa', () => {
    expect(new EstagioCodigoExternoConflictError().message).toBe(
      'Já existe um estágio registrado com este ID externo do relatório',
    )
  })
})
