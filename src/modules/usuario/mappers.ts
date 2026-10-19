import type { InferInsertModel, InferSelectModel } from 'drizzle-orm'

import { user as userTable } from '@/database/schema'

export type UsuarioInsertEntity = InferInsertModel<typeof userTable>
export type UsuarioPublicEntity = UsuarioSelectEntity

export type UsuarioResponseDTO = Omit<UsuarioPublicEntity, 'createdAt' | 'updatedAt'> & {
  createdAt: string
  updatedAt: string
}

export type UsuarioSelectEntity = InferSelectModel<typeof userTable>

export const USUARIO_SELECT_PUBLIC_FIELDS = {
  createdAt: userTable.createdAt,
  email: userTable.email,
  emailVerified: userTable.emailVerified,
  id: userTable.id,
  image: userTable.image,
  name: userTable.name,
  role: userTable.role,
  updatedAt: userTable.updatedAt,
} as const satisfies Record<keyof UsuarioPublicEntity, unknown>

export function toUsuarioResponse(raw: UsuarioPublicEntity): UsuarioResponseDTO {
  return {
    createdAt: raw.createdAt.toISOString(),
    email: raw.email,
    emailVerified: raw.emailVerified,
    id: raw.id,
    image: raw.image,
    name: raw.name,
    role: raw.role,
    updatedAt: raw.updatedAt.toISOString(),
  }
}
