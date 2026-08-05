import { describe, expect, it } from 'bun:test'

import { extrairMensagemErro, LIMITES_COLUNAS, truncarTexto } from '@/utils/error-messages'

class DrizzleQueryError extends Error {
  constructor(
    message: string,
    readonly query: string,
    readonly params: unknown,
    readonly cause: Error,
  ) {
    super(message)
  }
}

describe('truncarTexto', () => {
  it('mantém valores dentro do limite', () => {
    expect(truncarTexto('mensagem curta', 100)).toBe('mensagem curta')
  })

  it('trunca valores acima do limite', () => {
    expect(truncarTexto('abcde', 3)).toBe('abc')
  })

  it('preserva null', () => {
    expect(truncarTexto(null, 100)).toBeNull()
  })
})

describe('extrairMensagemErro', () => {
  it('extrai a mensagem do cause quando presente (DrizzleQueryError)', () => {
    const drizzleError = new DrizzleQueryError(
      'Failed query: insert into "frequencia" ...',
      'insert into "frequencia" ...',
      [1, 2],
      new Error('value too long for type character varying(50)'),
    )

    expect(extrairMensagemErro(drizzleError)).toBe('value too long for type character varying(50)')
  })

  it('retorna a própria mensagem quando não há cause', () => {
    expect(extrairMensagemErro(new Error('Curso não encontrado: "X"'))).toBe(
      'Curso não encontrado: "X"',
    )
  })

  it('retorna a representação para valores não-Error', () => {
    expect(extrairMensagemErro('falha genérica')).toBe('falha genérica')
    expect(extrairMensagemErro(42)).toBe('42')
  })
})

describe('LIMITES_COLUNAS', () => {
  it('mantém folga abaixo dos varchar do banco', () => {
    expect(LIMITES_COLUNAS.error).toBeLessThanOrEqual(1000)
    expect(LIMITES_COLUNAS.value).toBeLessThanOrEqual(500)
    expect(LIMITES_COLUNAS.studentName).toBeLessThanOrEqual(255)
    expect(LIMITES_COLUNAS.registration).toBeLessThanOrEqual(30)
    expect(LIMITES_COLUNAS.reportError).toBeLessThanOrEqual(1000)
  })
})
