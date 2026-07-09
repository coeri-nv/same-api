import { describe, expect, it } from 'bun:test'

import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'

import {
  CursoCreationError,
  CursoDeleteError,
  CursoHasMatriculasError,
  CursoNomeMatrizConflictError,
  CursoNotFoundError,
  CursoUpdateError,
} from '../errors'

describe('CursoCreationError', () => {
  it('deve ser instância de AppError', () => {
    expect(new CursoCreationError()).toBeInstanceOf(AppError)
  })

  it('deve ter code CURSO_NOT_CREATED', () => {
    expect(new CursoCreationError().code).toBe(ErrorCode.CURSO_NOT_CREATED)
  })

  it('deve ter status 500', () => {
    expect(new CursoCreationError().statusCode).toBe(HttpStatusCode.INTERNAL_SERVER_ERROR)
  })

  it('deve ter mensagem padrão', () => {
    expect(new CursoCreationError().message).toBe('Erro ao criar curso')
  })

  it('deve aceitar mensagem personalizada', () => {
    const error = new CursoCreationError('Falha no banco')
    expect(error.message).toBe('Falha no banco')
  })

  it('deve ter details null por padrão', () => {
    expect(new CursoCreationError().details).toBeNull()
  })
})

describe('CursoDeleteError', () => {
  it('deve ter code CURSO_NOT_DELETED', () => {
    expect(new CursoDeleteError().code).toBe(ErrorCode.CURSO_NOT_DELETED)
  })

  it('deve ter status 500', () => {
    expect(new CursoDeleteError().statusCode).toBe(HttpStatusCode.INTERNAL_SERVER_ERROR)
  })

  it('deve ter mensagem padrão', () => {
    expect(new CursoDeleteError().message).toBe('Erro ao deletar curso')
  })
})

describe('CursoNomeMatrizConflictError', () => {
  it('deve ter code CURSO_NOME_MATRIZ_CONFLICT', () => {
    expect(new CursoNomeMatrizConflictError().code).toBe(ErrorCode.CURSO_NOME_MATRIZ_CONFLICT)
  })

  it('deve ter status 409', () => {
    expect(new CursoNomeMatrizConflictError().statusCode).toBe(HttpStatusCode.CONFLICT)
  })

  it('deve ter mensagem fixa', () => {
    expect(new CursoNomeMatrizConflictError().message).toBe(
      'Curso com este nome e matriz de vínculo já cadastrado',
    )
  })
})

describe('CursoHasMatriculasError', () => {
  it('deve ter code CURSO_HAS_MATRICULAS', () => {
    expect(new CursoHasMatriculasError().code).toBe(ErrorCode.CURSO_HAS_MATRICULAS)
  })

  it('deve ter status 409', () => {
    expect(new CursoHasMatriculasError().statusCode).toBe(HttpStatusCode.CONFLICT)
  })

  it('deve ter mensagem fixa', () => {
    expect(new CursoHasMatriculasError().message).toBe(
      'Curso não pode ser deletado pois possui matrículas vinculadas',
    )
  })
})

describe('CursoNotFoundError', () => {
  it('deve ter code CURSO_NOT_FOUND', () => {
    expect(new CursoNotFoundError().code).toBe(ErrorCode.CURSO_NOT_FOUND)
  })

  it('deve ter status 404', () => {
    expect(new CursoNotFoundError().statusCode).toBe(HttpStatusCode.NOT_FOUND)
  })

  it('deve ter mensagem fixa', () => {
    expect(new CursoNotFoundError().message).toBe('Curso não encontrado')
  })
})

describe('CursoUpdateError', () => {
  it('deve ter code CURSO_NOT_UPDATED', () => {
    expect(new CursoUpdateError().code).toBe(ErrorCode.CURSO_NOT_UPDATED)
  })

  it('deve ter status 500', () => {
    expect(new CursoUpdateError().statusCode).toBe(HttpStatusCode.INTERNAL_SERVER_ERROR)
  })

  it('deve ter mensagem padrão', () => {
    expect(new CursoUpdateError().message).toBe('Erro ao atualizar curso')
  })

  it('deve aceitar mensagem personalizada', () => {
    const error = new CursoUpdateError('Falha na atualização')
    expect(error.message).toBe('Falha na atualização')
  })
})
