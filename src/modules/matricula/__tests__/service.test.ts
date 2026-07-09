import { describe, expect, it } from 'bun:test'

import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'

import { MatriculaService } from '../service'

const validatePorcentagem = (
  MatriculaService as unknown as {
    validatePorcentagem: (value?: null | string) => void
  }
).validatePorcentagem

describe('MatriculaService.validatePorcentagem', () => {
  it('deve aceitar valor válido 50.00', () => {
    expect(() => validatePorcentagem('50.00')).not.toThrow()
  })

  it('deve aceitar valor 0.00', () => {
    expect(() => validatePorcentagem('0.00')).not.toThrow()
  })

  it('deve aceitar valor 100.00', () => {
    expect(() => validatePorcentagem('100.00')).not.toThrow()
  })

  it('deve aceitar valor inteiro sem decimais', () => {
    expect(() => validatePorcentagem('75')).not.toThrow()
  })

  it('deve aceitar undefined sem lançar erro', () => {
    expect(() => validatePorcentagem(undefined)).not.toThrow()
  })

  it('deve aceitar null sem lançar erro', () => {
    expect(() => validatePorcentagem(null)).not.toThrow()
  })

  it('deve lançar AppError para valor acima de 100', () => {
    expect(() => validatePorcentagem('150.00')).toThrow(AppError)
  })

  it('deve lançar AppError para valor abaixo de 0', () => {
    expect(() => validatePorcentagem('-10.00')).toThrow(AppError)
  })

  it('deve lançar AppError com status 400 para valor acima do limite', () => {
    try {
      validatePorcentagem('150.00')
    } catch (error) {
      expect(error).toBeInstanceOf(AppError)
      expect((error as AppError).statusCode).toBe(HttpStatusCode.BAD_REQUEST)
      expect((error as AppError).code).toBe(ErrorCode.VALIDATION_ERROR)
    }
  })

  it('deve lançar AppError com status 400 para valor abaixo do limite', () => {
    try {
      validatePorcentagem('-5.00')
    } catch (error) {
      expect(error).toBeInstanceOf(AppError)
      expect((error as AppError).statusCode).toBe(HttpStatusCode.BAD_REQUEST)
      expect((error as AppError).code).toBe(ErrorCode.VALIDATION_ERROR)
    }
  })

  it('deve lançar AppError para string não numérica', () => {
    expect(() => validatePorcentagem('abc')).toThrow(AppError)
  })

  it('deve lançar AppError para string vazia', () => {
    expect(() => validatePorcentagem('')).toThrow(AppError)
  })
})
