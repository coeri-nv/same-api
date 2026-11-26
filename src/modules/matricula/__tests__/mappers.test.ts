import { describe, expect, it } from 'bun:test'

import type { MatriculaPublicEntity } from '../mappers'

import { toMatriculaComCursoResponse, toMatriculaResponse } from '../mappers'

function makeRawMatricula(overrides?: Partial<MatriculaPublicEntity>): MatriculaPublicEntity {
  return {
    atividadeComplementar: 'Concluído',
    codigoMatricula: '2026.1.0001',
    createdAt: new Date('2026-01-15T10:30:00.000Z'),
    cursoId: '019d8373-96d0-7482-9838-bbb5cc62d1d0',
    dataIngresso: '2026-02-01',
    dataProvavelConclusao: '2030-12-31',
    estagio: 'Em curso',
    estudanteId: '019d8373-96d0-7482-9838-a51b00466400',
    id: '019d8373-96d0-7482-9838-ccc5cc62d1d0',
    integralizacaoPorcentagemDisciplinas: 45.5,
    periodoAtual: 3,
    periodoEntrada: '2026/1',
    situacao: 'Em curso',
    tcc: 'Aprovado por Nota',
    ultimaModificacaoStatus: new Date('2026-06-20T14:00:00.000Z'),
    updatedAt: new Date('2026-06-20T14:00:00.000Z'),
    ...overrides,
  }
}

describe('toMatriculaResponse', () => {
  it('deve converter createdAt Date para ISO string', () => {
    const result = toMatriculaResponse(makeRawMatricula())
    expect(result.createdAt).toBe('2026-01-15T10:30:00.000Z')
    expect(typeof result.createdAt).toBe('string')
  })

  it('deve converter updatedAt Date para ISO string', () => {
    const result = toMatriculaResponse(makeRawMatricula())
    expect(result.updatedAt).toBe('2026-06-20T14:00:00.000Z')
    expect(typeof result.updatedAt).toBe('string')
  })

  it('deve converter ultimaModificacaoStatus Date para ISO string', () => {
    const result = toMatriculaResponse(makeRawMatricula())
    expect(result.ultimaModificacaoStatus).toBe('2026-06-20T14:00:00.000Z')
    expect(typeof result.ultimaModificacaoStatus).toBe('string')
  })

  it('deve retornar null para ultimaModificacaoStatus quando for null', () => {
    const result = toMatriculaResponse(
      makeRawMatricula({ ultimaModificacaoStatus: null as unknown as Date | null }),
    )
    expect(result.ultimaModificacaoStatus).toBeNull()
  })

  it('deve preservar os textos de acompanhamento', () => {
    const result = toMatriculaResponse(
      makeRawMatricula({
        atividadeComplementar: 'Concluído',
        estagio: 'Em curso',
        tcc: 'Dispensado',
      }),
    )
    expect(result.atividadeComplementar).toBe('Concluído')
    expect(result.estagio).toBe('Em curso')
    expect(result.tcc).toBe('Dispensado')
  })

  it('deve preservar null nos textos de acompanhamento', () => {
    const result = toMatriculaResponse(
      makeRawMatricula({ atividadeComplementar: null, estagio: null, tcc: null }),
    )
    expect(result.atividadeComplementar).toBeNull()
    expect(result.estagio).toBeNull()
    expect(result.tcc).toBeNull()
  })

  it('deve preservar codigoMatricula', () => {
    const result = toMatriculaResponse(makeRawMatricula({ codigoMatricula: '2025.2.0042' }))
    expect(result.codigoMatricula).toBe('2025.2.0042')
  })

  it('deve preservar dataIngresso', () => {
    const result = toMatriculaResponse(makeRawMatricula({ dataIngresso: '2025-08-01' }))
    expect(result.dataIngresso).toBe('2025-08-01')
  })

  it('deve preservar dataProvavelConclusao', () => {
    const result = toMatriculaResponse(makeRawMatricula({ dataProvavelConclusao: '2030-12-31' }))
    expect(result.dataProvavelConclusao).toBe('2030-12-31')
  })

  it('deve preservar integralizacaoPorcentagemDisciplinas', () => {
    const result = toMatriculaResponse(
      makeRawMatricula({ integralizacaoPorcentagemDisciplinas: 78.25 }),
    )
    expect(result.integralizacaoPorcentagemDisciplinas).toBe(78.25)
  })

  it('deve tratar integralizacaoPorcentagemDisciplinas nula como 0', () => {
    const result = toMatriculaResponse(
      makeRawMatricula({ integralizacaoPorcentagemDisciplinas: null as unknown as number }),
    )
    expect(result.integralizacaoPorcentagemDisciplinas).toBe(0)
  })

  it('deve preservar periodoAtual como number', () => {
    const result = toMatriculaResponse(makeRawMatricula({ periodoAtual: 5 }))
    expect(result.periodoAtual).toBe(5)
    expect(typeof result.periodoAtual).toBe('number')
  })

  it('deve preservar periodoEntrada', () => {
    const result = toMatriculaResponse(makeRawMatricula({ periodoEntrada: '2025/1' }))
    expect(result.periodoEntrada).toBe('2025/1')
  })

  it('deve preservar situacao', () => {
    const result = toMatriculaResponse(makeRawMatricula({ situacao: 'Trancado' }))
    expect(result.situacao).toBe('Trancado')
  })

  it('não deve retornar campos extras do raw', () => {
    const raw = makeRawMatricula() as Record<string, unknown>
    const result = toMatriculaResponse(raw as MatriculaPublicEntity)
    const keys = Object.keys(result).sort()
    expect(keys).toEqual([
      'atividadeComplementar',
      'codigoMatricula',
      'createdAt',
      'cursoId',
      'dataIngresso',
      'dataProvavelConclusao',
      'estagio',
      'estudanteId',
      'id',
      'integralizacaoPorcentagemDisciplinas',
      'periodoAtual',
      'periodoEntrada',
      'situacao',
      'tcc',
      'ultimaModificacaoStatus',
      'updatedAt',
    ])
  })
})

describe('toMatriculaComCursoResponse', () => {
  it('deve incluir dados do curso na resposta', () => {
    const rawCurso = {
      createdAt: new Date('2026-01-15T10:30:00.000Z'),
      id: '019d8373-96d0-7482-9838-bbb5cc62d1d0',
      matrizVinculo: 124,
      nome: 'Ciência da Computação',
      prazoIntegralizacaoSemestres: 8,
      prazoLimiteIntegralizacaoSemestres: 12,
      updatedAt: new Date('2026-01-15T10:30:00.000Z'),
    }

    const result = toMatriculaComCursoResponse({
      ...makeRawMatricula(),
      curso: rawCurso,
    })

    expect(result.curso.nome).toBe('Ciência da Computação')
    expect(result.curso.id).toBe('019d8373-96d0-7482-9838-bbb5cc62d1d0')
    expect(result.curso.prazoIntegralizacaoSemestres).toBe(8)
    expect(result.curso.prazoLimiteIntegralizacaoSemestres).toBe(12)
    expect(result.curso.createdAt).toBe('2026-01-15T10:30:00.000Z')
    expect(result.curso.updatedAt).toBe('2026-01-15T10:30:00.000Z')
  })

  it('deve preservar dados da matrícula ao incluir curso', () => {
    const rawCurso = {
      createdAt: new Date('2026-01-15T10:30:00.000Z'),
      id: '019d8373-96d0-7482-9838-bbb5cc62d1d0',
      matrizVinculo: 124,
      nome: 'Ciência da Computação',
      prazoIntegralizacaoSemestres: 8,
      prazoLimiteIntegralizacaoSemestres: 12,
      updatedAt: new Date('2026-01-15T10:30:00.000Z'),
    }

    const result = toMatriculaComCursoResponse({
      ...makeRawMatricula(),
      curso: rawCurso,
    })

    expect(result.codigoMatricula).toBe('2026.1.0001')
    expect(result.periodoAtual).toBe(3)
    expect(result.situacao).toBe('Em curso')
  })
})
