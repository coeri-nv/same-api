/* eslint-disable require-await -- mocks precisam ser async para compatibilidade com interfaces Promise */

import { describe, expect, it } from 'bun:test'

import type { EstudanteComMatriculasDTO, EstudanteResponseDTO } from '../dtos'

import { EstudanteService } from '../service'

const R_COM: EstudanteComMatriculasDTO = {
  celular: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  email: 'maria@test.com',
  id: '550e8400-e29b-41d4-a716-446655440000',
  matriculas: [],
  nome: 'Maria Silva',
  nomeSocial: null,
  updatedAt: '2026-01-01T00:00:00.000Z',
}

const R: EstudanteResponseDTO = {
  celular: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  email: 'maria@test.com',
  id: '550e8400-e29b-41d4-a716-446655440000',
  nome: 'Maria Silva',
  nomeSocial: null,
  updatedAt: '2026-01-01T00:00:00.000Z',
}

function mock(overrides: Record<string, unknown> = {}) {
  return {
    create: async () => R,
    delete: async () => true,
    findAll: async () => [R_COM],
    findByEmail: async () => null,
    findById: async () => R_COM,
    update: async () => R,
    ...overrides,
  }
}

describe('EstudanteService - DI com mock', () => {
  describe('createEstudante', () => {
    it('deve criar', async () => {
      const result = await EstudanteService.createEstudante(
        { email: 'maria@test.com', nome: 'Maria Silva' },
        mock(),
      )
      expect(result).toEqual(R)
    })

    it('deve rejeitar email duplicado', async () => {
      await expect(
        EstudanteService.createEstudante(
          { email: 'maria@test.com', nome: 'Maria' },
          mock({ findByEmail: async () => R }),
        ),
      ).rejects.toThrow('Email já cadastrado')
    })

    it('deve lançar erro se create retorna null', async () => {
      await expect(
        EstudanteService.createEstudante(
          { email: 'test@test.com', nome: 'Test' },
          mock({ create: async () => null }),
        ),
      ).rejects.toThrow('Falha ao criar estudante')
    })
  })

  describe('getEstudanteById', () => {
    it('deve retornar estudante com matrículas', async () => {
      const result = await EstudanteService.getEstudanteById(R_COM.id, mock())
      expect(result.matriculas).toEqual([])
      expect(result.nome).toBe('Maria Silva')
    })

    it('deve lançar não encontrado', async () => {
      await expect(
        EstudanteService.getEstudanteById('x', mock({ findById: async () => null })),
      ).rejects.toThrow('Estudante não encontrado')
    })
  })

  describe('getAllEstudantes', () => {
    it('deve retornar lista', async () => {
      expect(await EstudanteService.getAllEstudantes(mock())).toHaveLength(1)
    })
  })

  describe('updateEstudante', () => {
    it('deve atualizar', async () => {
      expect(await EstudanteService.updateEstudante(R.id, { nome: 'Novo Nome' }, mock())).toEqual(R)
    })

    it('deve lançar não encontrado', async () => {
      await expect(
        EstudanteService.updateEstudante(
          'x',
          { nome: 'Novo' },
          mock({ findById: async () => null }),
        ),
      ).rejects.toThrow('Estudante não encontrado')
    })

    it('deve retornar atual se nenhum campo updatable', async () => {
      const result = await EstudanteService.updateEstudante(R.id, {}, mock())
      expect(result.nome).toBe('Maria Silva')
      expect(result.email).toBe('maria@test.com')
    })
  })

  describe('deleteEstudante', () => {
    it('deve deletar', async () => {
      await EstudanteService.deleteEstudante(R.id, mock())
    })

    it('deve lançar não encontrado', async () => {
      await expect(
        EstudanteService.deleteEstudante('x', mock({ findById: async () => null })),
      ).rejects.toThrow('Estudante não encontrado')
    })

    it('deve lançar erro se delete retorna false', async () => {
      await expect(
        EstudanteService.deleteEstudante(R.id, mock({ delete: async () => false })),
      ).rejects.toThrow('Falha ao deletar estudante')
    })
  })
})
