import type { InferInsertModel, InferSelectModel } from 'drizzle-orm'

import type { curso as cursoTable } from '@/database/schema'
import type { CursoResponseDTO } from '@/modules/curso/mappers'

import { matricula as matriculaTable } from '@/database/schema'

import { toCursoResponse } from '../curso/mappers'

export type MatriculaComCursoDTO = MatriculaResponseDTO & {
  curso: CursoResponseDTO
}
export type MatriculaInsertEntity = InferInsertModel<typeof matriculaTable>
export type MatriculaPublicEntity = MatriculaSelectEntity

export type MatriculaResponseDTO = {
  atividadeComplementar: null | string
  codigoMatricula: string
  createdAt: string
  cursoId: string
  dataIngresso: string
  dataProvavelConclusao: string
  estagio: null | string
  estudanteId: string
  id: string
  integralizacaoPorcentagemDisciplinas: number
  periodoAtual: number
  periodoEntrada: string
  situacao: string
  tcc: null | string
  ultimaModificacaoStatus: null | string
  updatedAt: string
}

export type MatriculaSelectEntity = InferSelectModel<typeof matriculaTable>

export const MATRICULA_SELECT_PUBLIC_FIELDS = {
  atividadeComplementar: matriculaTable.atividadeComplementar,
  codigoMatricula: matriculaTable.codigoMatricula,
  createdAt: matriculaTable.createdAt,
  cursoId: matriculaTable.cursoId,
  dataIngresso: matriculaTable.dataIngresso,
  dataProvavelConclusao: matriculaTable.dataProvavelConclusao,
  estagio: matriculaTable.estagio,
  estudanteId: matriculaTable.estudanteId,
  id: matriculaTable.id,
  integralizacaoPorcentagemDisciplinas: matriculaTable.integralizacaoPorcentagemDisciplinas,
  periodoAtual: matriculaTable.periodoAtual,
  periodoEntrada: matriculaTable.periodoEntrada,
  situacao: matriculaTable.situacao,
  tcc: matriculaTable.tcc,
  ultimaModificacaoStatus: matriculaTable.ultimaModificacaoStatus,
  updatedAt: matriculaTable.updatedAt,
} as const satisfies Record<keyof MatriculaPublicEntity, unknown>

export function toMatriculaComCursoResponse(
  raw: MatriculaPublicEntity & { curso: typeof cursoTable.$inferSelect },
): MatriculaComCursoDTO {
  return {
    ...toMatriculaResponse(raw),
    curso: toCursoResponse(raw.curso),
  }
}

export function toMatriculaResponse(raw: MatriculaPublicEntity): MatriculaResponseDTO {
  return {
    atividadeComplementar: raw.atividadeComplementar,
    codigoMatricula: raw.codigoMatricula,
    createdAt: raw.createdAt.toISOString(),
    cursoId: raw.cursoId,
    dataIngresso: raw.dataIngresso,
    dataProvavelConclusao: raw.dataProvavelConclusao,
    estagio: raw.estagio,
    estudanteId: raw.estudanteId,
    id: raw.id,
    integralizacaoPorcentagemDisciplinas: raw.integralizacaoPorcentagemDisciplinas ?? 0,
    periodoAtual: raw.periodoAtual,
    periodoEntrada: raw.periodoEntrada,
    situacao: raw.situacao,
    tcc: raw.tcc,
    ultimaModificacaoStatus: raw.ultimaModificacaoStatus?.toISOString() ?? null,
    updatedAt: raw.updatedAt.toISOString(),
  }
}
