/* eslint-disable require-await -- mocks precisam ser async para compatibilidade com interfaces Promise */

import { describe, expect, it } from 'bun:test'

import { silenciarConsole } from '@/test-utils/silence-console'

import type { ManutencaoRepoMethods } from '../service'

import { ManutencaoService } from '../service'

silenciarConsole()

function mock(overrides: Partial<ManutencaoRepoMethods> = {}): ManutencaoRepoMethods {
  return {
    countCursosComMatriculas: async () => 0,
    deleteAllCalendarios: async () => 8,
    deleteAllEstudantesEMatriculas: async () => 30,
    deleteCursosSemMatriculas: async () => [
      { id: 'id-1', nome: 'Curso A' },
      { id: 'id-2', nome: 'Curso B' },
    ],
    ...overrides,
  }
}

describe('ManutencaoService - DI com mock', () => {
  describe('deleteAllCursos', () => {
    it('deve deletar cursos sem matrículas', async () => {
      const result = await ManutencaoService.deleteAllCursos(mock())
      expect(result).toEqual({
        cursosDeletados: [
          { id: 'id-1', nome: 'Curso A' },
          { id: 'id-2', nome: 'Curso B' },
        ],
        totalCursosComMatriculas: 0,
        totalDeletados: 2,
      })
    })

    it('deve retornar lista vazia se nenhum curso sem matrícula', async () => {
      const result = await ManutencaoService.deleteAllCursos(
        mock({ deleteCursosSemMatriculas: async () => [] }),
      )
      expect(result).toEqual({
        cursosDeletados: [],
        totalCursosComMatriculas: 0,
        totalDeletados: 0,
      })
    })

    it('deve computar totalCursosComMatriculas corretamente', async () => {
      const result = await ManutencaoService.deleteAllCursos(
        mock({ countCursosComMatriculas: async () => 3 }),
      )
      expect(result).toEqual({
        cursosDeletados: [
          { id: 'id-1', nome: 'Curso A' },
          { id: 'id-2', nome: 'Curso B' },
        ],
        totalCursosComMatriculas: 3,
        totalDeletados: 2,
      })
    })

    it('deve lançar erro se o repo lançar', async () => {
      await expect(
        ManutencaoService.deleteAllCursos(
          mock({
            deleteCursosSemMatriculas: async () => {
              throw new Error('DB error')
            },
          }),
        ),
      ).rejects.toThrow('Erro ao apagar cursos')
    })
  })

  describe('deleteAllCalendarios', () => {
    it('deve deletar todos os calendários', async () => {
      const result = await ManutencaoService.deleteAllCalendarios(mock())
      expect(result).toEqual({ totalDeletados: 8 })
    })

    it('deve retornar zero se não há calendários', async () => {
      const result = await ManutencaoService.deleteAllCalendarios(
        mock({ deleteAllCalendarios: async () => 0 }),
      )
      expect(result).toEqual({ totalDeletados: 0 })
    })

    it('deve lançar erro se o repo lançar', async () => {
      await expect(
        ManutencaoService.deleteAllCalendarios(
          mock({
            deleteAllCalendarios: async () => {
              throw new Error('DB error')
            },
          }),
        ),
      ).rejects.toThrow('Erro ao apagar calendários')
    })
  })

  describe('deleteAllEstudantesEMatriculas', () => {
    it('deve deletar todos os estudantes e matrículas', async () => {
      const result = await ManutencaoService.deleteAllEstudantesEMatriculas(mock())
      expect(result).toEqual({ totalDeletados: 30 })
    })

    it('deve retornar zero se não há estudantes', async () => {
      const result = await ManutencaoService.deleteAllEstudantesEMatriculas(
        mock({ deleteAllEstudantesEMatriculas: async () => 0 }),
      )
      expect(result).toEqual({ totalDeletados: 0 })
    })

    it('deve lançar erro se o repo lançar', async () => {
      await expect(
        ManutencaoService.deleteAllEstudantesEMatriculas(
          mock({
            deleteAllEstudantesEMatriculas: async () => {
              throw new Error('DB error')
            },
          }),
        ),
      ).rejects.toThrow('Erro ao resetar estudantes')
    })
  })
})
