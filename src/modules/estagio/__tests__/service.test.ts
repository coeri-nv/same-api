import { describe, expect, it } from 'bun:test'

import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'

import { EstagioService } from '../service'

const validateCargaHoraria = (
  EstagioService as unknown as {
    validateCargaHoraria: (value?: null | number) => void
  }
).validateCargaHoraria

const validateCodigoExterno = (
  EstagioService as unknown as {
    validateCodigoExterno: (value?: null | number) => void
  }
).validateCodigoExterno

const validatePlanoAtividades = (
  EstagioService as unknown as {
    validatePlanoAtividades: (value?: boolean | null) => void
  }
).validatePlanoAtividades

const textoObrigatorio = (
  EstagioService as unknown as {
    textoObrigatorio: (value: string, field: string, rotulo: string, limite: number) => string
  }
).textoObrigatorio

const textoOpcional = (
  EstagioService as unknown as {
    textoOpcional: (
      value: null | string | undefined,
      field: string,
      rotulo: string,
      limite: number,
    ) => null | string
  }
).textoOpcional

const dataObrigatoria = (
  EstagioService as unknown as {
    dataObrigatoria: (value: string, field: string, rotulo: string) => string
  }
).dataObrigatoria

const dataOpcional = (
  EstagioService as unknown as {
    dataOpcional: (value: null | string | undefined, field: string, rotulo: string) => null | string
  }
).dataOpcional

describe('EstagioService.validateCargaHoraria', () => {
  it('deve aceitar valor 0', () => {
    expect(() => validateCargaHoraria(0)).not.toThrow()
  })

  it('deve aceitar valor positivo 180', () => {
    expect(() => validateCargaHoraria(180)).not.toThrow()
  })

  it('deve aceitar undefined sem lançar erro', () => {
    expect(() => validateCargaHoraria(undefined)).not.toThrow()
  })

  it('deve aceitar null sem lançar erro', () => {
    expect(() => validateCargaHoraria(null)).not.toThrow()
  })

  it('deve lançar AppError para valor negativo', () => {
    expect(() => validateCargaHoraria(-5)).toThrow(AppError)
  })

  it('deve lançar AppError para valor decimal', () => {
    expect(() => validateCargaHoraria(2.5)).toThrow(AppError)
  })

  it('deve lançar AppError com status 400', () => {
    try {
      validateCargaHoraria(-1)
    } catch (error) {
      expect(error).toBeInstanceOf(AppError)
      expect((error as AppError).statusCode).toBe(HttpStatusCode.BAD_REQUEST)
      expect((error as AppError).code).toBe(ErrorCode.VALIDATION_ERROR)
      expect((error as AppError).details).toEqual([
        {
          field: 'cargaHoraria',
          message: 'Carga horária deve ser um número inteiro não negativo',
        },
      ])
    }
  })
})

describe('EstagioService.validateCodigoExterno', () => {
  it('deve aceitar valor 1', () => {
    expect(() => validateCodigoExterno(1)).not.toThrow()
  })

  it('deve aceitar valor positivo 8112', () => {
    expect(() => validateCodigoExterno(8112)).not.toThrow()
  })

  it('deve lançar AppError para valor 0', () => {
    expect(() => validateCodigoExterno(0)).toThrow(AppError)
  })

  it('deve lançar AppError para valor negativo', () => {
    expect(() => validateCodigoExterno(-10)).toThrow(AppError)
  })

  it('deve lançar AppError para valor decimal', () => {
    expect(() => validateCodigoExterno(8.5)).toThrow(AppError)
  })

  it('deve lançar AppError para undefined e null', () => {
    expect(() => validateCodigoExterno(undefined)).toThrow(AppError)
    expect(() => validateCodigoExterno(null)).toThrow(AppError)
  })

  it('deve lançar AppError com status 400', () => {
    try {
      validateCodigoExterno(0)
    } catch (error) {
      expect(error).toBeInstanceOf(AppError)
      expect((error as AppError).statusCode).toBe(HttpStatusCode.BAD_REQUEST)
      expect((error as AppError).code).toBe(ErrorCode.VALIDATION_ERROR)
      expect((error as AppError).details).toEqual([
        {
          field: 'codigoExterno',
          message: 'ID externo do relatório deve ser um número inteiro maior que zero',
        },
      ])
    }
  })
})

describe('EstagioService.validatePlanoAtividades', () => {
  it('deve aceitar true', () => {
    expect(() => validatePlanoAtividades(true)).not.toThrow()
  })

  it('deve aceitar false', () => {
    expect(() => validatePlanoAtividades(false)).not.toThrow()
  })

  it('deve aceitar undefined sem lançar erro', () => {
    expect(() => validatePlanoAtividades(undefined)).not.toThrow()
  })

  it('deve aceitar null sem lançar erro', () => {
    expect(() => validatePlanoAtividades(null)).not.toThrow()
  })
})

describe('EstagioService.textoObrigatorio', () => {
  it('deve aceitar e sanitizar texto válido', () => {
    expect(textoObrigatorio('JOE DOE', 'estudanteNome', 'Nome do estudante', 255)).toBe('JOE DOE')
  })

  it('deve lançar AppError para string vazia', () => {
    expect(() => textoObrigatorio('', 'estudanteNome', 'Nome do estudante', 255)).toThrow(AppError)
  })

  it('deve lançar AppError quando excede o limite', () => {
    try {
      textoObrigatorio('a'.repeat(51), 'tipo', 'Tipo de estágio', 50)
    } catch (error) {
      expect(error).toBeInstanceOf(AppError)
      expect((error as AppError).details).toEqual([
        { field: 'tipo', message: 'Tipo de estágio deve ter no máximo 50 caracteres' },
      ])
    }
  })
})

describe('EstagioService.textoOpcional', () => {
  it('deve aceitar texto válido', () => {
    expect(textoOpcional('PAULO', 'orientador', 'Orientador', 255)).toBe('PAULO')
  })

  it('deve retornar null para undefined e null', () => {
    expect(textoOpcional(undefined, 'orientador', 'Orientador', 255)).toBeNull()
    expect(textoOpcional(null, 'orientador', 'Orientador', 255)).toBeNull()
  })

  it('deve retornar null para string vazia', () => {
    expect(textoOpcional('', 'orientador', 'Orientador', 255)).toBeNull()
  })

  it('deve lançar AppError quando excede o limite', () => {
    try {
      textoOpcional('a'.repeat(11), 'cursoCodigo', 'Código do curso', 10)
    } catch (error) {
      expect(error).toBeInstanceOf(AppError)
      expect((error as AppError).details).toEqual([
        { field: 'cursoCodigo', message: 'Código do curso deve ter no máximo 10 caracteres' },
      ])
    }
  })
})

describe('EstagioService.dataObrigatoria', () => {
  it('deve normalizar data ISO', () => {
    expect(dataObrigatoria('2023-03-20', 'dataInicio', 'Data de início')).toBe('2023-03-20')
  })

  it('deve normalizar data brasileira', () => {
    expect(dataObrigatoria('20/03/2023', 'dataInicio', 'Data de início')).toBe('2023-03-20')
  })

  it('deve lançar AppError para data inválida', () => {
    try {
      dataObrigatoria('31/99/2026', 'dataInicio', 'Data de início')
    } catch (error) {
      expect(error).toBeInstanceOf(AppError)
      expect((error as AppError).statusCode).toBe(HttpStatusCode.BAD_REQUEST)
      expect((error as AppError).code).toBe(ErrorCode.VALIDATION_ERROR)
    }
  })

  it('deve lançar AppError para valor vazio', () => {
    expect(() => dataObrigatoria('', 'dataInicio', 'Data de início')).toThrow(AppError)
  })
})

describe('EstagioService.dataOpcional', () => {
  it('deve normalizar data válida', () => {
    expect(dataOpcional('27/11/2023', 'dataFechamento', 'Data de fechamento')).toBe('2023-11-27')
  })

  it('deve retornar null para undefined e null', () => {
    expect(dataOpcional(undefined, 'dataFechamento', 'Data de fechamento')).toBeNull()
    expect(dataOpcional(null, 'dataFechamento', 'Data de fechamento')).toBeNull()
  })

  it('deve retornar null para string vazia', () => {
    expect(dataOpcional('', 'dataFechamento', 'Data de fechamento')).toBeNull()
  })

  it('deve lançar AppError para data inválida', () => {
    try {
      dataOpcional('99/99/9999', 'dataFechamento', 'Data de fechamento')
    } catch (error) {
      expect(error).toBeInstanceOf(AppError)
      expect((error as AppError).details).toEqual([
        {
          field: 'dataFechamento',
          message: 'Data de fechamento deve ter formato válido (YYYY-MM-DD)',
        },
      ])
    }
  })
})
