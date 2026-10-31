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
    deleteCursosSemMatriculas: async () => [
      { id: 'id-1', nome: 'Curso A' },
      { id: 'id-2', nome: 'Curso B' },
    ],
    resetAllSistema: async () => ({
      totalCalendarios: 8,
      totalCursos: 12,
      totalEstagios: 200,
      totalEstudantes: 30,
      totalFrequencias: 90,
      totalMatriculas: 45,
    }),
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

  describe('resetSistema', () => {
    it('deve resetar todos os dados e retornar os totais por entidade', async () => {
      const result = await ManutencaoService.resetSistema(mock())
      expect(result).toEqual({
        totalCalendarios: 8,
        totalCursos: 12,
        totalEstagios: 200,
        totalEstudantes: 30,
        totalFrequencias: 90,
        totalMatriculas: 45,
      })
    })

    it('deve lançar erro se o repo lançar', async () => {
      await expect(
        ManutencaoService.resetSistema(
          mock({
            resetAllSistema: async () => {
              throw new Error('DB error')
            },
          }),
        ),
      ).rejects.toThrow('Erro ao resetar o sistema')
    })
  })
})
