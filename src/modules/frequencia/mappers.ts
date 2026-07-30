import type { InferInsertModel, InferSelectModel } from 'drizzle-orm'

import type { estudante as estudanteTable } from '@/database/schema'
import type { EstudanteResponseDTO } from '@/modules/estudante/mappers'

import { frequencia as frequenciaTable } from '@/database/schema'

import { toEstudanteResponse } from '../estudante/mappers'

export type FrequenciaComEstudanteDTO = FrequenciaResponseDTO & {
  estudante: EstudanteResponseDTO
}
export type FrequenciaInsertEntity = InferInsertModel<typeof frequenciaTable>

export type FrequenciaPublicEntity = FrequenciaSelectEntity

/** @deprecated Use FrequenciaComEstudanteDTO para respostas com estudante incluso */
export type FrequenciaResponseDTO = {
  aulasPeriodo: number
  classe: null | string
  createdAt: string
  cursoId: string
  emailInstitucional: null | string
  estudanteId: string
  faltas: number
  id: string
  matriculaId: string
  percentualFaltasNoPeriodo: null | number
  percentualFaltasTotal: null | number
  professor: string
  quantidadeAulas: null | number
  situacaoUC: string
  unidadeCurricular: string
  updatedAt: string
}

export type FrequenciaSelectEntity = InferSelectModel<typeof frequenciaTable>

export const FREQUENCIA_SELECT_PUBLIC_FIELDS = {
  aulasPeriodo: frequenciaTable.aulasPeriodo,
  classe: frequenciaTable.classe,
  createdAt: frequenciaTable.createdAt,
  cursoId: frequenciaTable.cursoId,
  emailInstitucional: frequenciaTable.emailInstitucional,
  estudanteId: frequenciaTable.estudanteId,
  faltas: frequenciaTable.faltas,
  id: frequenciaTable.id,
  matriculaId: frequenciaTable.matriculaId,
  percentualFaltasNoPeriodo: frequenciaTable.percentualFaltasNoPeriodo,
  percentualFaltasTotal: frequenciaTable.percentualFaltasTotal,
  professor: frequenciaTable.professor,
  quantidadeAulas: frequenciaTable.quantidadeAulas,
  situacaoUC: frequenciaTable.situacaoUC,
  unidadeCurricular: frequenciaTable.unidadeCurricular,
  updatedAt: frequenciaTable.updatedAt,
} as const satisfies Record<keyof FrequenciaPublicEntity, unknown>

export function toFrequenciaComEstudanteResponse(
  raw: FrequenciaPublicEntity & { estudante: typeof estudanteTable.$inferSelect },
): FrequenciaComEstudanteDTO {
  return {
    ...toFrequenciaResponse(raw),
    estudante: toEstudanteResponse(raw.estudante),
  }
}

export function toFrequenciaResponse(raw: FrequenciaPublicEntity): FrequenciaResponseDTO {
  return {
    aulasPeriodo: raw.aulasPeriodo,
    classe: raw.classe,
    createdAt: raw.createdAt.toISOString(),
    cursoId: raw.cursoId,
    emailInstitucional: raw.emailInstitucional,
    estudanteId: raw.estudanteId,
    faltas: raw.faltas,
    id: raw.id,
    matriculaId: raw.matriculaId,
    percentualFaltasNoPeriodo: raw.percentualFaltasNoPeriodo,
    percentualFaltasTotal: raw.percentualFaltasTotal,
    professor: raw.professor,
    quantidadeAulas: raw.quantidadeAulas,
    situacaoUC: raw.situacaoUC,
    unidadeCurricular: raw.unidadeCurricular,
    updatedAt: raw.updatedAt.toISOString(),
  }
}
