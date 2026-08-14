import { describe, expect, it } from 'bun:test'

import type { FrequenciaPublicEntity } from '../mappers'

import { toFrequenciaComEstudanteResponse, toFrequenciaResponse } from '../mappers'

function makeRaw(overrides?: Partial<FrequenciaPublicEntity>): FrequenciaPublicEntity {
  return {
    aulasPeriodo: 60,
    classe: 'A',
    createdAt: new Date('2026-01-15T10:30:00.000Z'),
    cursoId: '019d8373-96d0-7482-9838-a51b00466400',
    emailInstitucional: 'joao@instituicao.edu',
    estudanteId: '019d8373-96d0-7482-9838-bbb5cc62d1d0',
    faltas: 5,
    id: '019d8373-96d0-7482-9838-ccc5cc62d1d0',
    matriculaId: '019d8373-96d0-7482-9838-ddd5cc62d1d0',
    percentualFaltasNoPeriodo: 8.33,
    percentualFaltasTotal: 10.5,
    professor: 'Prof. Carlos',
    quantidadeAulas: 72,
    situacaoUC: 'Em curso',
    unidadeCurricular: 'Cálculo I',
    updatedAt: new Date('2026-06-20T14:00:00.000Z'),
    ...overrides,
  }
}

describe('toFrequenciaResponse', () => {
  it('deve converter createdAt Date para ISO string', () => {
    const result = toFrequenciaResponse(makeRaw())
    expect(result.createdAt).toBe('2026-01-15T10:30:00.000Z')
    expect(typeof result.createdAt).toBe('string')
  })

  it('deve converter updatedAt Date para ISO string', () => {
    const result = toFrequenciaResponse(makeRaw())
    expect(result.updatedAt).toBe('2026-06-20T14:00:00.000Z')
    expect(typeof result.updatedAt).toBe('string')
  })

  it('deve preservar id', () => {
    const result = toFrequenciaResponse(makeRaw())
    expect(result.id).toBe('019d8373-96d0-7482-9838-ccc5cc62d1d0')
  })

  it('deve preservar faltas', () => {
    const result = toFrequenciaResponse(makeRaw({ faltas: 10 }))
    expect(result.faltas).toBe(10)
  })

  it('deve preservar aulasPeriodo', () => {
    const result = toFrequenciaResponse(makeRaw({ aulasPeriodo: 80 }))
    expect(result.aulasPeriodo).toBe(80)
  })

  it('deve preservar professor', () => {
    const result = toFrequenciaResponse(makeRaw({ professor: 'Prof. Ana' }))
    expect(result.professor).toBe('Prof. Ana')
  })

  it('deve preservar unidadeCurricular', () => {
    const result = toFrequenciaResponse(makeRaw({ unidadeCurricular: 'Álgebra Linear' }))
    expect(result.unidadeCurricular).toBe('Álgebra Linear')
  })

  it('deve preservar situacaoUC', () => {
    const result = toFrequenciaResponse(makeRaw({ situacaoUC: 'Aprovado por Nota' }))
    expect(result.situacaoUC).toBe('Aprovado por Nota')
  })

  it('deve preservar percentuais como número', () => {
    const result = toFrequenciaResponse(makeRaw({ percentualFaltasNoPeriodo: 12.5 }))
    expect(result.percentualFaltasNoPeriodo).toBe(12.5)
  })

  it('deve manter classe como null quando ausente', () => {
    const result = toFrequenciaResponse(makeRaw({ classe: null }))
    expect(result.classe).toBeNull()
  })

  it('deve manter emailInstitucional como null quando ausente', () => {
    const result = toFrequenciaResponse(makeRaw({ emailInstitucional: null }))
    expect(result.emailInstitucional).toBeNull()
  })

  it('não deve retornar campos extras do raw', () => {
    const raw = makeRaw() as Record<string, unknown>
    const result = toFrequenciaResponse(raw as FrequenciaPublicEntity)
    const keys = Object.keys(result)
    expect(keys).toEqual([
      'aulasPeriodo',
      'classe',
      'createdAt',
      'cursoId',
      'emailInstitucional',
      'estudanteId',
      'faltas',
      'id',
      'matriculaId',
      'percentualFaltasNoPeriodo',
      'percentualFaltasTotal',
      'professor',
      'quantidadeAulas',
      'situacaoUC',
      'unidadeCurricular',
      'updatedAt',
    ])
  })
})

function makeRawEstudante(overrides?: Record<string, unknown>) {
  return {
    id: '019d8373-96d0-7482-9838-a51b00466400',
    nome: 'João Silva',
    ...overrides,
  }
}

describe('toFrequenciaComEstudanteResponse', () => {
  it('deve incluir dados enxutos do estudante e o código da matrícula na resposta', () => {
    const rawEstudante = makeRawEstudante()

    const result = toFrequenciaComEstudanteResponse({
      ...makeRaw(),
      estudante: rawEstudante,
      matricula: { codigoMatricula: '2024.1.0001' },
    })

    expect(result.estudante.nome).toBe('João Silva')
    expect(result.estudante.id).toBe('019d8373-96d0-7482-9838-a51b00466400')
    expect(result.estudante.codigoMatricula).toBe('2024.1.0001')
    expect(result.estudante).not.toHaveProperty('email')
    expect(result.estudante).not.toHaveProperty('celular')
  })

  it('deve preservar dados da frequência ao incluir estudante', () => {
    const rawEstudante = makeRawEstudante()

    const result = toFrequenciaComEstudanteResponse({
      ...makeRaw(),
      estudante: rawEstudante,
      matricula: { codigoMatricula: '2024.1.0001' },
    })

    expect(result.unidadeCurricular).toBe('Cálculo I')
    expect(result.aulasPeriodo).toBe(60)
    expect(result.faltas).toBe(5)
    expect(result.professor).toBe('Prof. Carlos')
  })
})
