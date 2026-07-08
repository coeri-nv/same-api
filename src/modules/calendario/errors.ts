import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'

export class CalendarioCreationError extends AppError {
  constructor(message = 'Erro ao criar calendário') {
    super(ErrorCode.CALENDARIO_NOT_CREATED, message, HttpStatusCode.INTERNAL_SERVER_ERROR)
    Object.setPrototypeOf(this, CalendarioCreationError.prototype)
  }
}

export class CalendarioDeleteError extends AppError {
  constructor(message = 'Erro ao deletar calendário') {
    super(ErrorCode.CALENDARIO_NOT_DELETED, message, HttpStatusCode.INTERNAL_SERVER_ERROR)
    Object.setPrototypeOf(this, CalendarioDeleteError.prototype)
  }
}

export class CalendarioNotFoundError extends AppError {
  constructor() {
    super(ErrorCode.CALENDARIO_NOT_FOUND, 'Calendário não encontrado', HttpStatusCode.NOT_FOUND)
    Object.setPrototypeOf(this, CalendarioNotFoundError.prototype)
  }
}

export class CalendarioSemestreConflictError extends AppError {
  constructor() {
    super(ErrorCode.SEMESTRE_ALREADY_EXISTS, 'Semestre já cadastrado', HttpStatusCode.CONFLICT)
    Object.setPrototypeOf(this, CalendarioSemestreConflictError.prototype)
  }
}

export class CalendarioUpdateError extends AppError {
  constructor(message = 'Erro ao atualizar calendário') {
    super(ErrorCode.CALENDARIO_NOT_UPDATED, message, HttpStatusCode.INTERNAL_SERVER_ERROR)
    Object.setPrototypeOf(this, CalendarioUpdateError.prototype)
  }
}
