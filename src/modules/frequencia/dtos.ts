import type { FrequenciaInsertEntity } from '@/modules/frequencia/mappers'

export type CreateFrequenciaDTO = Pick<
  FrequenciaInsertEntity,
  | 'aulasPeriodo'
  | 'classe'
  | 'cursoId'
  | 'emailInstitucional'
  | 'estudanteId'
  | 'faltas'
  | 'matriculaId'
  | 'percentualFaltasNoPeriodo'
  | 'percentualFaltasTotal'
  | 'professor'
  | 'quantidadeAulas'
  | 'situacaoUC'
  | 'unidadeCurricular'
>

export type UpdateFrequenciaDTO = Partial<CreateFrequenciaDTO>

export type { FrequenciaComEstudanteDTO, FrequenciaResponseDTO } from '@/modules/frequencia/mappers'
