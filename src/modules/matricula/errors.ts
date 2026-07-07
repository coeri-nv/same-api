import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'

export class MatriculaCodigoConflictError extends AppError {
  constructor() {
    super(
      ErrorCode.MATRICULA_CODIGO_CONFLICT,
      'Código de matrícula já cadastrado',
      HttpStatusCode.CONFLICT,
    )
    Object.setPrototypeOf(this, MatriculaCodigoConflictError.prototype)
  }
}

export class MatriculaCreationError extends AppError {
  constructor(message = 'Erro ao criar matrícula') {
    super(ErrorCode.MATRICULA_NOT_CREATED, message, HttpStatusCode.INTERNAL_SERVER_ERROR)
    Object.setPrototypeOf(this, MatriculaCreationError.prototype)
  }
}

export class MatriculaDeleteError extends AppError {
  constructor(message = 'Erro ao deletar matrícula') {
    super(ErrorCode.MATRICULA_NOT_DELETED, message, HttpStatusCode.INTERNAL_SERVER_ERROR)
    Object.setPrototypeOf(this, MatriculaDeleteError.prototype)
  }
}

export class MatriculaNotFoundError extends AppError {
  constructor() {
    super(ErrorCode.MATRICULA_NOT_FOUND, 'Matrícula não encontrada', HttpStatusCode.NOT_FOUND)
    Object.setPrototypeOf(this, MatriculaNotFoundError.prototype)
  }
}

export class MatriculaUpdateError extends AppError {
  constructor(message = 'Erro ao atualizar matrícula') {
    super(ErrorCode.MATRICULA_NOT_UPDATED, message, HttpStatusCode.INTERNAL_SERVER_ERROR)
    Object.setPrototypeOf(this, MatriculaUpdateError.prototype)
  }
}
