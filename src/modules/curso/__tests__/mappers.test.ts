import { describe, expect, it } from 'bun:test'

import type { CursoPublicEntity } from '../mappers'

import { toCursoResponse } from '../mappers'

function makeRaw(overrides?: Partial<CursoPublicEntity>): CursoPublicEntity {
  return {
    createdAt: new Date('2026-01-15T10:30:00.000Z'),
    id: '019d8373-96d0-7482-9838-a51b00466400',
    matrizVinculo: 124,
    nome: 'Ciência da Computação',
    prazoIntegralizacaoSemestres: 8,
    prazoLimiteIntegralizacaoSemestres: 12,
    updatedAt: new Date('2026-06-20T14:00:00.000Z'),
    ...overrides,
  }
}

describe('toCursoResponse', () => {
  it('deve converter createdAt Date para ISO string', () => {
    const result = toCursoResponse(makeRaw())
    expect(result.createdAt).toBe('2026-01-15T10:30:00.000Z')
    expect(typeof result.createdAt).toBe('string')
  })

  it('deve converter updatedAt Date para ISO string', () => {
    const result = toCursoResponse(makeRaw())
    expect(result.updatedAt).toBe('2026-06-20T14:00:00.000Z')
    expect(typeof result.updatedAt).toBe('string')
  })

  it('deve preservar id', () => {
    const result = toCursoResponse(makeRaw())
    expect(result.id).toBe('019d8373-96d0-7482-9838-a51b00466400')
  })

  it('deve preservar nome', () => {
    const result = toCursoResponse(makeRaw({ nome: 'Engenharia de Software' }))
    expect(result.nome).toBe('Engenharia de Software')
  })

  it('deve preservar prazoIntegralizacaoSemestres', () => {
    const result = toCursoResponse(makeRaw({ prazoIntegralizacaoSemestres: 10 }))
    expect(result.prazoIntegralizacaoSemestres).toBe(10)
  })

  it('deve preservar prazoLimiteIntegralizacaoSemestres', () => {
    const result = toCursoResponse(makeRaw({ prazoLimiteIntegralizacaoSemestres: 14 }))
    expect(result.prazoLimiteIntegralizacaoSemestres).toBe(14)
  })

  it('deve preservar matrizVinculo', () => {
    const result = toCursoResponse(makeRaw({ matrizVinculo: 5 }))
    expect(result.matrizVinculo).toBe(5)
  })

  it('não deve retornar campos extras do raw', () => {
    const raw = makeRaw() as Record<string, unknown>
    const result = toCursoResponse(raw as CursoPublicEntity)
    const keys = Object.keys(result)
    expect(keys).toEqual([
      'createdAt',
      'id',
      'matrizVinculo',
      'nome',
      'prazoIntegralizacaoSemestres',
      'prazoLimiteIntegralizacaoSemestres',
      'updatedAt',
    ])
  })
})
