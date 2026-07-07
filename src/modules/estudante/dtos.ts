import type { EstudanteInsertEntity } from '@/modules/estudante/mappers'

export type CreateEstudanteDTO = Pick<
  EstudanteInsertEntity,
  'celular' | 'email' | 'nome' | 'nomeSocial'
>

export type UpdateEstudanteDTO = Partial<CreateEstudanteDTO>

export type { EstudanteComMatriculasDTO, EstudanteResponseDTO } from '@/modules/estudante/mappers'
