import { describe, expect, it } from 'bun:test'

import { describeDatabaseError, isDatabaseUnavailable } from '../errors'

function erroComCodigo(code: string): Error {
  return Object.assign(new Error(`connect ${code}`), { code })
}

describe('describeDatabaseError - resumo de uma linha para log', () => {
  it('deve concatenar mensagem, severidade e SQLSTATE', () => {
    const erro = Object.assign(new Error('terminating connection due to administrator command'), {
      code: '57P01',
      severity: 'FATAL',
    })

    expect(describeDatabaseError(erro)).toBe(
      'terminating connection due to administrator command (FATAL, 57P01)',
    )
  })

  it('deve usar só o code quando a severidade não existir', () => {
    expect(describeDatabaseError(erroComCodigo('ECONNREFUSED'))).toBe(
      'connect ECONNREFUSED (ECONNREFUSED)',
    )
  })

  it('deve retornar apenas a mensagem quando não houver code/severity', () => {
    expect(describeDatabaseError(new Error('boom'))).toBe('boom')
  })

  it('não deve serializar propriedades extras (ex.: o Client do pg)', () => {
    const erro = Object.assign(new Error('connection terminated'), {
      client: { _events: {}, query: () => undefined, user: 'postgres' },
    })

    expect(describeDatabaseError(erro)).toBe('connection terminated')
  })

  it('deve lidar com valores que não são Error', () => {
    expect(describeDatabaseError('falhou')).toBe('falhou')
    expect(describeDatabaseError(undefined)).toBe('undefined')
  })
})

describe('isDatabaseUnavailable - códigos do driver (pg)', () => {
  it.each(['ECONNREFUSED', 'ECONNRESET', 'ETIMEDOUT', 'ENOTFOUND', 'EHOSTUNREACH'])(
    'deve reconhecer %s',
    (code) => {
      expect(isDatabaseUnavailable(erroComCodigo(code))).toBe(true)
    },
  )
})

describe('isDatabaseUnavailable - SQLSTATE do PostgreSQL', () => {
  it.each(['08006', '08001', '08004', '57P01', '57P03'])('deve reconhecer %s', (code) => {
    expect(isDatabaseUnavailable(erroComCodigo(code))).toBe(true)
  })
})

describe('isDatabaseUnavailable - erro embrulhado pelo Drizzle', () => {
  it('deve encontrar o código na cadeia de cause', () => {
    const drizzle = new Error('Failed query: select "session".* from "session"', {
      cause: erroComCodigo('ECONNREFUSED'),
    })

    expect(isDatabaseUnavailable(drizzle)).toBe(true)
  })

  it('deve percorrer mais de um nível de cause', () => {
    const externo = new Error('Erro ao ler sessão', {
      cause: new Error('Failed query', { cause: erroComCodigo('57P01') }),
    })

    expect(isDatabaseUnavailable(externo)).toBe(true)
  })
})

describe('isDatabaseUnavailable - erros que NÃO são de indisponibilidade', () => {
  it('deve retornar false para erro de constraint (SQLSTATE 23505)', () => {
    expect(isDatabaseUnavailable(erroComCodigo('23505'))).toBe(false)
  })

  it('deve retornar false para erro de sintaxe SQL (SQLSTATE 42601)', () => {
    expect(isDatabaseUnavailable(erroComCodigo('42601'))).toBe(false)
  })

  it('deve retornar false para erro comum sem code/cause', () => {
    expect(isDatabaseUnavailable(new Error('boom'))).toBe(false)
  })

  it.each([null, undefined, 'ECONNREFUSED', 0, false])(
    'deve retornar false para valor não-objeto: %p',
    (value) => {
      expect(isDatabaseUnavailable(value)).toBe(false)
    },
  )

  it('deve parar em cadeia de cause circular', () => {
    const a = new Error('a')
    const b = new Error('b', { cause: a })
    a.cause = b

    expect(isDatabaseUnavailable(a)).toBe(false)
  })
})
