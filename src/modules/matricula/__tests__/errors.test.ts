import { describe, expect, it } from 'bun:test'

import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'

import {
  MatriculaCodigoConflictError,
  MatriculaCreationError,
  MatriculaDeleteError,
  MatriculaNotFoundError,
  MatriculaUpdateError,
} from '../errors'

describe('MatriculaCodigoConflictError', () => {
  it('deve ser instância de AppError', () => {
    expect(new MatriculaCodigoConflictError()).toBeInstanceOf(AppError)
  })

  it('deve ter code MATRICULA_CODIGO_CONFLICT', () => {
    expect(new MatriculaCodigoConflictError().code).toBe(ErrorCode.MATRICULA_CODIGO_CONFLICT)
  })

  it('deve ter status 409', () => {
    expect(new MatriculaCodigoConflictError().statusCode).toBe(HttpStatusCode.CONFLICT)
  })

  it('deve ter mensagem fixa', () => {
    expect(new MatriculaCodigoConflictError().message).toBe('Código de matrícula já cadastrado')
  })
})

describe('MatriculaCreationError', () => {
  it('deve ter code MATRICULA_NOT_CREATED', () => {
    expect(new MatriculaCreationError().code).toBe(ErrorCode.MATRICULA_NOT_CREATED)
  })

  it('deve ter status 500', () => {
    expect(new MatriculaCreationError().statusCode).toBe(HttpStatusCode.INTERNAL_SERVER_ERROR)
  })

  it('deve ter mensagem padrão', () => {
    expect(new MatriculaCreationError().message).toBe('Erro ao criar matrícula')
  })

  it('deve aceitar mensagem personalizada', () => {
    const error = new MatriculaCreationError('Falha no banco')
    expect(error.message).toBe('Falha no banco')
  })

  it('deve ter details null por padrão', () => {
    expect(new MatriculaCreationError().details).toBeNull()
  })
})

describe('MatriculaDeleteError', () => {
  it('deve ter code MATRICULA_NOT_DELETED', () => {
    expect(new MatriculaDeleteError().code).toBe(ErrorCode.MATRICULA_NOT_DELETED)
  })

  it('deve ter status 500', () => {
    expect(new MatriculaDeleteError().statusCode).toBe(HttpStatusCode.INTERNAL_SERVER_ERROR)
  })

  it('deve ter mensagem padrão', () => {
    expect(new MatriculaDeleteError().message).toBe('Erro ao deletar matrícula')
  })
})

describe('MatriculaNotFoundError', () => {
  it('deve ter code MATRICULA_NOT_FOUND', () => {
    expect(new MatriculaNotFoundError().code).toBe(ErrorCode.MATRICULA_NOT_FOUND)
  })

  it('deve ter status 404', () => {
    expect(new MatriculaNotFoundError().statusCode).toBe(HttpStatusCode.NOT_FOUND)
  })

  it('deve ter mensagem fixa', () => {
    expect(new MatriculaNotFoundError().message).toBe('Matrícula não encontrada')
  })
})

describe('MatriculaUpdateError', () => {
  it('deve ter code MATRICULA_NOT_UPDATED', () => {
    expect(new MatriculaUpdateError().code).toBe(ErrorCode.MATRICULA_NOT_UPDATED)
  })

  it('deve ter status 500', () => {
    expect(new MatriculaUpdateError().statusCode).toBe(HttpStatusCode.INTERNAL_SERVER_ERROR)
  })

  it('deve ter mensagem padrão', () => {
    expect(new MatriculaUpdateError().message).toBe('Erro ao atualizar matrícula')
  })

  it('deve aceitar mensagem personalizada', () => {
    const error = new MatriculaUpdateError('Falha na atualização')
    expect(error.message).toBe('Falha na atualização')
  })
})
