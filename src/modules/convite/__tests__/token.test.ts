import { describe, expect, it } from 'bun:test'

import { gerarTokenConvite, hashTokenConvite } from '../token'

describe('gerarTokenConvite', () => {
  it('deve gerar tokens únicos', () => {
    const t1 = gerarTokenConvite()
    const t2 = gerarTokenConvite()
    expect(t1).not.toBe(t2)
  })

  it('deve ter entropia suficiente (32 bytes em base64url)', () => {
    expect(gerarTokenConvite().length).toBeGreaterThanOrEqual(43)
  })
})

describe('hashTokenConvite', () => {
  it('deve ser determinístico (mesmo token → mesmo hash)', () => {
    expect(hashTokenConvite('token-abc')).toBe(hashTokenConvite('token-abc'))
  })

  it('deve produzir um hash sha256 em hex (64 caracteres)', () => {
    expect(hashTokenConvite('token-abc')).toMatch(/^[0-9a-f]{64}$/)
  })

  it('não deve conter o token original', () => {
    expect(hashTokenConvite('token-abc')).not.toContain('token-abc')
  })
})
