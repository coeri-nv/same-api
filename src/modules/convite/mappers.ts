import type { InferInsertModel, InferSelectModel } from 'drizzle-orm'

import { convite as conviteTable } from '@/database/schema'

/** Mesmo convite, mas com o token cru — retornado apenas na criação. */
export type ConviteComTokenDTO = ConviteResponseDTO & { token: string }
export type ConviteInsertEntity = InferInsertModel<typeof conviteTable>

/** Resposta pública: nunca expõe o tokenHash. */
export type ConviteResponseDTO = Omit<
  ConviteSelectEntity,
  'createdAt' | 'expiresAt' | 'tokenHash' | 'updatedAt' | 'usadoEm'
> & {
  createdAt: string
  expiresAt: string
  updatedAt: string
  usadoEm: null | string
}

export type ConviteSelectEntity = InferSelectModel<typeof conviteTable>

export const CONVITE_SELECT_PUBLIC_FIELDS = {
  createdAt: conviteTable.createdAt,
  criadoPorId: conviteTable.criadoPorId,
  email: conviteTable.email,
  expiresAt: conviteTable.expiresAt,
  id: conviteTable.id,
  nome: conviteTable.nome,
  tokenHash: conviteTable.tokenHash,
  updatedAt: conviteTable.updatedAt,
  usado: conviteTable.usado,
  usadoEm: conviteTable.usadoEm,
} as const satisfies Record<keyof ConviteSelectEntity, unknown>

export function toConviteResponse(raw: ConviteSelectEntity): ConviteResponseDTO {
  return {
    createdAt: raw.createdAt.toISOString(),
    criadoPorId: raw.criadoPorId,
    email: raw.email,
    expiresAt: raw.expiresAt.toISOString(),
    id: raw.id,
    nome: raw.nome,
    updatedAt: raw.updatedAt.toISOString(),
    usado: raw.usado,
    usadoEm: raw.usadoEm ? raw.usadoEm.toISOString() : null,
  }
}

export function withToken(convite: ConviteResponseDTO, token: string): ConviteComTokenDTO {
  return {
    ...convite,
    token,
  }
}
