import { and, asc, desc, eq, ilike } from 'drizzle-orm'

import { db } from '@/database/client'
import {
  curso as cursoTable,
  estudante as estudanteTable,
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

export interface ImportReferenceIds {
  cursoId: string
  estudanteId: string
  matriculaId: string
}

export interface ImportReportWithErrorsResult {
  errors: ImportReportErrorResponseDTO[]
  report: ImportReportResponseDTO
}

// ---------------------------------------------------------------------------
// Repository
// ---------------------------------------------------------------------------

export abstract class ImportacaoFrequenciaRepository {
  static async findCursoByNome(nome: string): Promise<null | { id: string; nome: string }> {
    const [curso] = await db
      .select({ id: cursoTable.id, nome: cursoTable.nome })
      .from(cursoTable)
      .where(ilike(cursoTable.nome, nome.trim()))
      .limit(1)

    return curso ?? null
  }

  static async findErrorsByReportId(reportId: string): Promise<ImportReportErrorResponseDTO[]> {
    CommonValidators.id(reportId)

    const errors = await db
      .select()
      .from(importReportErrorTable)
      .where(eq(importReportErrorTable.reportId, reportId))
      .orderBy(asc(importReportErrorTable.rowNumber))

    return errors.map(toImportReportErrorResponse)
  }

  static async findEstudanteByEmail(email: string): Promise<null | { id: string; nome: string }> {
    const [estudante] = await db
      .select({ id: estudanteTable.id, nome: estudanteTable.nome })
      .from(estudanteTable)
      .where(eq(estudanteTable.email, email.toLowerCase().trim()))
      .limit(1)

    return estudante ?? null
  }

  static async findEstudanteByNome(nome: string): Promise<null | { id: string; nome: string }> {
    const [estudante] = await db
      .select({ id: estudanteTable.id, nome: estudanteTable.nome })
      .from(estudanteTable)
      .where(ilike(estudanteTable.nome, nome.trim()))
      .limit(1)

    return estudante ?? null
  }

  static async findMatriculaByCodigo(
    codigo: string,
  ): Promise<null | { codigoMatricula: string; cursoId: string; id: string }> {
    const [matricula] = await db
      .select({
        codigoMatricula: matriculaTable.codigoMatricula,
        cursoId: matriculaTable.cursoId,
        id: matriculaTable.id,
      })
      .from(matriculaTable)
      .where(eq(matriculaTable.codigoMatricula, codigo.trim()))
      .limit(1)

    return matricula ?? null
  }

  static async findMatriculaByEstudanteAndCurso(
    estudanteId: string,
    cursoId: string,
  ): Promise<null | {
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
      .where(and(eq(matriculaTable.estudanteId, estudanteId), eq(matriculaTable.cursoId, cursoId)))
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
