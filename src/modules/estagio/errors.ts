import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'

export class EstagioCodigoExternoConflictError extends AppError {
  constructor() {
    super(
      ErrorCode.ESTAGIO_CODIGO_EXTERNO_CONFLICT,
      'Já existe um estágio registrado com este ID externo do relatório',
      HttpStatusCode.CONFLICT,
    )
    Object.setPrototypeOf(this, EstagioCodigoExternoConflictError.prototype)
  }
}

export class EstagioCreationError extends AppError {
  constructor(message = 'Erro ao criar estágio') {
    super(ErrorCode.ESTAGIO_NOT_CREATED, message, HttpStatusCode.INTERNAL_SERVER_ERROR)
    Object.setPrototypeOf(this, EstagioCreationError.prototype)
  }
}

export class EstagioDeleteError extends AppError {
  constructor(message = 'Erro ao deletar estágio') {
    super(ErrorCode.ESTAGIO_NOT_DELETED, message, HttpStatusCode.INTERNAL_SERVER_ERROR)
    Object.setPrototypeOf(this, EstagioDeleteError.prototype)
  }
}

export class EstagioNotFoundError extends AppError {
  constructor() {
    super(ErrorCode.ESTAGIO_NOT_FOUND, 'Estágio não encontrado', HttpStatusCode.NOT_FOUND)
    Object.setPrototypeOf(this, EstagioNotFoundError.prototype)
  }
}

export class EstagioUpdateError extends AppError {
  constructor(message = 'Erro ao atualizar estágio') {
    super(ErrorCode.ESTAGIO_NOT_UPDATED, message, HttpStatusCode.INTERNAL_SERVER_ERROR)
    Object.setPrototypeOf(this, EstagioUpdateError.prototype)
  }
}
