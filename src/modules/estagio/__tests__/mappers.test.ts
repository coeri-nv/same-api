import { describe, expect, it } from 'bun:test'

import type { EstagioPublicEntity } from '../mappers'

import { toEstagioResponse } from '../mappers'

function makeRaw(overrides?: Partial<EstagioPublicEntity>): EstagioPublicEntity {
  return {
    cargaHoraria: 180,
    codigoExterno: 8112,
    convenio: 'Estágio Interno - Edital nº 010/2023',
    createdAt: new Date('2026-01-15T10:30:00.000Z'),
    cursoCodigo: '098',
    cursoNome: 'Técnico em Informática para Internet',
    dataFechamento: '2023-11-27',
    dataInicio: '2023-03-20',
    dataPrevisaoEncerramento: '2023-06-09',
    estudanteNome: 'JOE DOE',
    id: '019d8373-96d0-7482-9838-ccc5cc62d1d0',
    orientador: 'PAULO',
    planoAtividades: true,
    situacao: 'Finalizado',
    tipo: 'Obrigatório',
    updatedAt: new Date('2026-06-20T14:00:00.000Z'),
    ...overrides,
  }
}

describe('toEstagioResponse', () => {
  it('deve converter createdAt Date para ISO string', () => {
    const result = toEstagioResponse(makeRaw())
    expect(result.createdAt).toBe('2026-01-15T10:30:00.000Z')
    expect(typeof result.createdAt).toBe('string')
  })

  it('deve converter updatedAt Date para ISO string', () => {
    const result = toEstagioResponse(makeRaw())
    expect(result.updatedAt).toBe('2026-06-20T14:00:00.000Z')
    expect(typeof result.updatedAt).toBe('string')
  })

  it('deve preservar id', () => {
    const result = toEstagioResponse(makeRaw())
    expect(result.id).toBe('019d8373-96d0-7482-9838-ccc5cc62d1d0')
  })

  it('deve preservar codigoExterno', () => {
    const result = toEstagioResponse(makeRaw({ codigoExterno: 14276 }))
    expect(result.codigoExterno).toBe(14276)
  })

  it('deve preservar cargaHoraria', () => {
    const result = toEstagioResponse(makeRaw({ cargaHoraria: 240 }))
    expect(result.cargaHoraria).toBe(240)
  })

  it('deve preservar tipo e situação', () => {
    const result = toEstagioResponse(makeRaw({ situacao: 'Iniciado', tipo: 'Não Obrigatório' }))
    expect(result.tipo).toBe('Não Obrigatório')
    expect(result.situacao).toBe('Iniciado')
  })

  it('deve preservar datas do relatório como string', () => {
    const result = toEstagioResponse(makeRaw())
    expect(result.dataInicio).toBe('2023-03-20')
    expect(result.dataPrevisaoEncerramento).toBe('2023-06-09')
    expect(result.dataFechamento).toBe('2023-11-27')
  })

  it('deve preservar planoAtividades como booleano', () => {
    const result = toEstagioResponse(makeRaw({ planoAtividades: false }))
    expect(result.planoAtividades).toBe(false)
  })

  it('deve manter campos opcionais como null quando ausentes', () => {
    const result = toEstagioResponse(
      makeRaw({
        cargaHoraria: null,
        convenio: null,
        cursoCodigo: null,
        cursoNome: null,
        dataFechamento: null,
        dataPrevisaoEncerramento: null,
        orientador: null,
        planoAtividades: null,
      }),
    )
    expect(result.convenio).toBeNull()
    expect(result.cursoCodigo).toBeNull()
    expect(result.cursoNome).toBeNull()
    expect(result.dataFechamento).toBeNull()
    expect(result.dataPrevisaoEncerramento).toBeNull()
    expect(result.orientador).toBeNull()
    expect(result.planoAtividades).toBeNull()
    expect(result.cargaHoraria).toBeNull()
  })

  it('não deve retornar campos extras do raw', () => {
    const raw = makeRaw() as Record<string, unknown>
    const result = toEstagioResponse(raw as EstagioPublicEntity)
    const keys = Object.keys(result)
    expect(keys).toEqual([
      'cargaHoraria',
      'codigoExterno',
      'convenio',
      'createdAt',
      'cursoCodigo',
      'cursoNome',
      'dataFechamento',
      'dataInicio',
      'dataPrevisaoEncerramento',
      'estudanteNome',
      'id',
      'orientador',
      'planoAtividades',
      'situacao',
      'tipo',
      'updatedAt',
    ])
  })
})
