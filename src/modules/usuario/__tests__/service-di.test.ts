/* eslint-disable require-await -- mocks precisam ser async para compatibilidade com interfaces Promise */ import {
  describe,
  expect,
  it,
  mock,
} from 'bun:test'

import type { UsuarioResponseDTO } from '../dtos'
import type { CreateUsuarioRepoInput } from '../repository'

import { hashUserPassword } from '../password'
import { UsuarioService } from '../service'

const R: UsuarioResponseDTO = {
  createdAt: '2026-01-01T00:00:00.000Z',
  email: 'maria@test.com',
  emailVerified: true,
  id: '550e8400-e29b-41d4-a716-446655440000',
  image: null,
  name: 'Maria Silva',
  role: 'admin',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

function mockRepo(overrides: Record<string, unknown> = {}) {
  return {
    create: mock<(data: CreateUsuarioRepoInput) => Promise<null | UsuarioResponseDTO>>(
      async () => R,
    ),
    delete: mock<(id: string) => Promise<boolean>>(async () => true),
    findAll: mock<() => Promise<UsuarioResponseDTO[]>>(async () => [R]),
    findByEmail: mock<() => Promise<null | UsuarioResponseDTO>>(async () => null),
    findById: mock<() => Promise<null | UsuarioResponseDTO>>(async () => R),
    findCredentialAccount: mock<(userId: string) => Promise<null | { password: null | string }>>(
      async () => ({ password: null }),
    ),
    revokeSessionsExcept: mock<(userId: string, currentToken: string) => Promise<void>>(
      async () => {},
    ),
    update: mock<(id: string, data: unknown) => Promise<null | UsuarioResponseDTO>>(async () => R),
    updateCredentialPassword: mock<(userId: string, passwordHash: string) => Promise<void>>(
      async () => {},
    ),
    ...overrides,
  }
}

describe('UsuarioService - DI com mock', () => {
  describe('createUsuario', () => {
    it('deve criar com role padrão admin e senha hasheada', async () => {
      const repo = mockRepo()
      const result = await UsuarioService.createUsuario(
        { email: 'maria@test.com', name: 'Maria Silva', password: 'senha-forte-123' },
        repo,
      )
      expect(result).toEqual(R)

      const createCall = repo.create.mock.calls[0]?.[0]
      expect(createCall.role).toBe('admin')
      expect(createCall.passwordHash).toBeDefined()
      expect(createCall.passwordHash).not.toBe('senha-forte-123')
    })

    it('deve aceitar role explícita', async () => {
      const repo = mockRepo()
      await UsuarioService.createUsuario(
        {
          email: 'maria@test.com',
          name: 'Maria',
          password: 'senha-forte-123',
          role: 'coordenador',
        },
        repo,
      )
      expect(repo.create.mock.calls[0]?.[0].role).toBe('coordenador')
    })

    it('deve normalizar email para lower case', async () => {
      const repo = mockRepo()
      await UsuarioService.createUsuario(
        { email: 'MARIA@TEST.COM', name: 'Maria', password: 'senha-forte-123' },
        repo,
      )
      expect(repo.create.mock.calls[0]?.[0].email).toBe('maria@test.com')
    })

    it('deve rejeitar email duplicado', async () => {
      await expect(
        UsuarioService.createUsuario(
          { email: 'maria@test.com', name: 'Maria', password: 'senha-forte-123' },
          mockRepo({ findByEmail: async () => R }),
        ),
      ).rejects.toThrow('Email já cadastrado')
    })

    it('deve lançar erro se create retorna null', async () => {
      await expect(
        UsuarioService.createUsuario(
          { email: 'test@test.com', name: 'Test', password: 'senha-forte-123' },
          mockRepo({ create: async () => null }),
        ),
      ).rejects.toThrow('Falha ao criar usuário')
    })
  })

  describe('getUsuarioById', () => {
    it('deve retornar usuário', async () => {
      const result = await UsuarioService.getUsuarioById(R.id, mockRepo())
      expect(result.name).toBe('Maria Silva')
      expect(result.role).toBe('admin')
    })

    it('deve lançar não encontrado', async () => {
      await expect(
        UsuarioService.getUsuarioById('x', mockRepo({ findById: async () => null })),
      ).rejects.toThrow('Usuário não encontrado')
    })
  })

  describe('getAllUsuarios', () => {
    it('deve retornar lista', async () => {
      expect(await UsuarioService.getAllUsuarios(mockRepo())).toHaveLength(1)
    })
  })

  describe('updateUsuario', () => {
    it('deve atualizar nome', async () => {
      const repo = mockRepo()
      const result = await UsuarioService.updateUsuario(R.id, { name: 'Novo Nome' }, repo)
      expect(result).toEqual(R)
      expect(repo.update.mock.calls[0]?.[1]).toEqual({ name: 'Novo Nome' })
    })

    it('deve lançar não encontrado', async () => {
      await expect(
        UsuarioService.updateUsuario(
          'x',
          { name: 'Novo' },
          mockRepo({ findById: async () => null }),
        ),
      ).rejects.toThrow('Usuário não encontrado')
    })

    it('deve retornar atual se nenhum campo updatable', async () => {
      const result = await UsuarioService.updateUsuario(R.id, {}, mockRepo())
      expect(result.name).toBe('Maria Silva')
      expect(result.email).toBe('maria@test.com')
    })

    it('deve rejeitar email duplicado de outro usuário', async () => {
      const outroUsuario = { ...R, id: '550e8400-e29b-41d4-a716-446655440001' }
      await expect(
        UsuarioService.updateUsuario(
          R.id,
          { email: 'outro@test.com' },
          mockRepo({ findByEmail: async () => outroUsuario }),
        ),
      ).rejects.toThrow('Email já cadastrado')
    })

    it('deve aceitar email do próprio registro (mesmo id)', async () => {
      await expect(
        UsuarioService.updateUsuario(R.id, { email: 'maria@test.com' }, mockRepo()),
      ).resolves.toEqual(R)
    })
  })

  describe('deleteUsuario', () => {
    it('deve deletar', async () => {
      await UsuarioService.deleteUsuario(R.id, mockRepo())
    })

    it('deve lançar não encontrado', async () => {
      await expect(
        UsuarioService.deleteUsuario('x', mockRepo({ findById: async () => null })),
      ).rejects.toThrow('Usuário não encontrado')
    })

    it('deve lançar erro se delete retorna false', async () => {
      await expect(
        UsuarioService.deleteUsuario(R.id, mockRepo({ delete: async () => false })),
      ).rejects.toThrow('Falha ao deletar usuário')
    })
  })

  describe('deleteUsuarioByAdmin', () => {
    const outroUsuario: UsuarioResponseDTO = {
      ...R,
      email: 'joao@test.com',
      id: '550e8400-e29b-41d4-a716-446655440001',
      name: 'João Souza',
    }

    it('deve excluir outro usuário com a senha do admin correta', async () => {
      const hashAtual = await hashUserPassword('senha-admin-123')
      const repo = mockRepo({
        findAll: async () => [R, outroUsuario],
        findById: async () => outroUsuario,
        findCredentialAccount: async () => ({ password: hashAtual }),
      })

      await UsuarioService.deleteUsuarioByAdmin(R.id, outroUsuario.id, 'senha-admin-123', repo)

      expect(repo.delete.mock.calls).toHaveLength(1)
      expect(repo.delete.mock.calls[0]?.[0]).toBe(outroUsuario.id)
    })

    it('deve rejeitar senha incorreta sem excluir', async () => {
      const hashAtual = await hashUserPassword('senha-admin-123')
      const repo = mockRepo({
        findAll: async () => [R, outroUsuario],
        findById: async () => outroUsuario,
        findCredentialAccount: async () => ({ password: hashAtual }),
      })

      await expect(
        UsuarioService.deleteUsuarioByAdmin(R.id, outroUsuario.id, 'senha-errada', repo),
      ).rejects.toThrow('Senha atual incorreta')
      expect(repo.delete.mock.calls).toHaveLength(0)
    })

    it('deve bloquear a exclusão quando há apenas um usuário no sistema', async () => {
      const hashAtual = await hashUserPassword('senha-admin-123')
      const repo = mockRepo({
        findAll: async () => [R],
        findCredentialAccount: async () => ({ password: hashAtual }),
      })

      await expect(
        UsuarioService.deleteUsuarioByAdmin(R.id, R.id, 'senha-admin-123', repo),
      ).rejects.toThrow('Não é possível excluir o único usuário do sistema')
      expect(repo.delete.mock.calls).toHaveLength(0)
    })

    it('deve lançar não encontrado quando o alvo não existe', async () => {
      const hashAtual = await hashUserPassword('senha-admin-123')
      const repo = mockRepo({
        findAll: async () => [R, outroUsuario],
        findCredentialAccount: async () => ({ password: hashAtual }),
      })

      await expect(
        UsuarioService.deleteUsuarioByAdmin(R.id, 'inexistente', 'senha-admin-123', repo),
      ).rejects.toThrow('Usuário não encontrado')
    })
  })

  describe('changePassword', () => {
    it('deve alterar a senha e revogar outras sessões', async () => {
      const hashAtual = await hashUserPassword('senha-antiga-123')
      const repo = mockRepo({ findCredentialAccount: async () => ({ password: hashAtual }) })

      await UsuarioService.changePassword(
        R.id,
        'senha-antiga-123',
        'senha-nova-456',
        'token-atual',
        repo,
      )

      expect(repo.updateCredentialPassword.mock.calls).toHaveLength(1)
      expect(repo.revokeSessionsExcept.mock.calls).toHaveLength(1)
      expect(repo.revokeSessionsExcept.mock.calls[0]?.[1]).toBe('token-atual')
    })

    it('deve rejeitar senha atual incorreta', async () => {
      const repo = mockRepo({ findCredentialAccount: async () => ({ password: 'hash-invalido' }) })

      await expect(
        UsuarioService.changePassword(R.id, 'senha-errada', 'senha-nova-456', 't', repo),
      ).rejects.toThrow('Senha atual incorreta')
    })

    it('deve rejeitar quando não há conta credential', async () => {
      const repo = mockRepo({ findCredentialAccount: async () => null })

      await expect(
        UsuarioService.changePassword(R.id, 'senha-antiga-123', 'senha-nova-456', 't', repo),
      ).rejects.toThrow('Senha atual incorreta')
    })
  })

  describe('deleteAccount', () => {
    it('deve excluir com senha correta', async () => {
      const hashAtual = await hashUserPassword('senha-antiga-123')
      const outroUsuario: UsuarioResponseDTO = {
        ...R,
        email: 'joao@test.com',
        id: '550e8400-e29b-41d4-a716-446655440001',
        name: 'João Souza',
      }
      const repo = mockRepo({
        findAll: async () => [R, outroUsuario],
        findById: async () => R,
        findCredentialAccount: async () => ({ password: hashAtual }),
      })

      await UsuarioService.deleteAccount(R.id, 'senha-antiga-123', repo)

      expect(repo.delete.mock.calls).toHaveLength(1)
    })

    it('deve bloquear a exclusão quando é o único usuário do sistema', async () => {
      const hashAtual = await hashUserPassword('senha-antiga-123')
      const repo = mockRepo({ findCredentialAccount: async () => ({ password: hashAtual }) })

      await expect(UsuarioService.deleteAccount(R.id, 'senha-antiga-123', repo)).rejects.toThrow(
        'Não é possível excluir o único usuário do sistema',
      )
      expect(repo.delete.mock.calls).toHaveLength(0)
    })

    it('deve rejeitar senha incorreta', async () => {
      const repo = mockRepo({ findCredentialAccount: async () => ({ password: 'hash-invalido' }) })

      await expect(UsuarioService.deleteAccount(R.id, 'senha-errada', repo)).rejects.toThrow(
        'Senha atual incorreta',
      )
    })
  })

  describe('validarSenhaAtual', () => {
    it('deve validar senha correta (usado no reset do sistema)', async () => {
      const hashAtual = await hashUserPassword('senha-antiga-123')
      const repo = mockRepo({ findCredentialAccount: async () => ({ password: hashAtual }) })

      await expect(UsuarioService.validarSenhaAtual(R.id, 'senha-antiga-123', repo)).resolves.toBe(
        undefined,
      )
    })

    it('deve rejeitar senha incorreta', async () => {
      const hashAtual = await hashUserPassword('senha-antiga-123')
      const repo = mockRepo({ findCredentialAccount: async () => ({ password: hashAtual }) })

      await expect(UsuarioService.validarSenhaAtual(R.id, 'senha-errada', repo)).rejects.toThrow(
        'Senha atual incorreta',
      )
    })

    it('deve rejeitar quando não há conta credential', async () => {
      const repo = mockRepo({ findCredentialAccount: async () => null })

      await expect(UsuarioService.validarSenhaAtual(R.id, 'qualquer', repo)).rejects.toThrow(
        'Senha atual incorreta',
      )
    })
  })
})
