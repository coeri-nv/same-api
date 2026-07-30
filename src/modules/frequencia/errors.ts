import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'

export class FrequenciaCreationError extends AppError {
  constructor(message = 'Erro ao criar frequência') {
    super(ErrorCode.FREQUENCIA_NOT_CREATED, message, HttpStatusCode.INTERNAL_SERVER_ERROR)
    Object.setPrototypeOf(this, FrequenciaCreationError.prototype)
  }
}

export class FrequenciaDeleteError extends AppError {
  constructor(message = 'Erro ao deletar frequência') {
    super(ErrorCode.FREQUENCIA_NOT_DELETED, message, HttpStatusCode.INTERNAL_SERVER_ERROR)
    Object.setPrototypeOf(this, FrequenciaDeleteError.prototype)
  }
}

export class FrequenciaMatriculaUCConflictError extends AppError {
  constructor() {
    super(
      ErrorCode.FREQUENCIA_MATRICULA_UC_CONFLICT,
      'Esta matrícula já possui registro de frequência para esta unidade curricular',
      HttpStatusCode.CONFLICT,
    )
    Object.setPrototypeOf(this, FrequenciaMatriculaUCConflictError.prototype)
  }
}

export class FrequenciaNotFoundError extends AppError {
  constructor() {
    super(ErrorCode.FREQUENCIA_NOT_FOUND, 'Frequência não encontrada', HttpStatusCode.NOT_FOUND)
    Object.setPrototypeOf(this, FrequenciaNotFoundError.prototype)
  }
}

export class FrequenciaUpdateError extends AppError {
  constructor(message = 'Erro ao atualizar frequência') {
    super(ErrorCode.FREQUENCIA_NOT_UPDATED, message, HttpStatusCode.INTERNAL_SERVER_ERROR)
    Object.setPrototypeOf(this, FrequenciaUpdateError.prototype)
  }
}
