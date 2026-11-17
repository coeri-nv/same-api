import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'

export class SenhaAtualIncorretaError extends AppError {
  constructor() {
    super(ErrorCode.SENHA_ATUAL_INCORRETA, 'Senha atual incorreta', HttpStatusCode.BAD_REQUEST)
    Object.setPrototypeOf(this, SenhaAtualIncorretaError.prototype)
  }
}

export class UsuarioCreationError extends AppError {
  constructor(message = 'Erro ao criar usuário') {
    super(ErrorCode.USUARIO_NOT_CREATED, message, HttpStatusCode.INTERNAL_SERVER_ERROR)
    Object.setPrototypeOf(this, UsuarioCreationError.prototype)
  }
}

export class UsuarioDeleteError extends AppError {
  constructor(message = 'Erro ao deletar usuário') {
    super(ErrorCode.USUARIO_NOT_DELETED, message, HttpStatusCode.INTERNAL_SERVER_ERROR)
    Object.setPrototypeOf(this, UsuarioDeleteError.prototype)
  }
}

export class UsuarioEmailConflictError extends AppError {
  constructor() {
    super(ErrorCode.EMAIL_ALREADY_EXISTS, 'Email já cadastrado', HttpStatusCode.CONFLICT)
    Object.setPrototypeOf(this, UsuarioEmailConflictError.prototype)
  }
}

/** Exclusão bloqueada: o usuário alvo é o único do sistema. */
export class UsuarioLastUserError extends AppError {
  constructor() {
    super(
      ErrorCode.USUARIO_LAST_USER,
      'Não é possível excluir o único usuário do sistema',
      HttpStatusCode.CONFLICT,
    )
    Object.setPrototypeOf(this, UsuarioLastUserError.prototype)
  }
}

export class UsuarioNotFoundError extends AppError {
  constructor() {
    super(ErrorCode.USUARIO_NOT_FOUND, 'Usuário não encontrado', HttpStatusCode.NOT_FOUND)
    Object.setPrototypeOf(this, UsuarioNotFoundError.prototype)
  }
}

/** Admin tentando excluir a própria conta via DELETE /usuarios/:id. */
export class UsuarioSelfDeleteError extends AppError {
  constructor() {
    super(
      ErrorCode.USUARIO_SELF_DELETE,
      'Você não pode excluir a própria conta por esta rota',
      HttpStatusCode.BAD_REQUEST,
    )
    Object.setPrototypeOf(this, UsuarioSelfDeleteError.prototype)
  }
}

export class UsuarioUpdateError extends AppError {
  constructor(message = 'Erro ao atualizar usuário') {
    super(ErrorCode.USUARIO_NOT_UPDATED, message, HttpStatusCode.INTERNAL_SERVER_ERROR)
    Object.setPrototypeOf(this, UsuarioUpdateError.prototype)
  }
}
