import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'

export class EstudanteCreationError extends AppError {
  constructor(message = 'Erro ao criar estudante') {
    super(ErrorCode.ESTUDANTE_NOT_CREATED, message, HttpStatusCode.INTERNAL_SERVER_ERROR)
    Object.setPrototypeOf(this, EstudanteCreationError.prototype)
  }
}

export class EstudanteDeleteError extends AppError {
  constructor(message = 'Erro ao deletar estudante') {
    super(ErrorCode.ESTUDANTE_NOT_DELETED, message, HttpStatusCode.INTERNAL_SERVER_ERROR)
    Object.setPrototypeOf(this, EstudanteDeleteError.prototype)
  }
}

export class EstudanteEmailConflictError extends AppError {
  constructor() {
    super(ErrorCode.EMAIL_ALREADY_EXISTS, 'Email já cadastrado', HttpStatusCode.CONFLICT)
    Object.setPrototypeOf(this, EstudanteEmailConflictError.prototype)
  }
}

export class EstudanteNotFoundError extends AppError {
  constructor() {
    super(ErrorCode.ESTUDANTE_NOT_FOUND, 'Estudante não encontrado', HttpStatusCode.NOT_FOUND)
    Object.setPrototypeOf(this, EstudanteNotFoundError.prototype)
  }
}

export class EstudanteUpdateError extends AppError {
  constructor(message = 'Erro ao atualizar estudante') {
    super(ErrorCode.ESTUDANTE_NOT_UPDATED, message, HttpStatusCode.INTERNAL_SERVER_ERROR)
    Object.setPrototypeOf(this, EstudanteUpdateError.prototype)
  }
}
