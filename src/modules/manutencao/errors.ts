import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'

export class ManutencaoCalendariosFailedError extends AppError {
  constructor(message = 'Erro ao apagar calendários') {
    super(ErrorCode.MANUTENCAO_CALENDARIOS_FAILED, message, HttpStatusCode.INTERNAL_SERVER_ERROR)
    Object.setPrototypeOf(this, ManutencaoCalendariosFailedError.prototype)
  }
}

export class ManutencaoCursosFailedError extends AppError {
  constructor(message = 'Erro ao apagar cursos') {
    super(ErrorCode.MANUTENCAO_CURSOS_FAILED, message, HttpStatusCode.INTERNAL_SERVER_ERROR)
    Object.setPrototypeOf(this, ManutencaoCursosFailedError.prototype)
  }
}

export class ManutencaoEstudantesFailedError extends AppError {
  constructor(message = 'Erro ao resetar estudantes') {
    super(ErrorCode.MANUTENCAO_ESTUDANTES_FAILED, message, HttpStatusCode.INTERNAL_SERVER_ERROR)
    Object.setPrototypeOf(this, ManutencaoEstudantesFailedError.prototype)
  }
}
