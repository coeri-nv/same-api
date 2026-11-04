import { AppError } from '@/errors/AppError'
import { UsuarioEmailConflictError } from '@/modules/usuario/errors'
import { hashUserPassword } from '@/modules/usuario/password'
import { sanitizeString } from '@/validation/sanitize'

import type {
  AceitarConviteDTO,
  ConviteComTokenDTO,
  ConviteResponseDTO,
  CreateConviteDTO,
} from './dtos'

import {
  ConviteCreationError,
  ConviteEmailPendenteError,
  ConviteExpiradoError,
  ConviteInvalidError,
  ConviteJaUtilizadoError,
  ConviteNotFoundError,
} from './errors'
import { type ConviteAceitoDTO, ConviteRepository, type CreateConviteRepoInput } from './repository'
import { gerarTokenConvite, hashTokenConvite } from './token'

const VALIDADE_CONVITE_DIAS = 7

export interface ConviteRepoMethods {
  aceitar(data: {
    nome: string
    passwordHash: string
    tokenHash: string
  }): Promise<ConviteAceitoDTO | null>
  atualizarTokenHash(id: string, tokenHash: string): Promise<boolean>
  create(data: CreateConviteRepoInput): Promise<ConviteResponseDTO | null>
  delete(id: string): Promise<boolean>
  deleteByEmail(email: string): Promise<number>
  findAll(): Promise<ConviteResponseDTO[]>
  findByEmail(email: string): Promise<ConviteResponseDTO | null>
  findById(id: string): Promise<ConviteResponseDTO | null>
  findPendingById(id: string): Promise<ConviteResponseDTO | null>
  findUserByEmail(email: string): Promise<boolean>
}

export abstract class ConviteService {
  static async aceitarConvite(
    data: AceitarConviteDTO,
    repo: ConviteRepoMethods = ConviteRepository,
  ): Promise<ConviteAceitoDTO> {
    try {
      const passwordHash = await hashUserPassword(data.password)

      const aceito = await repo.aceitar({
        nome: sanitizeString(data.nome),
        passwordHash,
        tokenHash: hashTokenConvite(data.token),
      })

      if (!aceito) {
        throw new ConviteInvalidError()
      }

      return aceito
    } catch (error) {
      if (error instanceof AppError) throw error
      throw this.throwAceitarError(error)
    }
  }

  static async criarConvite(
    data: CreateConviteDTO,
    criadoPorId: string,
    repo: ConviteRepoMethods = ConviteRepository,
  ): Promise<ConviteComTokenDTO> {
    try {
      const emailNormalizado = data.email.toLowerCase().trim()

      const pendente = await repo.findByEmail(emailNormalizado)

      if (pendente) {
        throw new ConviteEmailPendenteError()
      }

      // O e-mail não pode pertencer a um usuário já cadastrado no sistema
      const emailJaCadastrado = await repo.findUserByEmail(emailNormalizado)

      if (emailJaCadastrado) {
        throw new UsuarioEmailConflictError()
      }

      // Revoga explicitamente os links anteriores do mesmo e-mail (convites
      // usados ou expirados), garantindo que apenas o novo link seja válido
      await repo.deleteByEmail(emailNormalizado)

      const token = gerarTokenConvite()

      const expiresAt = new Date(Date.now() + VALIDADE_CONVITE_DIAS * 24 * 60 * 60 * 1000)

      const created = await repo.create({
        criadoPorId,
        email: emailNormalizado,
        expiresAt,
        nome: data.nome ? sanitizeString(data.nome) : null,
        tokenHash: hashTokenConvite(token),
      })

      if (!created) {
        throw new ConviteCreationError('Falha ao criar convite no banco')
      }

      return {
        ...created,
        token,
      }
    } catch (error) {
      if (error instanceof AppError) throw error
      throw this.throwCriarError(error)
    }
  }

  static async listarConvites(
    repo: ConviteRepoMethods = ConviteRepository,
  ): Promise<ConviteResponseDTO[]> {
    return await repo.findAll()
  }

  /**
   * Reenvia um convite pendente: rotaciona o token (invalida o link anterior)
   * e devolve o novo token para montar o link.
   */
  static async reenviarConvite(
    id: string,
    repo: ConviteRepoMethods = ConviteRepository,
  ): Promise<ConviteComTokenDTO> {
    try {
      const pendente = await repo.findPendingById(id)

      if (!pendente) {
        const convite = await repo.findById(id)

        if (!convite) {
          throw new ConviteNotFoundError()
        }

        if (convite.usado) {
          throw new ConviteJaUtilizadoError()
        }

        throw new ConviteExpiradoError()
      }

      const token = gerarTokenConvite()
      const atualizado = await repo.atualizarTokenHash(id, hashTokenConvite(token))

      if (!atualizado) {
        throw new ConviteCreationError('Falha ao reenviar convite no banco')
      }

      return {
        ...pendente,
        token,
      }
    } catch (error) {
      if (error instanceof AppError) throw error
      console.error('[ConviteService] reenviar error:', error)
      throw new ConviteCreationError()
    }
  }

  static async revogarConvite(
    id: string,
    repo: ConviteRepoMethods = ConviteRepository,
  ): Promise<void> {
    const deleted = await repo.delete(id)

    if (!deleted) {
      throw new ConviteNotFoundError()
    }
  }

  /**
   * Verifica se existe convite pendente para o e-mail (rota pública).
   * Retorna o e-mail convidado quando existe; null caso contrário.
   */
  static async verificarConvitePendente(
    email: string,
    repo: ConviteRepoMethods = ConviteRepository,
  ): Promise<null | { email: string }> {
    // Mesma normalização de criarConvite: os convites são gravados com o
    // e-mail em minúsculas — sem isso, uma consulta em maiúsculas (ou com
    // espaços) não encontraria um convite existente
    const emailNormalizado = email.toLowerCase().trim()
    const pendente = await repo.findByEmail(emailNormalizado)

    return pendente ? { email: pendente.email } : null
  }

  private static throwAceitarError(error: unknown): never {
    console.error('[ConviteService] aceitar error:', error)
    throw new ConviteInvalidError()
  }

  private static throwCriarError(error: unknown): never {
    console.error('[ConviteService] criar error:', error)
    throw new ConviteCreationError()
  }
}
