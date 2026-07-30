import type { InferSelectModel } from 'drizzle-orm'

import type {
  importReportError as importReportErrorTable,
  importReport as importReportTable,
} from '@/database/schema'

// ---------------------------------------------------------------------------
// Import Report
// ---------------------------------------------------------------------------

export type ImportReportErrorPublicEntity = InferSelectModel<typeof importReportErrorTable>

export type ImportReportErrorResponseDTO = Omit<ImportReportErrorPublicEntity, 'createdAt'> & {
  createdAt: string
}

export type ImportReportPublicEntity = InferSelectModel<typeof importReportTable>

// ---------------------------------------------------------------------------
// Import Report Error
// ---------------------------------------------------------------------------

export type ImportReportResponseDTO = Omit<
  ImportReportPublicEntity,
  'createdAt' | 'finishedAt' | 'startedAt' | 'updatedAt'
> & {
  createdAt: string
  finishedAt: null | string
  startedAt: string
  updatedAt: string
}

export function toImportReportErrorResponse(
  raw: ImportReportErrorPublicEntity,
): ImportReportErrorResponseDTO {
  return {
    column: raw.column,
    createdAt: raw.createdAt.toISOString(),
    error: raw.error,
    id: raw.id,
    registration: raw.registration,
    reportId: raw.reportId,
    rowNumber: raw.rowNumber,
    studentName: raw.studentName,
    value: raw.value,
  }
}

export function toImportReportResponse(raw: ImportReportPublicEntity): ImportReportResponseDTO {
  return {
    createdAt: raw.createdAt.toISOString(),
    durationMs: raw.durationMs,
    errorMessage: raw.errorMessage,
    failedRows: raw.failedRows,
    filename: raw.filename,
    finishedAt: raw.finishedAt?.toISOString() ?? null,
    id: raw.id,
    processedRows: raw.processedRows,
    startedAt: raw.startedAt.toISOString(),
    status: raw.status,
    successRows: raw.successRows,
    totalRows: raw.totalRows,
    updatedAt: raw.updatedAt.toISOString(),
  }
}
