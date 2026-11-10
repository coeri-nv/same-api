import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-7][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const EMAIL_MAX_LENGTH = 150
const SENHA_MIN_LENGTH = 8
const SENHA_MAX_LENGTH = 128

function throwValidationError(field: string, message: string): never {
  throw new AppError(ErrorCode.VALIDATION_ERROR, 'Dados inválidos', HttpStatusCode.BAD_REQUEST, [
    { field, message },
  ])
}

export const CommonValidators = {
  email: (value: unknown): string => {
    if (typeof value !== 'string' || value.trim().length === 0) {
      throwValidationError('email', 'Email não pode ser vazio')
    }

    const email = value.trim()

    if (email.length > EMAIL_MAX_LENGTH) {
      throwValidationError('email', `Email deve ter no máximo ${EMAIL_MAX_LENGTH} caracteres`)
    }

    if (!EMAIL_REGEX.test(email)) {
      throwValidationError('email', 'Email inválido')
    }

    return email
  },

  id: (value: unknown): string => {
    if (typeof value !== 'string' || value.trim().length === 0) {
      throwValidationError('id', 'ID não pode ser vazio')
    }

    const id = value.trim()

    if (!UUID_REGEX.test(id)) {
      throwValidationError('id', 'ID deve ser um UUID válido')
    }

    return id
  },

  // Mesmos limites dos schemas das rotas (convite, perfil e usuário): uma
  // senha fora dessa faixa é aceita aqui mas rejeitada na troca de senha.
  senha: (value: unknown): string => {
    if (typeof value !== 'string' || value.length === 0) {
      throwValidationError('senha', 'Senha não pode ser vazia')
    }

    if (value.length < SENHA_MIN_LENGTH) {
      throwValidationError('senha', `Senha deve ter pelo menos ${SENHA_MIN_LENGTH} caracteres`)
    }

    if (value.length > SENHA_MAX_LENGTH) {
      throwValidationError('senha', `Senha deve ter no máximo ${SENHA_MAX_LENGTH} caracteres`)
    }

    return value
  },
}
