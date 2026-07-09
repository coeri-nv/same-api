import { describe, expect, it } from 'bun:test'

import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'

import {
  EstudanteCreationError,
  EstudanteDeleteError,
  EstudanteEmailConflictError,
  EstudanteNotFoundError,
  EstudanteUpdateError,
} from '../errors'

describe('EstudanteCreationError', () => {
  it('deve ser instância de AppError', () => {
    expect(new EstudanteCreationError()).toBeInstanceOf(AppError)
  })

  it('deve ter code ESTUDANTE_NOT_CREATED', () => {
    expect(new EstudanteCreationError().code).toBe(ErrorCode.ESTUDANTE_NOT_CREATED)
  })

  it('deve ter status 500', () => {
    expect(new EstudanteCreationError().statusCode).toBe(HttpStatusCode.INTERNAL_SERVER_ERROR)
  })

  it('deve ter mensagem padrão', () => {
    expect(new EstudanteCreationError().message).toBe('Erro ao criar estudante')
  })

  it('deve aceitar mensagem personalizada', () => {
    const error = new EstudanteCreationError('Falha no banco')
    expect(error.message).toBe('Falha no banco')
  })

  it('deve ter details null por padrão', () => {
    expect(new EstudanteCreationError().details).toBeNull()
  })
})

describe('EstudanteDeleteError', () => {
  it('deve ter code ESTUDANTE_NOT_DELETED', () => {
    expect(new EstudanteDeleteError().code).toBe(ErrorCode.ESTUDANTE_NOT_DELETED)
  })

  it('deve ter status 500', () => {
    expect(new EstudanteDeleteError().statusCode).toBe(HttpStatusCode.INTERNAL_SERVER_ERROR)
  })

  it('deve ter mensagem padrão', () => {
    expect(new EstudanteDeleteError().message).toBe('Erro ao deletar estudante')
  })
})

describe('EstudanteEmailConflictError', () => {
  it('deve ter code EMAIL_ALREADY_EXISTS', () => {
    expect(new EstudanteEmailConflictError().code).toBe(ErrorCode.EMAIL_ALREADY_EXISTS)
  })

  it('deve ter status 409', () => {
    expect(new EstudanteEmailConflictError().statusCode).toBe(HttpStatusCode.CONFLICT)
  })

  it('deve ter mensagem fixa', () => {
    expect(new EstudanteEmailConflictError().message).toBe('Email já cadastrado')
  })
})

describe('EstudanteNotFoundError', () => {
  it('deve ter code ESTUDANTE_NOT_FOUND', () => {
    expect(new EstudanteNotFoundError().code).toBe(ErrorCode.ESTUDANTE_NOT_FOUND)
  })

  it('deve ter status 404', () => {
    expect(new EstudanteNotFoundError().statusCode).toBe(HttpStatusCode.NOT_FOUND)
  })

  it('deve ter mensagem fixa', () => {
    expect(new EstudanteNotFoundError().message).toBe('Estudante não encontrado')
  })
})

describe('EstudanteUpdateError', () => {
  it('deve ter code ESTUDANTE_NOT_UPDATED', () => {
    expect(new EstudanteUpdateError().code).toBe(ErrorCode.ESTUDANTE_NOT_UPDATED)
  })

  it('deve ter status 500', () => {
    expect(new EstudanteUpdateError().statusCode).toBe(HttpStatusCode.INTERNAL_SERVER_ERROR)
  })

  it('deve ter mensagem padrão', () => {
    expect(new EstudanteUpdateError().message).toBe('Erro ao atualizar estudante')
  })

  it('deve aceitar mensagem personalizada', () => {
    const error = new EstudanteUpdateError('Falha na atualização')
    expect(error.message).toBe('Falha na atualização')
  })
})
