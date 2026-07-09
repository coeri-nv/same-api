import type { CursoInsertEntity } from '@/modules/curso/mappers'

export type CreateCursoDTO = Pick<
  CursoInsertEntity,
  'matrizVinculo' | 'nome' | 'prazoIntegralizacaoSemestres' | 'prazoLimiteIntegralizacaoSemestres'
>

export type UpdateCursoDTO = Partial<CreateCursoDTO>

export type { CursoResponseDTO } from '@/modules/curso/mappers'
