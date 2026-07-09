import { describe, expect, it } from 'bun:test'

import type { CalendarioPublicEntity } from '../mappers'

import { toCalendarioResponse } from '../mappers'

function makeRaw(overrides?: Partial<CalendarioPublicEntity>): CalendarioPublicEntity {
  return {
    createdAt: new Date('2026-01-15T10:30:00.000Z'),
    dataFim: '2026-12-31',
    dataInicio: '2026-02-01',
    id: '019d8373-96d0-7482-9838-a51b00466400',
    semestre: '2026/1',
    updatedAt: new Date('2026-06-20T14:00:00.000Z'),
    ...overrides,
  }
}

describe('toCalendarioResponse', () => {
  it('deve converter createdAt Date para ISO string', () => {
    const result = toCalendarioResponse(makeRaw())
    expect(result.createdAt).toBe('2026-01-15T10:30:00.000Z')
    expect(typeof result.createdAt).toBe('string')
  })

  it('deve converter updatedAt Date para ISO string', () => {
    const result = toCalendarioResponse(makeRaw())
    expect(result.updatedAt).toBe('2026-06-20T14:00:00.000Z')
    expect(typeof result.updatedAt).toBe('string')
  })

  it('deve preservar id como string', () => {
    const result = toCalendarioResponse(makeRaw())
    expect(result.id).toBe('019d8373-96d0-7482-9838-a51b00466400')
  })

  it('deve preservar semestre', () => {
    const result = toCalendarioResponse(makeRaw({ semestre: '2027/2' }))
    expect(result.semestre).toBe('2027/2')
  })

  it('deve preservar dataInicio', () => {
    const result = toCalendarioResponse(makeRaw({ dataInicio: '2027-02-01' }))
    expect(result.dataInicio).toBe('2027-02-01')
  })

  it('deve preservar dataFim', () => {
    const result = toCalendarioResponse(makeRaw({ dataFim: '2027-12-31' }))
    expect(result.dataFim).toBe('2027-12-31')
  })

  it('não deve retornar campos extras do raw', () => {
    const raw = makeRaw() as Record<string, unknown>
    const result = toCalendarioResponse(raw as CalendarioPublicEntity)
    const keys = Object.keys(result)
    expect(keys).toEqual(['createdAt', 'dataFim', 'dataInicio', 'id', 'semestre', 'updatedAt'])
  })
})
