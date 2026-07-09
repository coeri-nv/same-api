/* eslint-disable require-await -- mocks precisam ser async para compatibilidade com interfaces Promise */

import { describe, expect, it } from 'bun:test'

import type { CursoResponseDTO } from '../dtos'

import { CursoService } from '../service'

const R: CursoResponseDTO = {
  createdAt: '2026-01-01T00:00:00.000Z',
  id: '550e8400-e29b-41d4-a716-446655440000',
  matrizVinculo: 124,
  nome: 'Engenharia de Software',
  prazoIntegralizacaoSemestres: 8,
  prazoLimiteIntegralizacaoSemestres: 12,
  updatedAt: '2026-01-01T00:00:00.000Z',
}

function mock(overrides: Record<string, unknown> = {}) {
  return {
    countMatriculas: async () => 0,
    create: async () => R,
    delete: async () => true,
    findAll: async () => [R],
    findById: async () => R,
    findByNomeAndMatrizVinculo: async () => null,
    update: async () => R,
    ...overrides,
  }
}

describe('CursoService - DI com mock', () => {
  describe('createCurso', () => {
    it('deve criar', async () => {
      const result = await CursoService.createCurso(
        {
          matrizVinculo: 124,
          nome: 'Engenharia',
          prazoIntegralizacaoSemestres: 8,
          prazoLimiteIntegralizacaoSemestres: 12,
        },
        mock(),
      )
      expect(result).toEqual(R)
    })

    it('deve rejeitar prazoLimite <= prazoIntegralizacao', async () => {
      await expect(
        CursoService.createCurso(
          {
            matrizVinculo: 124,
            nome: 'Curso',
            prazoIntegralizacaoSemestres: 8,
            prazoLimiteIntegralizacaoSemestres: 6,
          },
          mock(),
        ),
      ).rejects.toThrow('Dados inválidos')
    })

    it('deve rejeitar matrizVinculo inválido', async () => {
      await expect(
        CursoService.createCurso(
          {
            matrizVinculo: 0,
            nome: 'Curso',
            prazoIntegralizacaoSemestres: 8,
            prazoLimiteIntegralizacaoSemestres: 12,
          },
          mock(),
        ),
      ).rejects.toThrow('Dados inválidos')
    })

    it('deve rejeitar nome e matriz duplicados', async () => {
      await expect(
        CursoService.createCurso(
          {
            matrizVinculo: 124,
            nome: 'Engenharia',
            prazoIntegralizacaoSemestres: 8,
            prazoLimiteIntegralizacaoSemestres: 12,
          },
          mock({ findByNomeAndMatrizVinculo: async () => R }),
        ),
      ).rejects.toThrow('Curso com este nome e matriz de vínculo já cadastrado')
    })

    it('deve lançar erro se create retorna null', async () => {
      await expect(
        CursoService.createCurso(
          {
            matrizVinculo: 124,
            nome: 'Curso',
            prazoIntegralizacaoSemestres: 8,
            prazoLimiteIntegralizacaoSemestres: 12,
          },
          mock({ create: async () => null }),
        ),
      ).rejects.toThrow('Falha ao criar curso')
    })
  })

  describe('getCursoById', () => {
    it('deve retornar curso', async () => {
      expect(await CursoService.getCursoById(R.id, mock())).toEqual(R)
    })

    it('deve lançar não encontrado', async () => {
      await expect(
        CursoService.getCursoById('x', mock({ findById: async () => null })),
      ).rejects.toThrow('Curso não encontrado')
    })
  })

  describe('getAllCursos', () => {
    it('deve retornar lista', async () => {
      expect(await CursoService.getAllCursos(mock())).toHaveLength(1)
    })
  })

  describe('updateCurso', () => {
    it('deve atualizar', async () => {
      expect(await CursoService.updateCurso(R.id, { nome: 'Novo Nome' }, mock())).toEqual(R)
    })

    it('deve lançar não encontrado', async () => {
      await expect(
        CursoService.updateCurso('x', { nome: 'Novo' }, mock({ findById: async () => null })),
      ).rejects.toThrow('Curso não encontrado')
    })

    it('deve retornar atual se nenhum campo updatable', async () => {
      expect(await CursoService.updateCurso(R.id, {}, mock())).toEqual(R)
    })
  })

  describe('deleteCurso', () => {
    it('deve deletar', async () => {
      await CursoService.deleteCurso(R.id, mock())
    })

    it('deve lançar não encontrado', async () => {
      await expect(
        CursoService.deleteCurso('x', mock({ findById: async () => null })),
      ).rejects.toThrow('Curso não encontrado')
    })

    it('deve lançar erro se curso tem matrículas', async () => {
      await expect(
        CursoService.deleteCurso(R.id, mock({ countMatriculas: async () => 1 })),
      ).rejects.toThrow('Curso não pode ser deletado pois possui matrículas vinculadas')
    })
  })
})
