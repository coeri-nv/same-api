/* eslint-disable require-await -- mocks precisam ser async para compatibilidade com interfaces Promise */

import { describe, expect, it } from 'bun:test'

import type { CalendarioResponseDTO, CreateCalendarioDTO } from '../dtos'

import { CalendarioService } from '../service'

const R: CalendarioResponseDTO = {
  createdAt: '2026-01-01T00:00:00.000Z',
  dataFim: '2026-12-31',
  dataInicio: '2026-02-01',
  id: '550e8400-e29b-41d4-a716-446655440000',
  semestre: '2026/1',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

const C: CreateCalendarioDTO = {
  dataFim: '2026-12-31',
  dataInicio: '2026-02-01',
  semestre: '2026/1',
}

function mock(overrides: Record<string, unknown> = {}) {
  return {
    create: async () => R,
    delete: async () => true,
    findAll: async () => [R],
    findById: async () => R,
    findBySemestre: async () => null,
    findOverlapping: async () => [],
    update: async () => R,
    ...overrides,
  }
}

describe('CalendarioService - DI com mock', () => {
  describe('createCalendario', () => {
    it('deve criar', async () => {
      expect(await CalendarioService.createCalendario(C, mock())).toEqual(R)
    })

    it('deve rejeitar semestre duplicado', async () => {
      await expect(
        CalendarioService.createCalendario(C, mock({ findBySemestre: async () => R })),
      ).rejects.toThrow('Semestre já cadastrado')
    })

    it('deve rejeitar dataFim <= dataInicio', async () => {
      await expect(
        CalendarioService.createCalendario(
          { ...C, dataFim: '2026-01-01', dataInicio: '2026-02-01' },
          mock(),
        ),
      ).rejects.toThrow('Dados inválidos')
    })
    it('deve rejeitar semestre com duração menor que 30 dias', async () => {
      await expect(
        CalendarioService.createCalendario(
          { ...C, dataFim: '2026-02-10', dataInicio: '2026-02-01' },
          mock(),
        ),
      ).rejects.toThrow('Dados inválidos')
    })

    it('deve lançar erro se create retorna null', async () => {
      await expect(
        CalendarioService.createCalendario(C, mock({ create: async () => null })),
      ).rejects.toThrow('Falha ao criar calendário')
    })
  })

  describe('getCalendarioById', () => {
    it('deve retornar calendário', async () => {
      expect(await CalendarioService.getCalendarioById(R.id, mock())).toEqual(R)
    })

    it('deve lançar não encontrado', async () => {
      await expect(
        CalendarioService.getCalendarioById('x', mock({ findById: async () => null })),
      ).rejects.toThrow('Calendário não encontrado')
    })
  })

  describe('getAllCalendarios', () => {
    it('deve retornar lista', async () => {
      expect(await CalendarioService.getAllCalendarios(mock())).toHaveLength(1)
    })
  })

  describe('updateCalendario', () => {
    it('deve atualizar', async () => {
      expect(
        await CalendarioService.updateCalendario(R.id, { dataFim: '2027-01-01' }, mock()),
      ).toEqual(R)
    })
    it('deve rejeitar update que encurte o semestre abaixo de 30 dias', async () => {
      await expect(
        CalendarioService.updateCalendario(R.id, { dataFim: '2026-02-15' }, mock()),
      ).rejects.toThrow('Dados inválidos')
    })

    it('deve lançar não encontrado', async () => {
      await expect(
        CalendarioService.updateCalendario(
          'x',
          { dataFim: '2027-01-01' },
          mock({ findById: async () => null }),
        ),
      ).rejects.toThrow('Calendário não encontrado')
    })

    it('deve retornar atual se nenhum campo updatable', async () => {
      expect(await CalendarioService.updateCalendario(R.id, {}, mock())).toEqual(R)
    })
  })

  describe('deleteCalendario', () => {
    it('deve deletar', async () => {
      await CalendarioService.deleteCalendario(R.id, mock())
    })

    it('deve lançar não encontrado', async () => {
      await expect(
        CalendarioService.deleteCalendario('x', mock({ findById: async () => null })),
      ).rejects.toThrow('Calendário não encontrado')
    })

    it('deve lançar erro se delete retorna false', async () => {
      await expect(
        CalendarioService.deleteCalendario(R.id, mock({ delete: async () => false })),
      ).rejects.toThrow('Falha ao deletar calendário')
    })
  })
})
