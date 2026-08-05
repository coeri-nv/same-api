import { asc, desc, eq } from 'drizzle-orm'

import { db } from '@/database/client'
import {
  importReportError as importReportErrorTable,
  importReport as importReportTable,
  matricula as matriculaTable,
} from '@/database/schema'
import { CommonValidators } from '@/validation/validators'

import type { ImportReportErrorResponseDTO, ImportReportResponseDTO } from './mappers'

import { toImportReportErrorResponse, toImportReportResponse } from './mappers'

// ---------------------------------------------------------------------------
// Tipos de retorno
// ---------------------------------------------------------------------------

export interface ImportReportWithErrorsResult {
  errors: ImportReportErrorResponseDTO[]
  report: ImportReportResponseDTO
}

// ---------------------------------------------------------------------------
// Repository
// ---------------------------------------------------------------------------

export abstract class ImportacaoFrequenciaRepository {
  static async findErrorsByReportId(reportId: string): Promise<ImportReportErrorResponseDTO[]> {
    CommonValidators.id(reportId)

    const errors = await db
      .select()
      .from(importReportErrorTable)
      .where(eq(importReportErrorTable.reportId, reportId))
      .orderBy(asc(importReportErrorTable.rowNumber))

    return errors.map(toImportReportErrorResponse)
  }

  static async findMatriculaByCodigo(codigo: string): Promise<null | {
    codigoMatricula: string
    cursoId: string
    estudanteId: string
    id: string
  }> {
    const [matricula] = await db
      .select({
        codigoMatricula: matriculaTable.codigoMatricula,
        cursoId: matriculaTable.cursoId,
        estudanteId: matriculaTable.estudanteId,
        id: matriculaTable.id,
      })
      .from(matriculaTable)
      .where(eq(matriculaTable.codigoMatricula, codigo.trim()))
      .limit(1)

    return matricula ?? null
  }

  static async findReportById(id: string): Promise<ImportReportResponseDTO | null> {
    CommonValidators.id(id)

    const [report] = await db.select().from(importReportTable).where(eq(importReportTable.id, id))

    return report ? toImportReportResponse(report) : null
  }

  static async findReports(): Promise<ImportReportResponseDTO[]> {
    const data = await db
      .select()
      .from(importReportTable)
      .orderBy(desc(importReportTable.createdAt))

    return data.map(toImportReportResponse)
  }

  static async findReportWithErrors(id: string): Promise<ImportReportWithErrorsResult | null> {
    CommonValidators.id(id)

    const report = await this.findReportById(id)

    if (!report) return null

    const errors = await db
      .select()
      .from(importReportErrorTable)
      .where(eq(importReportErrorTable.reportId, id))
      .orderBy(asc(importReportErrorTable.rowNumber))

    return {
      errors: errors.map(toImportReportErrorResponse),
      report,
    }
  }
}
