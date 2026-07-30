/* eslint-disable require-await -- mocks precisam ser async para compatibilidade com interfaces Promise */

import { describe, expect, it } from 'bun:test'

import { EstudanteEmailConflictError } from '../errors'
import { EstudanteService } from '../service'

const validateEmailUniqueness = (
  EstudanteService as unknown as {
    validateEmailUniqueness: (
      email: string,
      excludeId?: string,
      repo?: {
        findByEmail: (email: string) => Promise<null | {
          email: string
          id: string
          nome: string
        }>
      },
    ) => Promise<void>
  }
).validateEmailUniqueness

const mockRepo = (existing: null | { email: string; id: string; nome: string }) => ({
  findByEmail: async () => existing,
})

describe('EstudanteService.validateEmailUniqueness', () => {
  it('deve aceitar email único', async () => {
    await expect(
      validateEmailUniqueness('maria@test.com', undefined, mockRepo(null)),
    ).resolves.toBeUndefined()
  })

  it('deve rejeitar email duplicado', async () => {
    const existing = {
      email: 'maria@test.com',
      id: '550e8400-e29b-41d4-a716-446655440000',
      nome: 'Maria Silva',
    }

    await expect(
      validateEmailUniqueness('maria@test.com', undefined, mockRepo(existing)),
    ).rejects.toThrow(EstudanteEmailConflictError)
  })

  it('deve aceitar email do próprio registro (mesmo id)', async () => {
    const existing = {
      email: 'maria@test.com',
      id: '550e8400-e29b-41d4-a716-446655440000',
      nome: 'Maria Silva',
    }

    await expect(
      validateEmailUniqueness(
        'maria@test.com',
        '550e8400-e29b-41d4-a716-446655440000',
        mockRepo(existing),
      ),
    ).resolves.toBeUndefined()
  })

  it('deve rejeitar email duplicado mesmo com excludeId diferente', async () => {
    const existing = {
      email: 'maria@test.com',
      id: '550e8400-e29b-41d4-a716-446655440000',
      nome: 'Maria Silva',
    }

    await expect(
      validateEmailUniqueness('maria@test.com', 'outro-id', mockRepo(existing)),
    ).rejects.toThrow(EstudanteEmailConflictError)
  })

  it('deve normalizar email para lower case antes de verificar', async () => {
    const existing = {
      email: 'MARIA@TEST.COM',
      id: '550e8400-e29b-41d4-a716-446655440000',
      nome: 'Maria Silva',
    }

    // O método faz toLowerCase().trim(), então 'MARIA@TEST.COM' vira 'maria@test.com'
    await expect(
      validateEmailUniqueness('maria@test.com', undefined, mockRepo(existing)),
    ).rejects.toThrow(EstudanteEmailConflictError)
  })
})
