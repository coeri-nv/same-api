import { and, eq, ne } from 'drizzle-orm'
import { randomUUID } from 'node:crypto'

import { db } from '@/database/client'
import {
  account as accountTable,
  session as sessionTable,
  user as userTable,
} from '@/database/schema'
import { CommonValidators } from '@/validation/validators'

import type { CreateUsuarioDTO, UpdateUsuarioDTO, UsuarioResponseDTO } from './dtos'

import { toUsuarioResponse, USUARIO_SELECT_PUBLIC_FIELDS } from './mappers'

export interface CreateUsuarioRepoInput extends Omit<CreateUsuarioDTO, 'password'> {
  passwordHash: string
}

export abstract class UsuarioRepository {
  static async create(data: CreateUsuarioRepoInput): Promise<null | UsuarioResponseDTO> {
    CommonValidators.email(data.email)

    const userId = randomUUID()

    const [created] = await db.transaction(async (tx) => {
      const [user] = await tx
        .insert(userTable)
        .values({
          email: data.email,
          emailVerified: true,
          id: userId,
          image: data.image,
          name: data.name,
          role: data.role,
        })
        .returning(USUARIO_SELECT_PUBLIC_FIELDS)

      // Conta do provedor 'credential' — mesmo formato do script auth:criar-admin
      await tx.insert(accountTable).values({
        accountId: userId,
        id: randomUUID(),
        password: data.passwordHash,
        providerId: 'credential',
        userId,
      })

      return [user]
    })

    return created ? toUsuarioResponse(created) : null
  }

  static async delete(id: string): Promise<boolean> {
    CommonValidators.id(id)

    const result = await db.delete(userTable).where(eq(userTable.id, id)).returning()

    return result.length > 0
  }

  static async findAll(): Promise<UsuarioResponseDTO[]> {
    const result = await db.query.user.findMany({
      orderBy: (user, { asc }) => [asc(user.name)],
    })

    return result.map(toUsuarioResponse)
  }

  static async findByEmail(email: string): Promise<null | UsuarioResponseDTO> {
    CommonValidators.email(email)

    const [usuario] = await db
      .select(USUARIO_SELECT_PUBLIC_FIELDS)
      .from(userTable)
      .where(eq(userTable.email, email))

    return usuario ? toUsuarioResponse(usuario) : null
  }

  static async findById(id: string): Promise<null | UsuarioResponseDTO> {
    CommonValidators.id(id)

    const [usuario] = await db
      .select(USUARIO_SELECT_PUBLIC_FIELDS)
      .from(userTable)
      .where(eq(userTable.id, id))

    return usuario ? toUsuarioResponse(usuario) : null
  }

  /** Conta credential (senha) do usuário — usada para verificar a senha atual. */
  static async findCredentialAccount(userId: string): Promise<null | { password: null | string }> {
    const [account] = await db
      .select({ password: accountTable.password })
      .from(accountTable)
      .where(and(eq(accountTable.userId, userId), eq(accountTable.providerId, 'credential')))

    return account ?? null
  }

  /** Revoga todas as sessões do usuário, exceto a sessão atual (token). */
  static async revokeSessionsExcept(userId: string, currentToken: string): Promise<void> {
    await db
      .delete(sessionTable)
      .where(and(eq(sessionTable.userId, userId), ne(sessionTable.token, currentToken)))
  }

  static async update(id: string, data: UpdateUsuarioDTO): Promise<null | UsuarioResponseDTO> {
    CommonValidators.id(id)

    const hasUpdatableField = Object.keys(data).some(
      (key) => data[key as keyof typeof data] !== undefined,
    )

    if (!hasUpdatableField) {
      return null
    }

    const [updated] = await db
      .update(userTable)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(userTable.id, id))
      .returning(USUARIO_SELECT_PUBLIC_FIELDS)

    return updated ? toUsuarioResponse(updated) : null
  }

  static async updateCredentialPassword(userId: string, passwordHash: string): Promise<void> {
    await db
      .update(accountTable)
      .set({ password: passwordHash, updatedAt: new Date() })
      .where(and(eq(accountTable.userId, userId), eq(accountTable.providerId, 'credential')))
  }
}
