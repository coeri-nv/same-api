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

/**
 * Reset do sistema usa o mesmo lock global das importações — erro lançado
 * quando já existe outra operação pesada (importação ou reset) em andamento.
 */
export class ManutencaoOperacaoConcorrenteError extends AppError {
  constructor(
    message = 'Já existe uma operação pesada em andamento (importação ou reset do sistema). Aguarde a conclusão antes de resetar o sistema.',
  ) {
    super(ErrorCode.IMPORTACAO_CONCORRENTE, message, HttpStatusCode.SERVICE_UNAVAILABLE)
    Object.setPrototypeOf(this, ManutencaoOperacaoConcorrenteError.prototype)
  }
}

export class ManutencaoResetSistemaFailedError extends AppError {
  constructor(message = 'Erro ao resetar o sistema') {
    super(ErrorCode.MANUTENCAO_RESET_SISTEMA_FAILED, message, HttpStatusCode.INTERNAL_SERVER_ERROR)
    Object.setPrototypeOf(this, ManutencaoResetSistemaFailedError.prototype)
  }
}
