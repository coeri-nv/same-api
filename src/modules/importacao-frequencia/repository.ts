import { eq } from 'drizzle-orm'

import { db } from '@/database/client'
import { matricula as matriculaTable } from '@/database/schema'

// ---------------------------------------------------------------------------
// Repository
// ---------------------------------------------------------------------------

export abstract class ImportacaoFrequenciaRepository {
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
}
