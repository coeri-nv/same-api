import type { InferInsertModel, InferSelectModel } from 'drizzle-orm'

import type {
  importReportError as importReportErrorTable,
  importReport as importReportTable,
} from '@/database/schema'

// ---------------------------------------------------------------------------
// Import Report
// ---------------------------------------------------------------------------

export type CreateImportReportDTO = Pick<ImportReportInsertEntity, 'filename'>
export type CreateImportReportErrorDTO = Pick<
  ImportReportErrorInsertEntity,
  'column' | 'error' | 'registration' | 'reportId' | 'rowNumber' | 'studentName' | 'value'
>

export type ImportReportErrorInsertEntity = InferInsertModel<typeof importReportErrorTable>

export type ImportReportErrorPublicEntity = InferSelectModel<typeof importReportErrorTable>

export type ImportReportErrorResponseDTO = Omit<ImportReportErrorPublicEntity, 'createdAt'> & {
  createdAt: string
}

// ---------------------------------------------------------------------------
// Import Report Error
// ---------------------------------------------------------------------------

export type ImportReportInsertEntity = InferInsertModel<typeof importReportTable>
export type ImportReportPublicEntity = InferSelectModel<typeof importReportTable>

export type ImportReportResponseDTO = Omit<
  ImportReportPublicEntity,
  'createdAt' | 'finishedAt' | 'startedAt' | 'updatedAt'
> & {
  createdAt: string
  finishedAt: null | string
  startedAt: string
  updatedAt: string
}

export type UpdateImportReportDTO = Partial<
  Pick<
    ImportReportInsertEntity,
    | 'durationMs'
    | 'errorMessage'
    | 'failedRows'
    | 'finishedAt'
    | 'processedRows'
    | 'status'
    | 'successRows'
    | 'totalRows'
  >
>

// ---------------------------------------------------------------------------
// XLSX row shape
// ---------------------------------------------------------------------------

export interface XLSXRow {
  [key: string]: string | undefined
  atividade_complementar?: string
  campus?: string
  celular?: string
  coordenacao?: string
  curso?: string
  data_de_ingresso?: string
  data_provavel_conclusao?: string
  email_institucional?: string
  estagio?: string
  integralizacao_porcentagem_disciplinas?: string
  matricula?: string
  matriz_de_vinculo?: string
  nome_estudante?: string
  nome_social?: string
  periodo_atual?: string
  periodo_entrada?: string
  polo?: string
  situacao?: string
  tcc?: string
  ultima_modificacao_status?: string
}

export const COLUNAS_OBRIGATORIAS = [
  'atividade_complementar',
  'campus',
  'celular',
  'coordenacao',
  'curso',
  'data_de_ingresso',
  'data_provavel_conclusao',
  'email_institucional',
  'estagio',
  'integralizacao_porcentagem_disciplinas',
  'matricula',
  'matriz_de_vinculo',
  'nome_estudante',
  'nome_social',
  'periodo_atual',
  'periodo_entrada',
  'polo',
  'situacao',
  'tcc',
  'ultima_modificacao_status',
] as const

export type StatusImportacao = 'failed' | 'processing' | 'success'
