import { describe, expect, it } from 'bun:test'

import type { UsuarioPublicEntity } from '../mappers'

import { toUsuarioResponse } from '../mappers'

function makeRaw(overrides?: Partial<UsuarioPublicEntity>): UsuarioPublicEntity {
  return {
    createdAt: new Date('2026-01-15T10:30:00.000Z'),
    email: 'joao@example.com',
    emailVerified: true,
    id: '019d8373-96d0-7482-9838-a51b00466400',
    image: null,
    name: 'João Silva',
    role: 'admin',
    updatedAt: new Date('2026-06-20T14:00:00.000Z'),
    ...overrides,
  }
}

describe('toUsuarioResponse', () => {
  it('deve converter createdAt Date para ISO string', () => {
    const result = toUsuarioResponse(makeRaw())
    expect(result.createdAt).toBe('2026-01-15T10:30:00.000Z')
    expect(typeof result.createdAt).toBe('string')
  })

  it('deve converter updatedAt Date para ISO string', () => {
    const result = toUsuarioResponse(makeRaw())
    expect(result.updatedAt).toBe('2026-06-20T14:00:00.000Z')
    expect(typeof result.updatedAt).toBe('string')
  })

  it('deve preservar id', () => {
    const result = toUsuarioResponse(makeRaw())
    expect(result.id).toBe('019d8373-96d0-7482-9838-a51b00466400')
  })

  it('deve preservar name', () => {
    const result = toUsuarioResponse(makeRaw({ name: 'Maria Santos' }))
    expect(result.name).toBe('Maria Santos')
  })

  it('deve preservar email', () => {
    const result = toUsuarioResponse(makeRaw({ email: 'maria@example.com' }))
    expect(result.email).toBe('maria@example.com')
  })

  it('deve preservar emailVerified', () => {
    expect(toUsuarioResponse(makeRaw({ emailVerified: true })).emailVerified).toBe(true)
    expect(toUsuarioResponse(makeRaw({ emailVerified: false })).emailVerified).toBe(false)
  })

  it('deve preservar image quando presente', () => {
    const result = toUsuarioResponse(makeRaw({ image: 'https://exemplo.com/avatar.png' }))
    expect(result.image).toBe('https://exemplo.com/avatar.png')
  })

  it('deve preservar image como null quando ausente', () => {
    const result = toUsuarioResponse(makeRaw({ image: null }))
    expect(result.image).toBeNull()
  })

  it('deve preservar role', () => {
    const result = toUsuarioResponse(makeRaw({ role: 'coordenador' }))
    expect(result.role).toBe('coordenador')
  })

  it('não deve retornar campos extras do raw', () => {
    const raw = makeRaw() as Record<string, unknown>
    const result = toUsuarioResponse(raw as UsuarioPublicEntity)
    const keys = Object.keys(result).sort()
    expect(keys).toEqual([
      'createdAt',
      'email',
      'emailVerified',
      'id',
      'image',
      'name',
      'role',
      'updatedAt',
    ])
  })
})
