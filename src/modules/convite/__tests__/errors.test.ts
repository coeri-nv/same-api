import { describe, expect, it } from 'bun:test'

import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'

import {
  ConviteCreationError,
  ConviteDeleteError,
  ConviteEmailPendenteError,
  ConviteInvalidError,
  ConviteNotFoundError,
} from '../errors'

describe('ConviteCreationError', () => {
  it('deve ter code CONVITE_NOT_CREATED e status 500', () => {
    expect(new ConviteCreationError().code).toBe(ErrorCode.CONVITE_NOT_CREATED)
    expect(new ConviteCreationError().statusCode).toBe(HttpStatusCode.INTERNAL_SERVER_ERROR)
  })
})

describe('ConviteDeleteError', () => {
  it('deve ter code CONVITE_NOT_DELETED e status 500', () => {
    expect(new ConviteDeleteError().code).toBe(ErrorCode.CONVITE_NOT_DELETED)
    expect(new ConviteDeleteError().statusCode).toBe(HttpStatusCode.INTERNAL_SERVER_ERROR)
  })
})

describe('ConviteEmailPendenteError', () => {
  it('deve ter code CONVITE_EMAIL_PENDENTE e status 409', () => {
    expect(new ConviteEmailPendenteError().code).toBe(ErrorCode.CONVITE_EMAIL_PENDENTE)
    expect(new ConviteEmailPendenteError().statusCode).toBe(HttpStatusCode.CONFLICT)
    expect(new ConviteEmailPendenteError().message).toBe(
      'Já existe um convite pendente para este e-mail',
    )
  })
})

describe('ConviteInvalidError', () => {
  it('deve ter code CONVITE_INVALID e status 400', () => {
    expect(new ConviteInvalidError().code).toBe(ErrorCode.CONVITE_INVALID)
    expect(new ConviteInvalidError().statusCode).toBe(HttpStatusCode.BAD_REQUEST)
    expect(new ConviteInvalidError().message).toBe('Convite inválido ou expirado')
  })

  it('deve ser instância de AppError', () => {
    expect(new ConviteInvalidError()).toBeInstanceOf(AppError)
  })
})

describe('ConviteNotFoundError', () => {
  it('deve ter code CONVITE_NOT_FOUND e status 404', () => {
    expect(new ConviteNotFoundError().code).toBe(ErrorCode.CONVITE_NOT_FOUND)
    expect(new ConviteNotFoundError().statusCode).toBe(HttpStatusCode.NOT_FOUND)
    expect(new ConviteNotFoundError().message).toBe('Convite não encontrado')
  })
})
