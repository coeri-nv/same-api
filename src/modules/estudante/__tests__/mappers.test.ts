import { describe, expect, it } from 'bun:test'

import type { EstudantePublicEntity } from '../mappers'

import { toEstudanteResponse, withMatriculas } from '../mappers'

function makeRaw(overrides?: Partial<EstudantePublicEntity>): EstudantePublicEntity {
  return {
    celular: '(11) 99999-8888',
    createdAt: new Date('2026-01-15T10:30:00.000Z'),
    email: 'joao@example.com',
    id: '019d8373-96d0-7482-9838-a51b00466400',
    nome: 'João Silva',
    nomeSocial: null,
    updatedAt: new Date('2026-06-20T14:00:00.000Z'),
    ...overrides,
  }
}

describe('toEstudanteResponse', () => {
  it('deve converter createdAt Date para ISO string', () => {
    const result = toEstudanteResponse(makeRaw())
    expect(result.createdAt).toBe('2026-01-15T10:30:00.000Z')
    expect(typeof result.createdAt).toBe('string')
  })

  it('deve converter updatedAt Date para ISO string', () => {
    const result = toEstudanteResponse(makeRaw())
    expect(result.updatedAt).toBe('2026-06-20T14:00:00.000Z')
    expect(typeof result.updatedAt).toBe('string')
  })

  it('deve preservar id', () => {
    const result = toEstudanteResponse(makeRaw())
    expect(result.id).toBe('019d8373-96d0-7482-9838-a51b00466400')
  })

  it('deve preservar nome', () => {
    const result = toEstudanteResponse(makeRaw({ nome: 'Maria Santos' }))
    expect(result.nome).toBe('Maria Santos')
  })

  it('deve preservar email', () => {
    const result = toEstudanteResponse(makeRaw({ email: 'maria@example.com' }))
    expect(result.email).toBe('maria@example.com')
  })

  it('deve preservar celular quando presente', () => {
    const result = toEstudanteResponse(makeRaw({ celular: '(21) 98888-7777' }))
    expect(result.celular).toBe('(21) 98888-7777')
  })

  it('deve preservar celular como null quando ausente', () => {
    const result = toEstudanteResponse(makeRaw({ celular: null }))
    expect(result.celular).toBeNull()
  })

  it('deve preservar nomeSocial quando presente', () => {
    const result = toEstudanteResponse(makeRaw({ nomeSocial: 'Joana' }))
    expect(result.nomeSocial).toBe('Joana')
  })

  it('deve preservar nomeSocial como null quando ausente', () => {
    const result = toEstudanteResponse(makeRaw({ nomeSocial: null }))
    expect(result.nomeSocial).toBeNull()
  })

  it('não deve retornar campos extras do raw', () => {
    const raw = makeRaw() as Record<string, unknown>
    const result = toEstudanteResponse(raw as EstudantePublicEntity)
    const keys = Object.keys(result).sort()
    expect(keys).toEqual(['celular', 'createdAt', 'email', 'id', 'nome', 'nomeSocial', 'updatedAt'])
  })
})

describe('withMatriculas', () => {
  it('deve combinar estudante com lista de matrículas', () => {
    const estudante = toEstudanteResponse(makeRaw())
    const matriculas = [
      {
        atividadeComplementar: 'Concluído',
        codigoMatricula: '2026.1.0001',
        createdAt: '2026-01-15T10:30:00.000Z',
        curso: {
          createdAt: '2026-01-15T10:30:00.000Z',
          id: '019d8373-96d0-7482-9838-bbb5cc62d1d0',
          matrizVinculo: 124,
          nome: 'Ciência da Computação',
          prazoIntegralizacaoSemestres: 8,
          prazoLimiteIntegralizacaoSemestres: 12,
          updatedAt: '2026-01-15T10:30:00.000Z',
        },
        cursoId: '019d8373-96d0-7482-9838-bbb5cc62d1d0',
        dataIngresso: '2026-02-01',
        dataProvavelConclusao: '2030-12-31',
        estagio: 'Em curso',
        estudanteId: '019d8373-96d0-7482-9838-a51b00466400',
        id: '019d8373-96d0-7482-9838-ccc5cc62d1d0',
        integralizacaoPorcentagemDisciplinas: 0.0,
        periodoAtual: 1,
        periodoEntrada: '2026/1',
        situacao: 'Em curso',
        tcc: 'Aprovado por Nota',
        ultimaModificacaoStatus: '2026-01-15T10:30:00.000Z',
        updatedAt: '2026-01-15T10:30:00.000Z',
      },
    ]

    const result = withMatriculas(estudante, matriculas)
    expect(result.matriculas).toHaveLength(1)
    expect(result.matriculas[0].codigoMatricula).toBe('2026.1.0001')
    expect(result.nome).toBe('João Silva')
  })

  it('deve retornar array vazio quando não há matrículas', () => {
    const estudante = toEstudanteResponse(makeRaw())
    const result = withMatriculas(estudante, [])
    expect(result.matriculas).toEqual([])
  })

  it('deve preservar todos os campos do estudante', () => {
    const estudante = toEstudanteResponse(makeRaw())
    const result = withMatriculas(estudante, [])
    expect(result.id).toBe(estudante.id)
    expect(result.nome).toBe(estudante.nome)
    expect(result.email).toBe(estudante.email)
    expect(result.createdAt).toBe(estudante.createdAt)
    expect(result.updatedAt).toBe(estudante.updatedAt)
  })
})
