import type { InferInsertModel, InferSelectModel } from 'drizzle-orm'

import { estagio as estagioTable } from '@/database/schema'

export type EstagioInsertEntity = InferInsertModel<typeof estagioTable>

export type EstagioPublicEntity = EstagioSelectEntity

export type EstagioResponseDTO = {
  cargaHoraria: null | number
  codigoExterno: number
  convenio: null | string
  createdAt: string
  cursoCodigo: null | string
  cursoNome: null | string
  dataFechamento: null | string
  dataInicio: string
  dataPrevisaoEncerramento: null | string
  estudanteNome: null | string
  id: string
  orientador: null | string
  planoAtividades: boolean | null
  situacao: string
  tipo: string
  updatedAt: string
}

export type EstagioSelectEntity = InferSelectModel<typeof estagioTable>

export const ESTAGIO_SELECT_PUBLIC_FIELDS = {
  cargaHoraria: estagioTable.cargaHoraria,
  codigoExterno: estagioTable.codigoExterno,
  convenio: estagioTable.convenio,
  createdAt: estagioTable.createdAt,
  cursoCodigo: estagioTable.cursoCodigo,
  cursoNome: estagioTable.cursoNome,
  dataFechamento: estagioTable.dataFechamento,
  dataInicio: estagioTable.dataInicio,
  dataPrevisaoEncerramento: estagioTable.dataPrevisaoEncerramento,
  estudanteNome: estagioTable.estudanteNome,
  id: estagioTable.id,
  orientador: estagioTable.orientador,
  planoAtividades: estagioTable.planoAtividades,
  situacao: estagioTable.situacao,
  tipo: estagioTable.tipo,
  updatedAt: estagioTable.updatedAt,
} as const satisfies Record<keyof EstagioPublicEntity, unknown>

export function toEstagioResponse(raw: EstagioPublicEntity): EstagioResponseDTO {
  return {
    cargaHoraria: raw.cargaHoraria,
    codigoExterno: raw.codigoExterno,
    convenio: raw.convenio,
    createdAt: raw.createdAt.toISOString(),
    cursoCodigo: raw.cursoCodigo,
    cursoNome: raw.cursoNome,
    dataFechamento: raw.dataFechamento,
    dataInicio: raw.dataInicio,
    dataPrevisaoEncerramento: raw.dataPrevisaoEncerramento,
    estudanteNome: raw.estudanteNome,
    id: raw.id,
    orientador: raw.orientador,
    planoAtividades: raw.planoAtividades,
    situacao: raw.situacao,
    tipo: raw.tipo,
    updatedAt: raw.updatedAt.toISOString(),
  }
}
