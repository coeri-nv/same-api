import type { InferInsertModel, InferSelectModel } from 'drizzle-orm'

import { calendario as calendarioTable } from '@/database/schema'

export type CalendarioInsertEntity = InferInsertModel<typeof calendarioTable>
export type CalendarioPublicEntity = CalendarioSelectEntity
export type CalendarioResponseDTO = Omit<CalendarioPublicEntity, 'createdAt' | 'updatedAt'> & {
  createdAt: string
  updatedAt: string
}

export type CalendarioSelectEntity = InferSelectModel<typeof calendarioTable>

export const CALENDARIO_SELECT_PUBLIC_FIELDS = {
  createdAt: calendarioTable.createdAt,
  dataFim: calendarioTable.dataFim,
  dataInicio: calendarioTable.dataInicio,
  id: calendarioTable.id,
  semestre: calendarioTable.semestre,
  updatedAt: calendarioTable.updatedAt,
} as const satisfies Record<keyof CalendarioPublicEntity, unknown>

export function toCalendarioResponse(raw: CalendarioPublicEntity): CalendarioResponseDTO {
  return {
    createdAt: raw.createdAt.toISOString(),
    dataFim: raw.dataFim,
    dataInicio: raw.dataInicio,
    id: raw.id,
    semestre: raw.semestre,
    updatedAt: raw.updatedAt.toISOString(),
  }
}
