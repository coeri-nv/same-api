import { describe, expect, it } from 'bun:test'

import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'

import { FrequenciaService } from '../service'

const validateFaltas = (
  FrequenciaService as unknown as {
    validateFaltas: (value?: null | number) => void
  }
).validateFaltas

const validateAulasPeriodo = (
  FrequenciaService as unknown as {
    validateAulasPeriodo: (value?: null | number) => void
  }
).validateAulasPeriodo

const validatePercentuais = (
  FrequenciaService as unknown as {
    validatePercentuais: (value?: null | number, field?: string) => void
  }
).validatePercentuais

const validateEmailInstitucional = (
  FrequenciaService as unknown as {
    validateEmailInstitucional: (value?: null | string) => void
  }
).validateEmailInstitucional

const validateProfessor = (
  FrequenciaService as unknown as {
    validateProfessor: (value?: null | string) => void
  }
).validateProfessor

const validateUnidadeCurricular = (
  FrequenciaService as unknown as {
    validateUnidadeCurricular: (value?: null | string) => void
  }
).validateUnidadeCurricular

describe('FrequenciaService.validateFaltas', () => {
  it('deve aceitar valor 0', () => {
    expect(() => validateFaltas(0)).not.toThrow()
  })

  it('deve aceitar valor positivo 10', () => {
    expect(() => validateFaltas(10)).not.toThrow()
  })

  it('deve aceitar undefined sem lançar erro', () => {
    expect(() => validateFaltas(undefined)).not.toThrow()
  })

  it('deve aceitar null sem lançar erro', () => {
    expect(() => validateFaltas(null)).not.toThrow()
  })

  it('deve lançar AppError para valor negativo', () => {
    expect(() => validateFaltas(-5)).toThrow(AppError)
  })

  it('deve lançar AppError para valor decimal', () => {
    expect(() => validateFaltas(2.5)).toThrow(AppError)
  })

  it('deve lançar AppError com status 400', () => {
    try {
      validateFaltas(-1)
    } catch (error) {
      expect(error).toBeInstanceOf(AppError)
      expect((error as AppError).statusCode).toBe(HttpStatusCode.BAD_REQUEST)
      expect((error as AppError).code).toBe(ErrorCode.VALIDATION_ERROR)
      expect((error as AppError).details).toEqual([
        { field: 'faltas', message: 'Faltas deve ser um número inteiro não negativo' },
      ])
    }
  })
})

describe('FrequenciaService.validateAulasPeriodo', () => {
  it('deve aceitar valor 60', () => {
    expect(() => validateAulasPeriodo(60)).not.toThrow()
  })

  it('deve aceitar undefined sem lançar erro', () => {
    expect(() => validateAulasPeriodo(undefined)).not.toThrow()
  })

  it('deve aceitar null sem lançar erro', () => {
    expect(() => validateAulasPeriodo(null)).not.toThrow()
  })

  it('deve lançar AppError para valor 0', () => {
    expect(() => validateAulasPeriodo(0)).toThrow(AppError)
  })

  it('deve lançar AppError para valor negativo', () => {
    expect(() => validateAulasPeriodo(-10)).toThrow(AppError)
  })

  it('deve lançar AppError para valor decimal', () => {
    expect(() => validateAulasPeriodo(1.5)).toThrow(AppError)
  })

  it('deve lançar AppError com status 400', () => {
    try {
      validateAulasPeriodo(0)
    } catch (error) {
      expect(error).toBeInstanceOf(AppError)
      expect((error as AppError).statusCode).toBe(HttpStatusCode.BAD_REQUEST)
      expect((error as AppError).code).toBe(ErrorCode.VALIDATION_ERROR)
      expect((error as AppError).details).toEqual([
        {
          field: 'aulasPeriodo',
          message: 'Aulas do período deve ser um número inteiro maior que zero',
        },
      ])
    }
  })
})

describe('FrequenciaService.validatePercentuais', () => {
  it('deve aceitar valor 50.0', () => {
    expect(() => validatePercentuais(50.0)).not.toThrow()
  })

  it('deve aceitar valor 0.0', () => {
    expect(() => validatePercentuais(0.0)).not.toThrow()
  })

  it('deve aceitar valor 100.0', () => {
    expect(() => validatePercentuais(100.0)).not.toThrow()
  })

  it('deve aceitar undefined sem lançar erro', () => {
    expect(() => validatePercentuais(undefined)).not.toThrow()
  })

  it('deve aceitar null sem lançar erro', () => {
    expect(() => validatePercentuais(null)).not.toThrow()
  })

  it('deve lançar AppError para valor acima de 100', () => {
    expect(() => validatePercentuais(150.0)).toThrow(AppError)
  })

  it('deve lançar AppError para valor abaixo de 0', () => {
    expect(() => validatePercentuais(-10.0)).toThrow(AppError)
  })

  it('deve lançar AppError para NaN', () => {
    expect(() => validatePercentuais(NaN)).toThrow(AppError)
  })

  it('deve lançar AppError para Infinity', () => {
    expect(() => validatePercentuais(Infinity)).toThrow(AppError)
  })

  it('deve lançar AppError com status 400', () => {
    try {
      validatePercentuais(150.0)
    } catch (error) {
      expect(error).toBeInstanceOf(AppError)
      expect((error as AppError).statusCode).toBe(HttpStatusCode.BAD_REQUEST)
      expect((error as AppError).code).toBe(ErrorCode.VALIDATION_ERROR)
    }
  })
})

describe('FrequenciaService.validateEmailInstitucional', () => {
  it('deve aceitar email válido', () => {
    expect(() => validateEmailInstitucional('joao@instituicao.edu')).not.toThrow()
  })

  it('deve aceitar undefined sem lançar erro', () => {
    expect(() => validateEmailInstitucional(undefined)).not.toThrow()
  })

  it('deve aceitar null sem lançar erro', () => {
    expect(() => validateEmailInstitucional(null)).not.toThrow()
  })

  it('deve aceitar string vazia sem lançar erro', () => {
    expect(() => validateEmailInstitucional('')).not.toThrow()
  })

  it('deve lançar AppError para email sem @', () => {
    expect(() => validateEmailInstitucional('joao')).toThrow(AppError)
  })

  it('deve lançar AppError para email sem domínio', () => {
    expect(() => validateEmailInstitucional('joao@')).toThrow(AppError)
  })
})

describe('FrequenciaService.validateProfessor', () => {
  it('deve aceitar nome de professor', () => {
    expect(() => validateProfessor('Prof. Carlos')).not.toThrow()
  })

  it('deve lançar AppError para string vazia', () => {
    expect(() => validateProfessor('')).toThrow(AppError)
  })

  it('deve lançar AppError para undefined', () => {
    expect(() => validateProfessor(undefined)).toThrow(AppError)
  })

  it('deve lançar AppError para null', () => {
    expect(() => validateProfessor(null)).toThrow(AppError)
  })

  it('deve lançar AppError com status 400', () => {
    try {
      validateProfessor('')
    } catch (error) {
      expect(error).toBeInstanceOf(AppError)
      expect((error as AppError).statusCode).toBe(HttpStatusCode.BAD_REQUEST)
      expect((error as AppError).code).toBe(ErrorCode.VALIDATION_ERROR)
      expect((error as AppError).details).toEqual([
        { field: 'professor', message: 'Professor é obrigatório' },
      ])
    }
  })
})

describe('FrequenciaService.validateUnidadeCurricular', () => {
  it('deve aceitar nome de unidade curricular', () => {
    expect(() => validateUnidadeCurricular('Cálculo I')).not.toThrow()
  })

  it('deve lançar AppError para string vazia', () => {
    expect(() => validateUnidadeCurricular('')).toThrow(AppError)
  })

  it('deve lançar AppError para undefined', () => {
    expect(() => validateUnidadeCurricular(undefined)).toThrow(AppError)
  })

  it('deve lançar AppError para null', () => {
    expect(() => validateUnidadeCurricular(null)).toThrow(AppError)
  })

  it('deve lançar AppError com status 400', () => {
    try {
      validateUnidadeCurricular('')
    } catch (error) {
      expect(error).toBeInstanceOf(AppError)
      expect((error as AppError).statusCode).toBe(HttpStatusCode.BAD_REQUEST)
      expect((error as AppError).code).toBe(ErrorCode.VALIDATION_ERROR)
      expect((error as AppError).details).toEqual([
        { field: 'unidadeCurricular', message: 'Unidade curricular é obrigatória' },
      ])
    }
  })
})
