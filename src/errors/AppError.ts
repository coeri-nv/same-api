import type { ErrorCodeType } from './error-codes'
import type { HttpStatusCodeType } from './http-status-codes'

import { HttpStatusCode } from './http-status-codes'

export class AppError extends Error {
  declare readonly code: ErrorCodeType
  declare readonly details: unknown
  declare readonly message: string
  declare readonly statusCode: HttpStatusCodeType

  constructor(
    code: ErrorCodeType,
    message: string,
    statusCode: HttpStatusCodeType = HttpStatusCode.INTERNAL_SERVER_ERROR,
    details: unknown = null,
  ) {
    super(message)
    Object.setPrototypeOf(this, AppError.prototype)

    this.code = code
    this.message = message
    this.statusCode = statusCode
    this.details = details
    this.name = 'AppError'
  }
}
