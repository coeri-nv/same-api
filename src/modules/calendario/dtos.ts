import type { CalendarioInsertEntity } from '@/modules/calendario/mappers'

export type CreateCalendarioDTO = Pick<
  CalendarioInsertEntity,
  'dataFim' | 'dataInicio' | 'semestre'
>

export type UpdateCalendarioDTO = Partial<CreateCalendarioDTO>

export type { CalendarioResponseDTO } from '@/modules/calendario/mappers'
