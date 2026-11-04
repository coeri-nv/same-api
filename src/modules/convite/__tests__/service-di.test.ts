/* eslint-disable require-await -- mocks precisam ser async para compatibilidade com interfaces Promise */

import { describe, expect, it, mock } from 'bun:test'

import { UsuarioEmailConflictError } from '@/modules/usuario/errors'

import type { ConviteResponseDTO } from '../dtos'
import type { CreateConviteRepoInput } from '../repository'

import {
  ConviteEmailPendenteError,
  ConviteExpiradoError,
  ConviteInvalidError,
  ConviteJaUtilizadoError,
  ConviteNotFoundError,
} from '../errors'
import { ConviteService } from '../service'
import { hashTokenConvite } from '../token'

const CONVITE: ConviteResponseDTO = {
  createdAt: '2026-01-01T00:00:00.000Z',
  criadoPorId: '550e8400-e29b-41d4-a716-446655440000',
  email: 'fulano@test.com',
  expiresAt: '2026-01-08T00:00:00.000Z',
  id: '019d8373-96d0-7482-9838-a51b00466400',
  nome: null,
  updatedAt: '2026-01-01T00:00:00.000Z',
  usado: false,
  usadoEm: null,
}

function mockRepo(overrides: Record<string, unknown> = {}) {
  return {
    aceitar: mock<
      (data: { nome: string; passwordHash: string; tokenHash: string }) => Promise<null | {
        email: string
        nome: string
      }>
    >(async () => ({ email: 'fulano@test.com', nome: 'Fulano' })),
    atualizarTokenHash: mock<(id: string, tokenHash: string) => Promise<boolean>>(async () => true),
    create: mock<(data: CreateConviteRepoInput) => Promise<ConviteResponseDTO | null>>(
      async () => CONVITE,
    ),
    delete: mock<(id: string) => Promise<boolean>>(async () => true),
    deleteByEmail: mock<(email: string) => Promise<number>>(async () => 0),
    findAll: mock<() => Promise<ConviteResponseDTO[]>>(async () => [CONVITE]),
    findByEmail: mock<(email: string) => Promise<ConviteResponseDTO | null>>(async () => null),
    findById: mock<(id: string) => Promise<ConviteResponseDTO | null>>(async () => CONVITE),
    findPendingById: mock<(id: string) => Promise<ConviteResponseDTO | null>>(async () => CONVITE),
    findUserByEmail: mock<(email: string) => Promise<boolean>>(async () => false),
    ...overrides,
  }
}

describe('ConviteService.criarConvite', () => {
  it('deve criar convite e retornar o token (armazenando apenas o hash)', async () => {
    const repo = mockRepo()
    const result = await ConviteService.criarConvite(
      { email: 'fulano@test.com', nome: 'Fulano' },
      'admin-id',
      repo,
    )

    expect(result.email).toBe('fulano@test.com')
    expect(result.token).toBeDefined()

    const createCall = repo.create.mock.calls[0]?.[0]
    expect(createCall.criadoPorId).toBe('admin-id')
    expect(createCall.tokenHash).toBe(hashTokenConvite(result.token))
    expect(createCall.tokenHash).not.toBe(result.token)
    expect(createCall.expiresAt.getTime()).toBeGreaterThan(Date.now())
  })

  it('deve normalizar o e-mail', async () => {
    const repo = mockRepo()
    await ConviteService.criarConvite({ email: '  FULANO@TEST.COM ' }, 'admin-id', repo)
    expect(repo.create.mock.calls[0]?.[0].email).toBe('fulano@test.com')
  })

  it('deve rejeitar convite pendente para o mesmo e-mail', async () => {
    await expect(
      ConviteService.criarConvite(
        { email: 'fulano@test.com' },
        'admin-id',
        mockRepo({ findByEmail: async () => CONVITE }),
      ),
    ).rejects.toThrow(ConviteEmailPendenteError)
  })

  it('deve rejeitar convite quando o e-mail já pertence a um usuário do sistema', async () => {
    const repo = mockRepo({ findUserByEmail: async () => true })

    await expect(
      ConviteService.criarConvite({ email: 'fulano@test.com' }, 'admin-id', repo),
    ).rejects.toThrow(UsuarioEmailConflictError)

    // Nenhum convite deve ser criado nem revogado quando o e-mail já existe
    expect(repo.create.mock.calls).toHaveLength(0)
    expect(repo.deleteByEmail.mock.calls).toHaveLength(0)
  })

  it('deve revogar convites anteriores do mesmo e-mail antes de criar um novo', async () => {
    const repo = mockRepo()

    await ConviteService.criarConvite({ email: ' FULANO@TEST.COM ' }, 'admin-id', repo)

    // Links anteriores revogados com o e-mail normalizado (e antes do create)
    expect(repo.deleteByEmail.mock.calls[0]?.[0]).toBe('fulano@test.com')

    const deleteCall = repo.deleteByEmail.mock.calls[0]
    const createCall = repo.create.mock.calls[0]
    expect(deleteCall?.[0]).toBe(createCall?.[0].email)
  })

  it('deve lançar erro se create retorna null', async () => {
    await expect(
      ConviteService.criarConvite(
        { email: 'fulano@test.com' },
        'admin-id',
        mockRepo({ create: async () => null }),
      ),
    ).rejects.toThrow('Falha ao criar convite')
  })
})

describe('ConviteService.aceitarConvite', () => {
  it('deve aceitar com token válido, hasheando token e senha', async () => {
    const repo = mockRepo()
    const result = await ConviteService.aceitarConvite(
      { nome: 'Fulano', password: 'senha-forte-123', token: 'token-x' },
      repo,
    )

    expect(result.email).toBe('fulano@test.com')

    const aceitarCall = repo.aceitar.mock.calls[0]?.[0]
    expect(aceitarCall.tokenHash).toBe(hashTokenConvite('token-x'))
    expect(aceitarCall.nome).toBe('Fulano')
    expect(aceitarCall.passwordHash).toBeDefined()
    expect(aceitarCall.passwordHash).not.toBe('senha-forte-123')
  })

  it('deve lançar convite inválido quando o token não é aceito', async () => {
    await expect(
      ConviteService.aceitarConvite(
        { nome: 'Fulano', password: 'senha-forte-123', token: 'token-invalido' },
        mockRepo({ aceitar: async () => null }),
      ),
    ).rejects.toThrow(ConviteInvalidError)
  })
})

describe('ConviteService.listarConvites', () => {
  it('deve retornar a lista', async () => {
    expect(await ConviteService.listarConvites(mockRepo())).toHaveLength(1)
  })
})

describe('ConviteService.revogarConvite', () => {
  it('deve revogar convite existente', async () => {
    await ConviteService.revogarConvite(CONVITE.id, mockRepo())
  })

  it('deve lançar não encontrado quando o delete não afeta nada', async () => {
    await expect(
      ConviteService.revogarConvite('x', mockRepo({ delete: async () => false })),
    ).rejects.toThrow(ConviteNotFoundError)
  })
})

describe('ConviteService.reenviarConvite', () => {
  it('deve rotacionar o token e devolver o novo', async () => {
    const repo = mockRepo()
    const result = await ConviteService.reenviarConvite(CONVITE.id, repo)

    expect(result.id).toBe(CONVITE.id)
    expect(result.token).toBeDefined()

    const call = repo.atualizarTokenHash.mock.calls[0]
    expect(call?.[0]).toBe(CONVITE.id)
    expect(call?.[1]).toBe(hashTokenConvite(result.token))
    expect(call?.[1]).not.toBe(result.token)
  })

  it('deve lançar não encontrado quando o convite não existe', async () => {
    await expect(
      ConviteService.reenviarConvite(
        CONVITE.id,
        mockRepo({ findById: async () => null, findPendingById: async () => null }),
      ),
    ).rejects.toThrow(ConviteNotFoundError)
  })

  it('deve lançar erro de convite já utilizado', async () => {
    await expect(
      ConviteService.reenviarConvite(
        CONVITE.id,
        mockRepo({
          findById: async () => ({ ...CONVITE, usado: true }),
          findPendingById: async () => null,
        }),
      ),
    ).rejects.toThrow(ConviteJaUtilizadoError)
  })

  it('deve lançar erro de convite expirado', async () => {
    await expect(
      ConviteService.reenviarConvite(
        CONVITE.id,
        mockRepo({
          findById: async () => ({ ...CONVITE, usado: false }),
          findPendingById: async () => null,
        }),
      ),
    ).rejects.toThrow(ConviteExpiradoError)
  })
})

describe('ConviteService.verificarConvitePendente', () => {
  it('deve retornar o e-mail quando há convite pendente', async () => {
    const repo = mockRepo({
      findByEmail: mock<(email: string) => Promise<ConviteResponseDTO | null>>(async () => CONVITE),
    })
    const result = await ConviteService.verificarConvitePendente('fulano@test.com', repo)

    expect(result).toEqual({ email: 'fulano@test.com' })
    expect(repo.findByEmail.mock.calls[0]?.[0]).toBe('fulano@test.com')
  })

  it('deve retornar null quando não há convite pendente', async () => {
    const result = await ConviteService.verificarConvitePendente('outro@test.com', mockRepo())
    expect(result).toBeNull()
  })

  // Os convites são gravados com e-mail normalizado (minúsculas) — a consulta
  // em maiúsculas ou com espaços tem que encontrar o mesmo convite
  it('deve normalizar o e-mail da consulta (maiúsculas e espaços)', async () => {
    const repo = mockRepo({
      findByEmail: mock<(email: string) => Promise<ConviteResponseDTO | null>>(async () => CONVITE),
    })
    const result = await ConviteService.verificarConvitePendente('  FULANO@TEST.COM ', repo)

    expect(result).toEqual({ email: CONVITE.email })
    expect(repo.findByEmail.mock.calls[0]?.[0]).toBe('fulano@test.com')
  })
})
