import type { InferInsertModel, InferSelectModel } from 'drizzle-orm'

import { curso as cursoTable } from '@/database/schema'

export type CursoInsertEntity = InferInsertModel<typeof cursoTable>
export type CursoPublicEntity = CursoSelectEntity
export type CursoResponseDTO = Omit<CursoPublicEntity, 'createdAt' | 'updatedAt'> & {
  createdAt: string
  updatedAt: string
}

export type CursoSelectEntity = InferSelectModel<typeof cursoTable>

export const CURSO_SELECT_PUBLIC_FIELDS = {
  createdAt: cursoTable.createdAt,
  id: cursoTable.id,
  matrizVinculo: cursoTable.matrizVinculo,
  nome: cursoTable.nome,
  prazoIntegralizacaoSemestres: cursoTable.prazoIntegralizacaoSemestres,
  prazoLimiteIntegralizacaoSemestres: cursoTable.prazoLimiteIntegralizacaoSemestres,
  updatedAt: cursoTable.updatedAt,
} as const satisfies Record<keyof CursoPublicEntity, unknown>

export function toCursoResponse(raw: CursoPublicEntity): CursoResponseDTO {
  return {
    createdAt: raw.createdAt.toISOString(),
    id: raw.id,
    matrizVinculo: raw.matrizVinculo,
    nome: raw.nome,
    prazoIntegralizacaoSemestres: raw.prazoIntegralizacaoSemestres,
    prazoLimiteIntegralizacaoSemestres: raw.prazoLimiteIntegralizacaoSemestres,
    updatedAt: raw.updatedAt.toISOString(),
  }
}
