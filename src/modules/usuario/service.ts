import { AppError } from '@/errors/AppError'
import { sanitizeString } from '@/validation/sanitize'

import type { CreateUsuarioDTO, UpdateUsuarioDTO, UsuarioResponseDTO } from './dtos'

import {
  SenhaAtualIncorretaError,
  UsuarioCreationError,
  UsuarioDeleteError,
  UsuarioEmailConflictError,
  UsuarioLastUserError,
  UsuarioNotFoundError,
  UsuarioUpdateError,
} from './errors'
import { hashUserPassword, verifyUserPassword } from './password'
import { type CreateUsuarioRepoInput, UsuarioRepository } from './repository'

export interface UsuarioRepoMethods {
  create(data: CreateUsuarioRepoInput): Promise<null | UsuarioResponseDTO>
  delete(id: string): Promise<boolean>
  findAll(): Promise<UsuarioResponseDTO[]>
  findByEmail(email: string): Promise<null | UsuarioResponseDTO>
  findById(id: string): Promise<null | UsuarioResponseDTO>
  findCredentialAccount(userId: string): Promise<null | { password: null | string }>
  revokeSessionsExcept(userId: string, currentToken: string): Promise<void>
  update(id: string, data: UpdateUsuarioDTO): Promise<null | UsuarioResponseDTO>
  updateCredentialPassword(userId: string, passwordHash: string): Promise<void>
}

export abstract class UsuarioService {
  static async changePassword(
    userId: string,
    senhaAtual: string,
    novaSenha: string,
    currentToken: string,
    repo: UsuarioRepoMethods = UsuarioRepository,
  ): Promise<void> {
    try {
      await this.verificarSenhaAtual(userId, senhaAtual, repo)

      const passwordHash = await hashUserPassword(novaSenha)

      await repo.updateCredentialPassword(userId, passwordHash)

      // Segurança: ao trocar a senha, desconecta os outros dispositivos
      await repo.revokeSessionsExcept(userId, currentToken)
    } catch (error) {
      if (error instanceof AppError) throw error
      throw this.throwUpdateError(error)
    }
  }

  static async createUsuario(
    data: CreateUsuarioDTO,
    repo: UsuarioRepoMethods = UsuarioRepository,
  ): Promise<UsuarioResponseDTO> {
    try {
      await this.validateEmailUniqueness(data.email, undefined, repo)

      const passwordHash = await hashUserPassword(data.password)

      const created = await repo.create({
        email: data.email.toLowerCase().trim(),
        image: data.image ? sanitizeString(data.image) : null,
        name: sanitizeString(data.name),
        passwordHash,
        role: data.role ?? 'admin',
      })

      if (!created) {
        throw new UsuarioCreationError('Falha ao criar usuário no banco')
      }

      return created
    } catch (error) {
      if (error instanceof AppError) throw error
      throw this.throwCreateError(error)
    }
  }

  static async deleteAccount(
    userId: string,
    senha: string,
    repo: UsuarioRepoMethods = UsuarioRepository,
  ): Promise<void> {
    await this.verificarSenhaAtual(userId, senha, repo)

    // Mesma guarda da exclusão administrativa: o sistema não pode ficar sem
    // nenhum usuário, então o último exemplar não pode se autoexcluir.
    const usuarios = await repo.findAll()

    if (usuarios.length <= 1) {
      throw new UsuarioLastUserError()
    }

    await this.deleteUsuario(userId, repo)
  }

  static async deleteUsuario(
    id: string,
    repo: UsuarioRepoMethods = UsuarioRepository,
  ): Promise<void> {
    const usuario = await repo.findById(id)

    if (!usuario) {
      throw new UsuarioNotFoundError()
    }

    const deleted = await repo.delete(id)

    if (!deleted) {
      throw new UsuarioDeleteError('Falha ao deletar usuário')
    }
  }

  /**
   * Exclusão administrativa: exige a senha do admin logado como confirmação
   * de intenção e impede que o sistema fique sem nenhum usuário.
   */
  static async deleteUsuarioByAdmin(
    actorId: string,
    targetId: string,
    senhaAtual: string,
    repo: UsuarioRepoMethods = UsuarioRepository,
  ): Promise<void> {
    await this.verificarSenhaAtual(actorId, senhaAtual, repo)

    const usuarios = await repo.findAll()

    if (!usuarios.some((usuario) => usuario.id === targetId)) {
      throw new UsuarioNotFoundError()
    }

    if (usuarios.length <= 1) {
      throw new UsuarioLastUserError()
    }

    await this.deleteUsuario(targetId, repo)
  }

  static async getAllUsuarios(
    repo: UsuarioRepoMethods = UsuarioRepository,
  ): Promise<UsuarioResponseDTO[]> {
    return await repo.findAll()
  }

  static async getUsuarioById(
    id: string,
    repo: UsuarioRepoMethods = UsuarioRepository,
  ): Promise<UsuarioResponseDTO> {
    const usuario = await repo.findById(id)

    if (!usuario) {
      throw new UsuarioNotFoundError()
    }

    return usuario
  }

  static async updateUsuario(
    id: string,
    data: UpdateUsuarioDTO,
    repo: UsuarioRepoMethods = UsuarioRepository,
  ): Promise<UsuarioResponseDTO> {
    try {
      const currentUsuario = await repo.findById(id)

      if (!currentUsuario) {
        throw new UsuarioNotFoundError()
      }

      if (data.email !== undefined) {
        await this.validateEmailUniqueness(data.email, id, repo)
      }

      const updateData: Partial<UpdateUsuarioDTO> = {}

      if (data.email !== undefined) {
        updateData.email = data.email.toLowerCase().trim()
      }

      if (data.name !== undefined) {
        updateData.name = sanitizeString(data.name)
      }

      if (data.image !== undefined) {
        updateData.image = data.image ? sanitizeString(data.image) : null
      }

      if (data.role !== undefined) {
        updateData.role = data.role
      }

      const hasUpdatableField = Object.keys(updateData).length > 0

      if (!hasUpdatableField) {
        return currentUsuario
      }

      const updated = await repo.update(id, updateData as UpdateUsuarioDTO)

      if (!updated) {
        throw new UsuarioUpdateError('Falha ao atualizar usuário')
      }

      return updated
    } catch (error) {
      if (error instanceof AppError) throw error
      throw this.throwUpdateError(error)
    }
  }

  /**
   * Confirma a senha atual do usuário logado para operações destrutivas
   * fora do módulo de perfil (ex.: reset completo do sistema). Lança
   * `SenhaAtualIncorretaError` quando a senha não confere.
   */
  static async validarSenhaAtual(
    userId: string,
    senhaAtual: string,
    repo: UsuarioRepoMethods = UsuarioRepository,
  ): Promise<void> {
    await this.verificarSenhaAtual(userId, senhaAtual, repo)
  }

  private static throwCreateError(error: unknown): never {
    console.error('[UsuarioService] create error:', error)
    throw new UsuarioCreationError()
  }

  private static throwUpdateError(error: unknown): never {
    console.error('[UsuarioService] update error:', error)
    throw new UsuarioUpdateError()
  }

  private static async validateEmailUniqueness(
    email: string,
    excludeId?: string,
    repo: UsuarioRepoMethods = UsuarioRepository,
  ): Promise<void> {
    const emailNormalized = email.toLowerCase().trim()
    const existing = await repo.findByEmail(emailNormalized)

    if (existing && (!excludeId || existing.id !== excludeId)) {
      throw new UsuarioEmailConflictError()
    }
  }

  private static async verificarSenhaAtual(
    userId: string,
    senhaAtual: string,
    repo: UsuarioRepoMethods,
  ): Promise<void> {
    const account = await repo.findCredentialAccount(userId)

    if (!account?.password) {
      // Sem conta credential (não deveria ocorrer): mensagem genérica
      throw new SenhaAtualIncorretaError()
    }

    const ok = await verifyUserPassword(senhaAtual, account.password)

    if (!ok) {
      throw new SenhaAtualIncorretaError()
    }
  }
}
