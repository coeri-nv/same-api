import { describe, expect, it } from 'bun:test'

import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'

import {
  CalendarioCreationError,
  CalendarioDeleteError,
  CalendarioNotFoundError,
  CalendarioSemestreConflictError,
  CalendarioUpdateError,
} from '../errors'

describe('CalendarioCreationError', () => {
  it('deve ser instância de AppError', () => {
    expect(new CalendarioCreationError()).toBeInstanceOf(AppError)
  })

  it('deve ter code CALENDARIO_NOT_CREATED', () => {
    expect(new CalendarioCreationError().code).toBe(ErrorCode.CALENDARIO_NOT_CREATED)
  })

  it('deve ter status 500', () => {
    expect(new CalendarioCreationError().statusCode).toBe(HttpStatusCode.INTERNAL_SERVER_ERROR)
  })

  it('deve ter mensagem padrão', () => {
    expect(new CalendarioCreationError().message).toBe('Erro ao criar calendário')
  })

  it('deve aceitar mensagem personalizada', () => {
    const error = new CalendarioCreationError('Falha no banco')
    expect(error.message).toBe('Falha no banco')
  })

  it('deve ter details null por padrão', () => {
    expect(new CalendarioCreationError().details).toBeNull()
  })
})

describe('CalendarioDeleteError', () => {
  it('deve ter code CALENDARIO_NOT_DELETED', () => {
    expect(new CalendarioDeleteError().code).toBe(ErrorCode.CALENDARIO_NOT_DELETED)
  })

  it('deve ter status 500', () => {
    expect(new CalendarioDeleteError().statusCode).toBe(HttpStatusCode.INTERNAL_SERVER_ERROR)
  })

  it('deve ter mensagem padrão', () => {
    expect(new CalendarioDeleteError().message).toBe('Erro ao deletar calendário')
  })
})

describe('CalendarioNotFoundError', () => {
  it('deve ter code CALENDARIO_NOT_FOUND', () => {
    expect(new CalendarioNotFoundError().code).toBe(ErrorCode.CALENDARIO_NOT_FOUND)
  })

  it('deve ter status 404', () => {
    expect(new CalendarioNotFoundError().statusCode).toBe(HttpStatusCode.NOT_FOUND)
  })

  it('deve ter mensagem fixa', () => {
    expect(new CalendarioNotFoundError().message).toBe('Calendário não encontrado')
  })
})

describe('CalendarioSemestreConflictError', () => {
  it('deve ter code SEMESTRE_ALREADY_EXISTS', () => {
    expect(new CalendarioSemestreConflictError().code).toBe(ErrorCode.SEMESTRE_ALREADY_EXISTS)
  })

  it('deve ter status 409', () => {
    expect(new CalendarioSemestreConflictError().statusCode).toBe(HttpStatusCode.CONFLICT)
  })

  it('deve ter mensagem fixa', () => {
    expect(new CalendarioSemestreConflictError().message).toBe('Semestre já cadastrado')
  })
})

describe('CalendarioUpdateError', () => {
  it('deve ter code CALENDARIO_NOT_UPDATED', () => {
    expect(new CalendarioUpdateError().code).toBe(ErrorCode.CALENDARIO_NOT_UPDATED)
  })

  it('deve ter status 500', () => {
    expect(new CalendarioUpdateError().statusCode).toBe(HttpStatusCode.INTERNAL_SERVER_ERROR)
  })

  it('deve ter mensagem padrão', () => {
    expect(new CalendarioUpdateError().message).toBe('Erro ao atualizar calendário')
  })

  it('deve aceitar mensagem personalizada', () => {
    const error = new CalendarioUpdateError('Falha na atualização')
    expect(error.message).toBe('Falha na atualização')
  })
})
