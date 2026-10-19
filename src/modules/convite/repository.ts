import { and, desc, eq, gt } from 'drizzle-orm'
import { randomUUID } from 'node:crypto'

import { db } from '@/database/client'
import {
  account as accountTable,
  convite as conviteTable,
  user as userTable,
} from '@/database/schema'
import { UsuarioEmailConflictError } from '@/modules/usuario/errors'
import { CommonValidators } from '@/validation/validators'

import type { ConviteResponseDTO } from './dtos'

import { CONVITE_SELECT_PUBLIC_FIELDS, toConviteResponse } from './mappers'

export interface ConviteAceitoDTO {
  email: string
  nome: string
}

export interface CreateConviteRepoInput {
  criadoPorId: string
  email: string
  expiresAt: Date
  nome: null | string
  tokenHash: string
}

export abstract class ConviteRepository {
  static async aceitar(data: {
    nome: string
    passwordHash: string
    tokenHash: string
  }): Promise<ConviteAceitoDTO | null> {
    const resultado = await db.transaction(async (tx) => {
      // 1. Reivindica o convite atomicamente: só avança se ainda não usado e
      //    não expirado — duas requisições concorrentes com o mesmo token não
      //    podem aceitar o mesmo convite.
      const [convite] = await tx
        .update(conviteTable)
        .set({
          updatedAt: new Date(),
          usado: true,
          usadoEm: new Date(),
        })
        .where(
          and(
            eq(conviteTable.tokenHash, data.tokenHash),
            eq(conviteTable.usado, false),
            gt(conviteTable.expiresAt, new Date()),
          ),
        )
        .returning({
          email: conviteTable.email,
          id: conviteTable.id,
          nome: conviteTable.nome,
        })

      if (!convite) return null

      // 2. O e-mail do convite não pode já pertencer a um usuário
      const [existingUser] = await tx
        .select({ id: userTable.id })
        .from(userTable)
        .where(eq(userTable.email, convite.email))

      if (existingUser) {
        throw new UsuarioEmailConflictError()
      }

      // 3. Cria o usuário + conta credential (mesmo formato do auth:criar-admin)
      const userId = randomUUID()

      await tx.insert(userTable).values({
        email: convite.email,
        emailVerified: true,
        id: userId,
        name: data.nome,
        role: 'admin',
      })

      await tx.insert(accountTable).values({
        accountId: userId,
        id: randomUUID(),
        password: data.passwordHash,
        providerId: 'credential',
        userId,
      })

      return {
        email: convite.email,
        nome: data.nome,
      }
    })

    return resultado
  }

  /** Rotaciona o hash do token de um convite (reenvio). */
  static async atualizarTokenHash(id: string, tokenHash: string): Promise<boolean> {
    const result = await db
      .update(conviteTable)
      .set({ tokenHash, updatedAt: new Date() })
      .where(eq(conviteTable.id, id))
      .returning({ id: conviteTable.id })

    return result.length > 0
  }

  static async create(data: CreateConviteRepoInput): Promise<ConviteResponseDTO | null> {
    CommonValidators.email(data.email)

    const [created] = await db
      .insert(conviteTable)
      .values(data)
      .returning(CONVITE_SELECT_PUBLIC_FIELDS)

    return created ? toConviteResponse(created) : null
  }

  static async delete(id: string): Promise<boolean> {
    CommonValidators.id(id)

    const result = await db.delete(conviteTable).where(eq(conviteTable.id, id)).returning()

    return result.length > 0
  }

  /**
   * Remove todos os convites do e-mail (revoga links anteriores de convites
   * usados/expirados antes de emitir um novo convite para o mesmo e-mail).
   */
  static async deleteByEmail(email: string): Promise<number> {
    CommonValidators.email(email)

    const result = await db
      .delete(conviteTable)
      .where(eq(conviteTable.email, email))
      .returning({ id: conviteTable.id })

    return result.length
  }

  static async findAll(): Promise<ConviteResponseDTO[]> {
    const result = await db
      .select(CONVITE_SELECT_PUBLIC_FIELDS)
      .from(conviteTable)
      .orderBy(desc(conviteTable.createdAt))

    return result.map(toConviteResponse)
  }

  /** Busca convite pendente (não usado e não expirado) para o e-mail. */
  static async findByEmail(email: string): Promise<ConviteResponseDTO | null> {
    CommonValidators.email(email)

    const [convite] = await db
      .select(CONVITE_SELECT_PUBLIC_FIELDS)
      .from(conviteTable)
      .where(
        and(
          eq(conviteTable.email, email),
          eq(conviteTable.usado, false),
          gt(conviteTable.expiresAt, new Date()),
        ),
      )

    return convite ? toConviteResponse(convite) : null
  }

  static async findById(id: string): Promise<ConviteResponseDTO | null> {
    CommonValidators.id(id)

    const [convite] = await db
      .select(CONVITE_SELECT_PUBLIC_FIELDS)
      .from(conviteTable)
      .where(eq(conviteTable.id, id))

    return convite ? toConviteResponse(convite) : null
  }

  /** Busca convite pendente (não usado e não expirado) pelo ID. */
  static async findPendingById(id: string): Promise<ConviteResponseDTO | null> {
    CommonValidators.id(id)

    const [convite] = await db
      .select(CONVITE_SELECT_PUBLIC_FIELDS)
      .from(conviteTable)
      .where(
        and(
          eq(conviteTable.id, id),
          eq(conviteTable.usado, false),
          gt(conviteTable.expiresAt, new Date()),
        ),
      )

    return convite ? toConviteResponse(convite) : null
  }

  /** Verifica se o e-mail já pertence a um usuário do sistema. */
  static async findUserByEmail(email: string): Promise<boolean> {
    CommonValidators.email(email)

    const [usuario] = await db
      .select({ id: userTable.id })
      .from(userTable)
      .where(eq(userTable.email, email))

    return usuario !== undefined
  }
}
