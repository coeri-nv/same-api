import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'

export class ConviteCreationError extends AppError {
  constructor(message = 'Erro ao criar convite') {
    super(ErrorCode.CONVITE_NOT_CREATED, message, HttpStatusCode.INTERNAL_SERVER_ERROR)
    Object.setPrototypeOf(this, ConviteCreationError.prototype)
  }
}

export class ConviteDeleteError extends AppError {
  constructor(message = 'Erro ao revogar convite') {
    super(ErrorCode.CONVITE_NOT_DELETED, message, HttpStatusCode.INTERNAL_SERVER_ERROR)
    Object.setPrototypeOf(this, ConviteDeleteError.prototype)
  }
}

export class ConviteEmailPendenteError extends AppError {
  constructor() {
    super(
      ErrorCode.CONVITE_EMAIL_PENDENTE,
      'Já existe um convite pendente para este e-mail',
      HttpStatusCode.CONFLICT,
    )
    Object.setPrototypeOf(this, ConviteEmailPendenteError.prototype)
  }
}

/** Convite expirado (não pode ser reenviado — precisa de um novo). */
export class ConviteExpiradoError extends AppError {
  constructor() {
    super(ErrorCode.CONVITE_EXPIRADO, 'Convite expirado', HttpStatusCode.BAD_REQUEST)
    Object.setPrototypeOf(this, ConviteExpiradoError.prototype)
  }
}

/**
 * Token inexistente, expirado ou já utilizado. Mensagem genérica de propósito:
 * não revela qual das condições falhou (evita enumeração de tokens válidos).
 */
export class ConviteInvalidError extends AppError {
  constructor() {
    super(ErrorCode.CONVITE_INVALID, 'Convite inválido ou expirado', HttpStatusCode.BAD_REQUEST)
    Object.setPrototypeOf(this, ConviteInvalidError.prototype)
  }
}

/** Convite já utilizado (não pode ser reenviado — precisa de um novo). */
export class ConviteJaUtilizadoError extends AppError {
  constructor() {
    super(ErrorCode.CONVITE_INVALID, 'Convite inválido ou expirado', HttpStatusCode.BAD_REQUEST)
    Object.setPrototypeOf(this, ConviteJaUtilizadoError.prototype)
  }
}

export class ConviteNotFoundError extends AppError {
  constructor() {
    super(ErrorCode.CONVITE_NOT_FOUND, 'Convite não encontrado', HttpStatusCode.NOT_FOUND)
    Object.setPrototypeOf(this, ConviteNotFoundError.prototype)
  }
}
