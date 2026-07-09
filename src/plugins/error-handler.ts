import type { Elysia } from 'elysia'

import type { HttpStatusCodeType } from '@/errors/http-status-codes'

import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'
import { extractValidationErrors } from '@/validation/typebox-errors'

export interface ErrorResponse {
  error: {
    code: string
    details: unknown
    message: string
    statusCode: HttpStatusCodeType
  }
  success: false
}

export function setupErrorHandler(app: Elysia, extractFn?: typeof extractValidationErrors) {
  const extract = extractFn ?? extractValidationErrors
  return app.onError(({ code, error, set }) => {
    if (code === 'PARSE') {
      set.status = HttpStatusCode.BAD_REQUEST

      const errorMessage = error instanceof Error ? error.message : 'JSON malformado ou inválido'

      let parseErrorMessage = 'JSON mal formatado'
      if (errorMessage.includes('Unexpected')) {
        parseErrorMessage += ': caractere inesperado ou sintaxe inválida'
      } else if (errorMessage.includes('Bad Request') || errorMessage.includes('Bad')) {
        parseErrorMessage += ': requisição inválida'
      } else {
        parseErrorMessage += `: ${errorMessage}`
      }

      const errorResponse: ErrorResponse = {
        error: {
          code: ErrorCode.VALIDATION_ERROR,
          details: [
            {
              field: 'body',
              message: parseErrorMessage,
            },
          ],
          message: 'Erro ao processar requisição',
          statusCode: HttpStatusCode.BAD_REQUEST,
        },
        success: false,
      }

      return errorResponse
    }

    if (code === 'VALIDATION') {
      const validationErrors = extract(error)

      set.status = HttpStatusCode.BAD_REQUEST

      const errorResponse: ErrorResponse = {
        error: {
          code: ErrorCode.VALIDATION_ERROR,
          details:
            validationErrors.length > 0
              ? validationErrors
              : [
                  {
                    field: 'root',
                    message: 'Erro de validação desconhecido',
                  },
                ],
          message: 'Dados inválidos',
          statusCode: HttpStatusCode.BAD_REQUEST,
        },
        success: false,
      }

      return errorResponse
    }

    if (error instanceof AppError) {
      set.status = error.statusCode

      const errorResponse: ErrorResponse = {
        error: {
          code: error.code,
          details: error.details,
          message: error.message,
          statusCode: error.statusCode,
        },
        success: false,
      }

      return errorResponse
    }

    if (code === 'NOT_FOUND') {
      set.status = HttpStatusCode.NOT_FOUND

      const errorResponse: ErrorResponse = {
        error: {
          code: ErrorCode.NOT_FOUND,
          details: null,
          message: 'Rota não encontrada',
          statusCode: HttpStatusCode.NOT_FOUND,
        },
        success: false,
      }

      return errorResponse
    }

    const errorMessage = error instanceof Error ? error.message : String(error)
    console.error('[INTERNAL_ERROR]', error instanceof Error ? error : errorMessage)

    set.status = HttpStatusCode.INTERNAL_SERVER_ERROR

    const errorResponse: ErrorResponse = {
      error: {
        code: ErrorCode.INTERNAL_ERROR,
        details: null,
        message: 'Erro interno do servidor',
        statusCode: HttpStatusCode.INTERNAL_SERVER_ERROR,
      },
      success: false,
    }

    return errorResponse
  })
}
