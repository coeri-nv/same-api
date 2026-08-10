import { describe, expect, it } from 'bun:test'

import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'

import { CalendarioService } from '../service'

const validateDateRange = (
  CalendarioService as unknown as {
    validateDateRange: (dataInicio: string, dataFim: string) => void
  }
).validateDateRange

describe('CalendarioService.validateDateRange', () => {
  it('deve aceitar dataFim posterior a dataInicio', () => {
    expect(() => validateDateRange('2026-02-01', '2026-12-31')).not.toThrow()
  })

  it('deve aceitar datas em anos diferentes', () => {
    expect(() => validateDateRange('2026-02-01', '2027-01-15')).not.toThrow()
  })

  it('deve lançar AppError quando dataFim é igual a dataInicio', () => {
    expect(() => validateDateRange('2026-02-01', '2026-02-01')).toThrow(AppError)
  })

  it('deve lançar AppError quando dataFim é anterior a dataInicio', () => {
    expect(() => validateDateRange('2026-12-31', '2026-01-01')).toThrow(AppError)
  })

  it('deve lançar AppError com status 400 para dataFim anterior', () => {
    try {
      validateDateRange('2026-12-31', '2026-01-01')
    } catch (error) {
      expect(error).toBeInstanceOf(AppError)
      expect((error as AppError).statusCode).toBe(HttpStatusCode.BAD_REQUEST)
      expect((error as AppError).code).toBe(ErrorCode.VALIDATION_ERROR)
      expect((error as AppError).details).toEqual([
        { field: 'dataFim', message: 'Data de fim deve ser posterior à data de início' },
      ])
    }
  })

  it('deve lançar AppError para dataInicio inválida', () => {
    expect(() => validateDateRange('invalida', '2026-12-31')).toThrow(AppError)
  })

  it('deve lançar AppError com field dataInicio para data inválida', () => {
    try {
      validateDateRange('invalida', '2026-12-31')
    } catch (error) {
      expect((error as AppError).details).toEqual([
        { field: 'dataInicio', message: 'Data de início inválida' },
      ])
    }
  })

  it('deve lançar AppError para dataFim inválida', () => {
    expect(() => validateDateRange('2026-02-01', 'invalida')).toThrow(AppError)
  })

  it('deve lançar AppError com field dataFim para data inválida', () => {
    try {
      validateDateRange('2026-02-01', 'invalida')
    } catch (error) {
      expect((error as AppError).details).toEqual([
        { field: 'dataFim', message: 'Data de fim inválida' },
      ])
    }
  })

  it('deve lançar AppError para dataInicio vazia', () => {
    expect(() => validateDateRange('', '2026-12-31')).toThrow(AppError)
  })

  it('deve lançar AppError para dataFim vazia', () => {
    expect(() => validateDateRange('2026-02-01', '')).toThrow(AppError)
  })

  it('deve aceitar semestre com exatamente 30 dias de duração', () => {
    expect(() => validateDateRange('2026-03-01', '2026-03-31')).not.toThrow()
  })

  it('deve rejeitar semestre com menos de 30 dias de duração', () => {
    expect(() => validateDateRange('2026-03-01', '2026-03-30')).toThrow(AppError)
  })

  it('deve rejeitar semestre de 1 dia de duração', () => {
    expect(() => validateDateRange('2026-03-01', '2026-03-02')).toThrow(AppError)
  })

  it('deve lançar AppError com status 400 e details para duração mínima', () => {
    try {
      validateDateRange('2026-03-01', '2026-03-30')
    } catch (error) {
      expect(error).toBeInstanceOf(AppError)
      expect((error as AppError).statusCode).toBe(HttpStatusCode.BAD_REQUEST)
      expect((error as AppError).code).toBe(ErrorCode.VALIDATION_ERROR)
      expect((error as AppError).details).toEqual([
        { field: 'dataFim', message: 'Duração mínima do semestre é de 30 dias' },
      ])
    }
  })
})
