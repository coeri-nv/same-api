import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'

export class CursoCreationError extends AppError {
  constructor(message = 'Erro ao criar curso') {
    super(ErrorCode.CURSO_NOT_CREATED, message, HttpStatusCode.INTERNAL_SERVER_ERROR)
    Object.setPrototypeOf(this, CursoCreationError.prototype)
  }
}

export class CursoDeleteError extends AppError {
  constructor(message = 'Erro ao deletar curso') {
    super(ErrorCode.CURSO_NOT_DELETED, message, HttpStatusCode.INTERNAL_SERVER_ERROR)
    Object.setPrototypeOf(this, CursoDeleteError.prototype)
  }
}

export class CursoHasMatriculasError extends AppError {
  constructor() {
    super(
      ErrorCode.CURSO_HAS_MATRICULAS,
      'Curso não pode ser deletado pois possui matrículas vinculadas',
      HttpStatusCode.CONFLICT,
    )
    Object.setPrototypeOf(this, CursoHasMatriculasError.prototype)
  }
}

export class CursoNomeMatrizConflictError extends AppError {
  constructor() {
    super(
      ErrorCode.CURSO_NOME_MATRIZ_CONFLICT,
      'Curso com este nome e matriz de vínculo já cadastrado',
      HttpStatusCode.CONFLICT,
    )
    Object.setPrototypeOf(this, CursoNomeMatrizConflictError.prototype)
  }
}

export class CursoNotFoundError extends AppError {
  constructor() {
    super(ErrorCode.CURSO_NOT_FOUND, 'Curso não encontrado', HttpStatusCode.NOT_FOUND)
    Object.setPrototypeOf(this, CursoNotFoundError.prototype)
  }
}

export class CursoUpdateError extends AppError {
  constructor(message = 'Erro ao atualizar curso') {
    super(ErrorCode.CURSO_NOT_UPDATED, message, HttpStatusCode.INTERNAL_SERVER_ERROR)
    Object.setPrototypeOf(this, CursoUpdateError.prototype)
  }
}
