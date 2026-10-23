/* eslint-disable require-await -- mocks precisam ser async para compatibilidade com interfaces Promise */

import { describe, expect, it } from 'bun:test'

import type { CursoResponseDTO } from '@/modules/curso/dtos'
import type { EstudanteResponseDTO } from '@/modules/estudante/dtos'

import type { CreateMatriculaDTO, MatriculaResponseDTO } from '../dtos'

import { MatriculaService } from '../service'

const CURSO_RESPONSE: CursoResponseDTO = {
  createdAt: '2026-01-01T00:00:00.000Z',
  id: '11111111-1111-4111-a111-111111111111',
  matrizVinculo: 124,
  nome: 'Engenharia',
  prazoIntegralizacaoSemestres: 8,
  prazoLimiteIntegralizacaoSemestres: 12,
  updatedAt: '2026-01-01T00:00:00.000Z',
}

const ESTUDANTE_RESPONSE: EstudanteResponseDTO = {
  celular: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  email: 'ana@test.com',
  id: '22222222-2222-4222-a222-222222222222',
  nome: 'Ana Costa',
  nomeSocial: null,
  updatedAt: '2026-01-01T00:00:00.000Z',
}

const R: MatriculaResponseDTO = {
  atividadeComplementar: 'Concluído',
  codigoMatricula: '2025.1.0001',
  createdAt: '2026-01-01T00:00:00.000Z',
  cursoId: CURSO_RESPONSE.id,
  dataIngresso: '2025-02-01',
  dataProvavelConclusao: '2030-12-31',
  estagio: 'Em curso',
  estudanteId: ESTUDANTE_RESPONSE.id,
  id: '33333333-3333-4333-a333-333333333333',
  integralizacaoPorcentagemDisciplinas: 15.0,
  periodoAtual: 2,
  periodoEntrada: '2025/1',
  situacao: 'Em curso',
  tcc: 'Aprovado por Nota',
  ultimaModificacaoStatus: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

const CREATE_DATA: CreateMatriculaDTO = {
  codigoMatricula: '2025.1.0001',
  cursoId: CURSO_RESPONSE.id,
  dataIngresso: '2025-02-01',
  dataProvavelConclusao: '2030-12-31',
  estudanteId: ESTUDANTE_RESPONSE.id,
  periodoAtual: 2,
  periodoEntrada: '2025/1',
}

function mockMatriculaRepo(overrides: Record<string, unknown> = {}) {
  return {
    create: async () => R,
    delete: async () => true,
    findAll: async () => [R],
    findByCodigo: async () => null,
    findById: async () => R,
    update: async () => R,
    ...overrides,
  }
}

describe('MatriculaService - DI com mock', () => {
  describe('createMatricula', () => {
    it('deve criar', async () => {
      const result = await MatriculaService.createMatricula(CREATE_DATA, {
        cursoRepo: { findById: async () => CURSO_RESPONSE },
        estudanteRepo: { findById: async () => ESTUDANTE_RESPONSE },
        matriculaRepo: mockMatriculaRepo(),
      })
      expect(result).toEqual(R)
    })

    it('deve rejeitar código duplicado', async () => {
      await expect(
        MatriculaService.createMatricula(CREATE_DATA, {
          cursoRepo: { findById: async () => CURSO_RESPONSE },
          estudanteRepo: { findById: async () => ESTUDANTE_RESPONSE },
          matriculaRepo: mockMatriculaRepo({ findByCodigo: async () => R }),
        }),
      ).rejects.toThrow('Código de matrícula já cadastrado')
    })

    it('deve rejeitar curso inexistente', async () => {
      await expect(
        MatriculaService.createMatricula(CREATE_DATA, {
          cursoRepo: { findById: async () => null },
          estudanteRepo: { findById: async () => ESTUDANTE_RESPONSE },
          matriculaRepo: mockMatriculaRepo(),
        }),
      ).rejects.toThrow('Curso não encontrado')
    })

    it('deve rejeitar estudante inexistente', async () => {
      await expect(
        MatriculaService.createMatricula(CREATE_DATA, {
          cursoRepo: { findById: async () => CURSO_RESPONSE },
          estudanteRepo: { findById: async () => null },
          matriculaRepo: mockMatriculaRepo(),
        }),
      ).rejects.toThrow('Estudante não encontrado')
    })

    it('deve lançar erro se create retorna null', async () => {
      await expect(
        MatriculaService.createMatricula(CREATE_DATA, {
          cursoRepo: { findById: async () => CURSO_RESPONSE },
          estudanteRepo: { findById: async () => ESTUDANTE_RESPONSE },
          matriculaRepo: mockMatriculaRepo({ create: async () => null }),
        }),
      ).rejects.toThrow('Falha ao criar matrícula')
    })
  })

  describe('getMatriculaById', () => {
    it('deve retornar matrícula', async () => {
      const result = await MatriculaService.getMatriculaById(R.id, mockMatriculaRepo())
      expect(result).toEqual(R)
    })

    it('deve lançar não encontrado', async () => {
      await expect(
        MatriculaService.getMatriculaById('x', mockMatriculaRepo({ findById: async () => null })),
      ).rejects.toThrow('Matrícula não encontrada')
    })
  })

  describe('getAllMatriculas', () => {
    it('deve retornar lista', async () => {
      expect(await MatriculaService.getAllMatriculas(mockMatriculaRepo())).toHaveLength(1)
    })
  })

  describe('updateMatricula', () => {
    const REPOS = {
      cursoRepo: { findById: async () => CURSO_RESPONSE },
      estudanteRepo: { findById: async () => ESTUDANTE_RESPONSE },
      matriculaRepo: mockMatriculaRepo(),
    }

    it('deve atualizar', async () => {
      const result = await MatriculaService.updateMatricula(R.id, { situacao: 'Concluído' }, REPOS)
      expect(result).toEqual(R)
    })

    it('deve lançar não encontrado', async () => {
      await expect(
        MatriculaService.updateMatricula(
          'x',
          { situacao: 'Concluído' },
          {
            ...REPOS,
            matriculaRepo: mockMatriculaRepo({ findById: async () => null }),
          },
        ),
      ).rejects.toThrow('Matrícula não encontrada')
    })

    it('deve rejeitar código duplicado no update', async () => {
      const outraMatricula = { ...R, id: '99999999-9999-4999-a999-999999999999' }

      await expect(
        MatriculaService.updateMatricula(
          R.id,
          { codigoMatricula: 'DUPLICADO' },
          {
            ...REPOS,
            matriculaRepo: mockMatriculaRepo({ findByCodigo: async () => outraMatricula }),
          },
        ),
      ).rejects.toThrow('Código de matrícula já cadastrado')
    })

    it('deve rejeitar curso inexistente no update', async () => {
      await expect(
        MatriculaService.updateMatricula(
          R.id,
          { cursoId: 'x' },
          {
            ...REPOS,
            cursoRepo: { findById: async () => null },
          },
        ),
      ).rejects.toThrow('Curso não encontrado')
    })

    it('deve rejeitar estudante inexistente no update', async () => {
      await expect(
        MatriculaService.updateMatricula(
          R.id,
          { estudanteId: 'x' },
          {
            ...REPOS,
            estudanteRepo: { findById: async () => null },
          },
        ),
      ).rejects.toThrow('Estudante não encontrado')
    })
  })

  describe('deleteMatricula', () => {
    it('deve deletar', async () => {
      await MatriculaService.deleteMatricula(R.id, mockMatriculaRepo())
    })

    it('deve lançar não encontrado', async () => {
      await expect(
        MatriculaService.deleteMatricula('x', mockMatriculaRepo({ findById: async () => null })),
      ).rejects.toThrow('Matrícula não encontrada')
    })
  })
})
