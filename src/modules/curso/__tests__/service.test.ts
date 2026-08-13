import { describe, expect, it } from 'bun:test'

import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'

import { CursoService } from '../service'

const validatePrazos = (
  CursoService as unknown as {
    validatePrazos: (prazoIntegralizacao: number, prazoLimite: number) => void
  }
).validatePrazos

describe('CursoService.validatePrazos', () => {
  it('deve aceitar prazoLimite maior que prazoIntegralizacao', () => {
    expect(() => validatePrazos(8, 12)).not.toThrow()
  })

  it('deve aceitar diferença grande entre prazos', () => {
    expect(() => validatePrazos(4, 40)).not.toThrow()
  })

  it('deve aceitar diferença mínima de 1 semestre', () => {
    expect(() => validatePrazos(7, 8)).not.toThrow()
  })

  it('deve lançar AppError quando prazoLimite é igual a prazoIntegralizacao', () => {
    expect(() => validatePrazos(8, 8)).toThrow(AppError)
  })

  it('deve lançar AppError quando prazoLimite é menor que prazoIntegralizacao', () => {
    expect(() => validatePrazos(12, 8)).toThrow(AppError)
  })

  it('deve lançar AppError com status 400 para prazos inválidos', () => {
    try {
      validatePrazos(10, 5)
    } catch (error) {
      expect(error).toBeInstanceOf(AppError)
      expect((error as AppError).statusCode).toBe(HttpStatusCode.BAD_REQUEST)
      expect((error as AppError).code).toBe(ErrorCode.VALIDATION_ERROR)
      expect((error as AppError).details).toEqual([
        {
          field: 'prazoLimiteIntegralizacaoSemestres',
          message: 'Prazo limite deve ser maior que o prazo de integralização',
        },
      ])
    }
  })

  it('deve lançar AppError para valores iguais a 1', () => {
    expect(() => validatePrazos(1, 1)).toThrow(AppError)
  })

  it('deve lançar AppError para valores máximos iguais', () => {
    expect(() => validatePrazos(20, 20)).toThrow(AppError)
  })
})
