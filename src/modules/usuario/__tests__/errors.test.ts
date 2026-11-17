import { describe, expect, it } from 'bun:test'

import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'

import {
  UsuarioCreationError,
  UsuarioDeleteError,
  UsuarioEmailConflictError,
  UsuarioLastUserError,
  UsuarioNotFoundError,
  UsuarioSelfDeleteError,
  UsuarioUpdateError,
} from '../errors'

describe('UsuarioCreationError', () => {
  it('deve ser instância de AppError', () => {
    expect(new UsuarioCreationError()).toBeInstanceOf(AppError)
  })

  it('deve ter code USUARIO_NOT_CREATED', () => {
    expect(new UsuarioCreationError().code).toBe(ErrorCode.USUARIO_NOT_CREATED)
  })

  it('deve ter status 500', () => {
    expect(new UsuarioCreationError().statusCode).toBe(HttpStatusCode.INTERNAL_SERVER_ERROR)
  })

  it('deve ter mensagem padrão', () => {
    expect(new UsuarioCreationError().message).toBe('Erro ao criar usuário')
  })

  it('deve aceitar mensagem personalizada', () => {
    const error = new UsuarioCreationError('Falha no banco')
    expect(error.message).toBe('Falha no banco')
  })

  it('deve ter details null por padrão', () => {
    expect(new UsuarioCreationError().details).toBeNull()
  })
})

describe('UsuarioDeleteError', () => {
  it('deve ter code USUARIO_NOT_DELETED', () => {
    expect(new UsuarioDeleteError().code).toBe(ErrorCode.USUARIO_NOT_DELETED)
  })

  it('deve ter status 500', () => {
    expect(new UsuarioDeleteError().statusCode).toBe(HttpStatusCode.INTERNAL_SERVER_ERROR)
  })

  it('deve ter mensagem padrão', () => {
    expect(new UsuarioDeleteError().message).toBe('Erro ao deletar usuário')
  })
})

describe('UsuarioEmailConflictError', () => {
  it('deve ter code EMAIL_ALREADY_EXISTS', () => {
    expect(new UsuarioEmailConflictError().code).toBe(ErrorCode.EMAIL_ALREADY_EXISTS)
  })

  it('deve ter status 409', () => {
    expect(new UsuarioEmailConflictError().statusCode).toBe(HttpStatusCode.CONFLICT)
  })

  it('deve ter mensagem fixa', () => {
    expect(new UsuarioEmailConflictError().message).toBe('Email já cadastrado')
  })
})

describe('UsuarioNotFoundError', () => {
  it('deve ter code USUARIO_NOT_FOUND', () => {
    expect(new UsuarioNotFoundError().code).toBe(ErrorCode.USUARIO_NOT_FOUND)
  })

  it('deve ter status 404', () => {
    expect(new UsuarioNotFoundError().statusCode).toBe(HttpStatusCode.NOT_FOUND)
  })

  it('deve ter mensagem fixa', () => {
    expect(new UsuarioNotFoundError().message).toBe('Usuário não encontrado')
  })
})

describe('UsuarioUpdateError', () => {
  it('deve ter code USUARIO_NOT_UPDATED', () => {
    expect(new UsuarioUpdateError().code).toBe(ErrorCode.USUARIO_NOT_UPDATED)
  })

  it('deve ter status 500', () => {
    expect(new UsuarioUpdateError().statusCode).toBe(HttpStatusCode.INTERNAL_SERVER_ERROR)
  })

  it('deve ter mensagem padrão', () => {
    expect(new UsuarioUpdateError().message).toBe('Erro ao atualizar usuário')
  })

  it('deve aceitar mensagem personalizada', () => {
    const error = new UsuarioUpdateError('Falha na atualização')
    expect(error.message).toBe('Falha na atualização')
  })
})

describe('UsuarioLastUserError', () => {
  it('deve ter code USUARIO_LAST_USER', () => {
    expect(new UsuarioLastUserError().code).toBe(ErrorCode.USUARIO_LAST_USER)
  })

  it('deve ter status 409', () => {
    expect(new UsuarioLastUserError().statusCode).toBe(HttpStatusCode.CONFLICT)
  })

  it('deve ter mensagem fixa', () => {
    expect(new UsuarioLastUserError().message).toBe(
      'Não é possível excluir o único usuário do sistema',
    )
  })
})

describe('UsuarioSelfDeleteError', () => {
  it('deve ter code USUARIO_SELF_DELETE', () => {
    expect(new UsuarioSelfDeleteError().code).toBe(ErrorCode.USUARIO_SELF_DELETE)
  })

  it('deve ter status 400', () => {
    expect(new UsuarioSelfDeleteError().statusCode).toBe(HttpStatusCode.BAD_REQUEST)
  })

  it('deve ter mensagem fixa', () => {
    expect(new UsuarioSelfDeleteError().message).toBe(
      'Você não pode excluir a própria conta por esta rota',
    )
  })
})
