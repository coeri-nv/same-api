/* eslint-disable require-await -- mocks precisam ser async para compatibilidade com interfaces Promise */

import { describe, expect, it } from 'bun:test'

import type { CursoResponseDTO } from '@/modules/curso/dtos'
import type { EstudanteResponseDTO } from '@/modules/estudante/dtos'
import type { MatriculaResponseDTO } from '@/modules/matricula/dtos'

import type { CreateFrequenciaDTO, FrequenciaComEstudanteDTO } from '../dtos'

import { FrequenciaService } from '../service'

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

const MATRICULA_RESPONSE: MatriculaResponseDTO = {
  atividadeComplementar: false,
  codigoMatricula: '2025.1.0001',
  createdAt: '2026-01-01T00:00:00.000Z',
  cursoId: CURSO_RESPONSE.id,
  dataIngresso: '2025-02-01',
  dataProvavelConclusao: '2030-12-31',
  estagio: false,
  estudanteId: ESTUDANTE_RESPONSE.id,
  id: '33333333-3333-4333-a333-333333333333',
  integralizacaoPorcentagemDisciplinas: 15.0,
  periodoAtual: 2,
  periodoEntrada: '2025/1',
  situacao: 'Em curso',
  tcc: false,
  ultimaModificacaoStatus: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

const R: FrequenciaComEstudanteDTO = {
  aulasPeriodo: 60,
  classe: 'A',
  createdAt: '2026-01-01T00:00:00.000Z',
  cursoId: CURSO_RESPONSE.id,
  emailInstitucional: 'joao@instituicao.edu',
  estudante: {
    celular: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    email: 'ana@test.com',
    id: ESTUDANTE_RESPONSE.id,
    nome: 'Ana Costa',
    nomeSocial: null,
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  estudanteId: ESTUDANTE_RESPONSE.id,
  faltas: 5,
  id: '44444444-4444-4444-a444-444444444444',
  matriculaId: MATRICULA_RESPONSE.id,
  percentualFaltasNoPeriodo: 8.33,
  percentualFaltasTotal: 10.5,
  professor: 'Prof. Carlos',
  quantidadeAulas: 72,
  situacaoUC: 'Em curso',
  unidadeCurricular: 'Cálculo I',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

const CREATE_DATA: CreateFrequenciaDTO = {
  aulasPeriodo: 60,
  classe: 'A',
  cursoId: CURSO_RESPONSE.id,
  emailInstitucional: 'joao@instituicao.edu',
  estudanteId: ESTUDANTE_RESPONSE.id,
  faltas: 5,
  matriculaId: MATRICULA_RESPONSE.id,
  percentualFaltasNoPeriodo: 8.33,
  percentualFaltasTotal: 10.5,
  professor: 'Prof. Carlos',
  quantidadeAulas: 72,
  situacaoUC: 'Em curso',
  unidadeCurricular: 'Cálculo I',
}

function mockFrequenciaRepo(overrides: Record<string, unknown> = {}) {
  return {
    create: async () => R,
    delete: async () => true,
    findAll: async () => [R],
    findById: async () => R,
    findByMatriculaAndUC: async () => null,
    update: async () => R,
    ...overrides,
  }
}

const REPOS = {
  cursoRepo: { findById: async () => CURSO_RESPONSE },
  estudanteRepo: { findById: async () => ESTUDANTE_RESPONSE },
  frequenciaRepo: mockFrequenciaRepo(),
  matriculaRepo: { findById: async () => MATRICULA_RESPONSE },
}

describe('FrequenciaService - DI com mock', () => {
  describe('createFrequencia', () => {
    it('deve criar', async () => {
      const result = await FrequenciaService.createFrequencia(CREATE_DATA, REPOS)
      expect(result).toEqual(R)
    })

    it('deve rejeitar curso inexistente', async () => {
      await expect(
        FrequenciaService.createFrequencia(CREATE_DATA, {
          ...REPOS,
          cursoRepo: { findById: async () => null },
        }),
      ).rejects.toThrow('Curso não encontrado')
    })

    it('deve rejeitar estudante inexistente', async () => {
      await expect(
        FrequenciaService.createFrequencia(CREATE_DATA, {
          ...REPOS,
          estudanteRepo: { findById: async () => null },
        }),
      ).rejects.toThrow('Estudante não encontrado')
    })

    it('deve rejeitar matrícula inexistente', async () => {
      await expect(
        FrequenciaService.createFrequencia(CREATE_DATA, {
          ...REPOS,
          matriculaRepo: { findById: async () => null },
        }),
      ).rejects.toThrow('Matrícula não encontrada')
    })

    it('deve rejeitar aulasPeriodo inválido (zero)', async () => {
      await expect(
        FrequenciaService.createFrequencia({ ...CREATE_DATA, aulasPeriodo: 0 }, REPOS),
      ).rejects.toThrow('Dados inválidos')
    })

    it('deve rejeitar faltas negativas', async () => {
      await expect(
        FrequenciaService.createFrequencia({ ...CREATE_DATA, faltas: -1 }, REPOS),
      ).rejects.toThrow('Dados inválidos')
    })

    it('deve rejeitar percentual acima de 100', async () => {
      await expect(
        FrequenciaService.createFrequencia(
          { ...CREATE_DATA, percentualFaltasNoPeriodo: 150 },
          REPOS,
        ),
      ).rejects.toThrow('Dados inválidos')
    })

    it('deve lançar erro se create retorna null', async () => {
      await expect(
        FrequenciaService.createFrequencia(CREATE_DATA, {
          ...REPOS,
          frequenciaRepo: mockFrequenciaRepo({ create: async () => null }),
        }),
      ).rejects.toThrow('Falha ao criar frequência')
    })

    it('deve rejeitar matrícula+UC duplicada', async () => {
      await expect(
        FrequenciaService.createFrequencia(CREATE_DATA, {
          ...REPOS,
          frequenciaRepo: mockFrequenciaRepo({ findByMatriculaAndUC: async () => R }),
        }),
      ).rejects.toThrow(
        'Esta matrícula já possui registro de frequência para esta unidade curricular',
      )
    })
  })

  describe('getFrequenciaById', () => {
    it('deve retornar frequência', async () => {
      const result = await FrequenciaService.getFrequenciaById(R.id, mockFrequenciaRepo())
      expect(result).toEqual(R)
    })

    it('deve lançar não encontrado', async () => {
      await expect(
        FrequenciaService.getFrequenciaById(
          'x',
          mockFrequenciaRepo({ findById: async () => null }),
        ),
      ).rejects.toThrow('Frequência não encontrada')
    })
  })

  describe('getAllFrequencias', () => {
    it('deve retornar lista', async () => {
      expect(await FrequenciaService.getAllFrequencias(mockFrequenciaRepo())).toHaveLength(1)
    })
  })

  describe('updateFrequencia', () => {
    it('deve atualizar', async () => {
      const result = await FrequenciaService.updateFrequencia(R.id, { faltas: 10 }, REPOS)
      expect(result).toEqual(R)
    })

    it('deve lançar não encontrado', async () => {
      await expect(
        FrequenciaService.updateFrequencia(
          'x',
          { faltas: 10 },
          {
            ...REPOS,
            frequenciaRepo: mockFrequenciaRepo({ findById: async () => null }),
          },
        ),
      ).rejects.toThrow('Frequência não encontrada')
    })

    it('deve retornar atual se nenhum campo updatable', async () => {
      const result = await FrequenciaService.updateFrequencia(R.id, {}, REPOS)
      expect(result.unidadeCurricular).toBe('Cálculo I')
    })

    it('deve rejeitar curso inexistente no update', async () => {
      await expect(
        FrequenciaService.updateFrequencia(
          R.id,
          { cursoId: 'x' },
          {
            ...REPOS,
            cursoRepo: { findById: async () => null },
          },
        ),
      ).rejects.toThrow('Curso não encontrado')
    })

    it('deve rejeitar faltas negativas no update', async () => {
      await expect(FrequenciaService.updateFrequencia(R.id, { faltas: -5 }, REPOS)).rejects.toThrow(
        'Dados inválidos',
      )
    })

    it('deve rejeitar matrícula+UC duplicada no update', async () => {
      const outraFrequencia = { ...R, id: '99999999-9999-4999-a999-999999999999' }

      await expect(
        FrequenciaService.updateFrequencia(
          R.id,
          { unidadeCurricular: 'DUPLICADO' },
          {
            ...REPOS,
            frequenciaRepo: mockFrequenciaRepo({
              findByMatriculaAndUC: async () => outraFrequencia,
            }),
          },
        ),
      ).rejects.toThrow(
        'Esta matrícula já possui registro de frequência para esta unidade curricular',
      )
    })

    it('deve rejeitar estudante inexistente no update', async () => {
      await expect(
        FrequenciaService.updateFrequencia(
          R.id,
          { estudanteId: 'x' },
          {
            ...REPOS,
            estudanteRepo: { findById: async () => null },
          },
        ),
      ).rejects.toThrow('Estudante não encontrado')
    })

    it('deve rejeitar matrícula inexistente no update', async () => {
      await expect(
        FrequenciaService.updateFrequencia(
          R.id,
          { matriculaId: 'x' },
          {
            ...REPOS,
            matriculaRepo: { findById: async () => null },
          },
        ),
      ).rejects.toThrow('Matrícula não encontrada')
    })

    it('deve rejeitar aulasPeriodo inválido no update (zero)', async () => {
      await expect(
        FrequenciaService.updateFrequencia(R.id, { aulasPeriodo: 0 }, REPOS),
      ).rejects.toThrow('Dados inválidos')
    })

    it('deve rejeitar percentual acima de 100 no update', async () => {
      await expect(
        FrequenciaService.updateFrequencia(R.id, { percentualFaltasNoPeriodo: 200 }, REPOS),
      ).rejects.toThrow('Dados inválidos')
    })

    it('deve rejeitar email inválido no update', async () => {
      await expect(
        FrequenciaService.updateFrequencia(R.id, { emailInstitucional: 'invalido' }, REPOS),
      ).rejects.toThrow('Dados inválidos')
    })

    it('deve rejeitar professor vazio no update', async () => {
      await expect(
        FrequenciaService.updateFrequencia(R.id, { professor: '' }, REPOS),
      ).rejects.toThrow('Dados inválidos')
    })

    it('deve rejeitar unidadeCurricular vazia no update', async () => {
      await expect(
        FrequenciaService.updateFrequencia(R.id, { unidadeCurricular: '' }, REPOS),
      ).rejects.toThrow('Dados inválidos')
    })
  })

  describe('deleteFrequencia', () => {
    it('deve deletar', async () => {
      await FrequenciaService.deleteFrequencia(R.id, mockFrequenciaRepo())
    })

    it('deve lançar não encontrado', async () => {
      await expect(
        FrequenciaService.deleteFrequencia('x', mockFrequenciaRepo({ findById: async () => null })),
      ).rejects.toThrow('Frequência não encontrada')
    })

    it('deve lançar erro se delete retorna false', async () => {
      await expect(
        FrequenciaService.deleteFrequencia(R.id, mockFrequenciaRepo({ delete: async () => false })),
      ).rejects.toThrow('Falha ao deletar frequência')
    })
  })
})
