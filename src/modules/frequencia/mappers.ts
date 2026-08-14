import type { InferInsertModel, InferSelectModel } from 'drizzle-orm'

import type { estudante as estudanteTable, matricula as matriculaTable } from '@/database/schema'

import { frequencia as frequenciaTable } from '@/database/schema'

export type FrequenciaComEstudanteDTO = FrequenciaResponseDTO & {
  estudante: FrequenciaEstudanteDTO
}

/** Dados enxutos do estudante embutidos na resposta de frequências. */
export type FrequenciaEstudanteDTO = {
  codigoMatricula: string
  id: string
  nome: string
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
  raw: FrequenciaPublicEntity & {
    estudante: Pick<typeof estudanteTable.$inferSelect, 'id' | 'nome'>
    matricula: Pick<typeof matriculaTable.$inferSelect, 'codigoMatricula'>
  },
): FrequenciaComEstudanteDTO {
  return {
    ...toFrequenciaResponse(raw),
    estudante: {
      codigoMatricula: raw.matricula.codigoMatricula,
      id: raw.estudante.id,
      nome: raw.estudante.nome,
    },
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
