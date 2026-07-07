import type { MatriculaInsertEntity } from '@/modules/matricula/mappers'

export type CreateMatriculaDTO = Pick<
  MatriculaInsertEntity,
  | 'atividadeComplementar'
  | 'codigoMatricula'
  | 'cursoId'
  | 'dataIngresso'
  | 'dataProvavelConclusao'
  | 'estagio'
  | 'estudanteId'
  | 'integralizacaoPorcentagemDisciplinas'
  | 'periodoAtual'
  | 'periodoEntrada'
  | 'situacao'
  | 'tcc'
>

export type UpdateMatriculaDTO = Partial<CreateMatriculaDTO>

export type { MatriculaResponseDTO } from '@/modules/matricula/mappers'
