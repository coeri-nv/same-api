import type { EstagioInsertEntity } from '@/modules/estagio/mappers'

// A tabela `estagio` é autônoma: snapshot do relatório do sistema de origem,
// sem chaves estrangeiras. O `codigoExterno` (ID do relatório) é único e atua
// como chave de negócio — é validado para não haver duplicação via API.

export type CreateEstagioDTO = Pick<
  EstagioInsertEntity,
  | 'cargaHoraria'
  | 'codigoExterno'
  | 'convenio'
  | 'cursoCodigo'
  | 'cursoNome'
  | 'dataFechamento'
  | 'dataInicio'
  | 'dataPrevisaoEncerramento'
  | 'estudanteNome'
  | 'orientador'
  | 'planoAtividades'
  | 'situacao'
  | 'tipo'
>

export type UpdateEstagioDTO = Partial<CreateEstagioDTO>

export type { EstagioResponseDTO } from '@/modules/estagio/mappers'
