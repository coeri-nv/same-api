import { describe, expect, it } from 'bun:test'

import { extractValidationErrors } from '../typebox-errors'

describe('extractValidationErrors com entrada nula/vazia', () => {
  it('deve retornar array vazio para null', () => {
    expect(extractValidationErrors(null)).toEqual([])
  })

  it('deve retornar array vazio para undefined', () => {
    expect(extractValidationErrors(undefined)).toEqual([])
  })

  it('deve retornar array vazio para objeto sem all ou validatorErrors', () => {
    expect(extractValidationErrors({ foo: 'bar' })).toEqual([])
  })

  it('deve retornar array vazio para all vazio', () => {
    expect(extractValidationErrors({ all: [] })).toEqual([])
  })

  it('deve retornar array vazio para validatorErrors vazio', () => {
    expect(extractValidationErrors({ validatorErrors: [] })).toEqual([])
  })
})

describe('extractValidationErrors com formato Elysia (all[])', () => {
  it('deve extrair field, message, problem e value', () => {
    const error = {
      all: [
        {
          message: 'Expected string',
          path: '/nome',
          summary: 'expected string to match',
          value: '',
        },
      ],
    }

    const result = extractValidationErrors(error)
    expect(result).toHaveLength(1)
    expect(result[0].field).toBe('nome')
    expect(result[0].message).toBe('expected string to match')
    expect(result[0].problem).toBe('Formato inválido')
    expect(result[0].value).toBe('')
  })

  it('deve usar summary como message quando disponível', () => {
    const error = {
      all: [
        {
          message: 'raw message',
          path: '/email',
          summary: "expected string to match 'email' format",
          value: 'invalido',
        },
      ],
    }

    const result = extractValidationErrors(error)
    expect(result[0].message).toBe("expected string to match 'email' format")
    expect(result[0].problem).toBe('Deve ser um email válido')
  })

  it('deve converter path com barras para pontos', () => {
    const error = {
      all: [
        {
          message: 'Expected string',
          path: '/endereco/cidade',
          summary: 'Expected string',
        },
      ],
    }

    const result = extractValidationErrors(error)
    expect(result[0].field).toBe('endereco.cidade')
  })

  it('deve usar "root" quando path é vazio', () => {
    const error = {
      all: [
        {
          message: 'Expected object',
          path: '',
          summary: 'Expected object',
        },
      ],
    }

    const result = extractValidationErrors(error)
    expect(result[0].field).toBe('root')
  })

  it('deve extrair múltiplos erros de validação', () => {
    const error = {
      all: [
        {
          message: 'Expected string',
          path: '/nome',
          summary: 'expected string length greater or equal to 1',
          value: '',
        },
        {
          message: 'Expected email',
          path: '/email',
          summary: 'expected string to match email format',
          value: 'invalido',
        },
      ],
    }

    const result = extractValidationErrors(error)
    expect(result).toHaveLength(2)
    expect(result[0].field).toBe('nome')
    expect(result[1].field).toBe('email')
  })

  it('deve usar fallback quando não há summary nem message', () => {
    const error = {
      all: [
        {
          path: '/campo',
          value: null,
        },
      ],
    }

    const result = extractValidationErrors(error)
    expect(result[0].message).toBe('Erro de validação')
    expect(result[0].problem).toBe('Erro de validação')
  })
})

describe('extractValidationErrors com formato TypeBox (validatorErrors[])', () => {
  it('deve extrair field e message traduzida', () => {
    const error = {
      validatorErrors: [
        {
          message: "expected string to match 'email' format",
          path: '/email',
        },
      ],
    }

    const result = extractValidationErrors(error)
    expect(result).toHaveLength(1)
    expect(result[0].field).toBe('email')
    expect(result[0].message).toBe('Deve ser um email válido')
  })

  it('deve usar "desconhecido" quando path é vazio', () => {
    const error = {
      validatorErrors: [
        {
          message: 'Expected string',
          path: '',
        },
      ],
    }

    const result = extractValidationErrors(error)
    expect(result[0].field).toBe('desconhecido')
  })

  it('deve usar fallback quando não há message', () => {
    const error = {
      validatorErrors: [
        {
          path: '/campo',
        },
      ],
    }

    const result = extractValidationErrors(error)
    expect(result[0].message).toBe('Erro de validação')
  })
})

describe('translateErrorMessage (via extractValidationErrors)', () => {
  function translate(msg: string): string {
    const error = {
      validatorErrors: [{ message: msg, path: '/campo' }],
    }
    return extractValidationErrors(error)[0].message
  }

  it('deve traduzir uuid format', () => {
    expect(translate("expected string to match 'uuid' format")).toBe('Deve ser um UUID válido')
  })

  it('deve traduzir email format', () => {
    expect(translate("expected string to match 'email' format")).toBe('Deve ser um email válido')
  })

  it('deve traduzir date-time format', () => {
    expect(translate("expected string to match 'date-time' format")).toBe(
      'Deve ser uma data/hora válida format',
    )
  })

  it('deve traduzir string length minimum', () => {
    expect(translate('expected string length greater or equal to 3')).toBe(
      'Mínimo de 3 caracteres obrigatório',
    )
  })

  it('deve traduzir string length maximum', () => {
    expect(translate('expected string length less or equal to 150')).toBe(
      'Máximo de 150 caracteres ultrapassado',
    )
  })

  it('deve traduzir expected string', () => {
    expect(translate('Expected string')).toBe('Deve ser um texto')
  })

  it('deve traduzir expected number', () => {
    expect(translate('Expected number')).toBe('Deve ser um número válido')
  })

  it('deve traduzir expected boolean', () => {
    expect(translate('Expected boolean')).toBe('Deve ser verdadeiro ou falso')
  })

  it('deve traduzir expected integer', () => {
    expect(translate('Expected integer')).toBe('Deve ser um número inteiro')
  })

  it('deve traduzir valor máximo de inteiro', () => {
    expect(translate('Expected integer to be less or equal to 18')).toBe(
      'Valor máximo de 18 permitido',
    )
  })

  it('deve traduzir valor mínimo de inteiro', () => {
    expect(translate('Expected integer to be greater or equal to 1')).toBe(
      'Valor mínimo de 1 obrigatório',
    )
  })

  it('deve traduzir valor máximo de número', () => {
    expect(translate('Expected number to be less or equal to 100')).toBe(
      'Valor máximo de 100 permitido',
    )
  })

  it('deve traduzir expected object', () => {
    expect(translate('Expected object')).toBe('Deve ser um objeto válido')
  })

  it('deve traduzir expected array', () => {
    expect(translate('Expected array')).toBe('Deve ser uma lista (array)')
  })

  it('deve traduzir required', () => {
    expect(translate('Required')).toBe('Este campo é obrigatório')
  })

  it('deve traduzir "but found: undefined" como campo obrigatório', () => {
    expect(translate('Expected string, but found: undefined')).toBe('Campo obrigatório')
  })

  it('deve traduzir cannot be null', () => {
    expect(translate('Expected string, cannot be null')).toBe('Deve ser um texto, cannot be null')
  })

  it('deve retornar mensagem original se não encontrar tradução', () => {
    expect(translate('Some unknown error message')).toBe('Some unknown error message')
  })

  it('deve retornar fallback para mensagem vazia', () => {
    const error = {
      validatorErrors: [{ message: '', path: '/campo' }],
    }
    const result = extractValidationErrors(error)
    expect(result[0].message).toBe('Erro de validação')
  })
})
