import type { InferInsertModel, InferSelectModel } from 'drizzle-orm'

import type { MatriculaComCursoDTO } from '@/modules/matricula/mappers'

import { estudante as estudanteTable } from '@/database/schema'

export type EstudanteComMatriculasDTO = EstudanteResponseDTO & {
  matriculas: MatriculaComCursoDTO[]
}
export type EstudanteInsertEntity = InferInsertModel<typeof estudanteTable>
export type EstudantePublicEntity = EstudanteSelectEntity

export type EstudanteResponseDTO = Omit<EstudantePublicEntity, 'createdAt' | 'updatedAt'> & {
  createdAt: string
  updatedAt: string
}

export type EstudanteSelectEntity = InferSelectModel<typeof estudanteTable>

export const ESTUDANTE_SELECT_PUBLIC_FIELDS = {
  celular: estudanteTable.celular,
  createdAt: estudanteTable.createdAt,
  email: estudanteTable.email,
  id: estudanteTable.id,
  nome: estudanteTable.nome,
  nomeSocial: estudanteTable.nomeSocial,
  updatedAt: estudanteTable.updatedAt,
} as const satisfies Record<keyof EstudantePublicEntity, unknown>

export function toEstudanteResponse(raw: EstudantePublicEntity): EstudanteResponseDTO {
  return {
    celular: raw.celular,
    createdAt: raw.createdAt.toISOString(),
    email: raw.email,
    id: raw.id,
    nome: raw.nome,
    nomeSocial: raw.nomeSocial,
    updatedAt: raw.updatedAt.toISOString(),
  }
}

export function withMatriculas(
  estudante: EstudanteResponseDTO,
  matriculas: MatriculaComCursoDTO[],
): EstudanteComMatriculasDTO {
  return {
    ...estudante,
    matriculas,
  }
}
