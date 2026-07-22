import { notInArray } from 'drizzle-orm'

import { db } from '@/database/client'
import {
  calendario as calendarioTable,
  curso as cursoTable,
  estudante as estudanteTable,
  matricula as matriculaTable,
} from '@/database/schema'

import type { CursoSemMatriculaResult } from './dtos'

export abstract class ManutencaoRepository {
  /**
   * Retorna a quantidade de cursos que **possuem** matrículas vinculadas
   * (e portanto foram preservados na operação de delete).
   */
  static async countCursosComMatriculas(): Promise<number> {
    const rows = await db
      .select({ id: matriculaTable.cursoId })
      .from(matriculaTable)
      .groupBy(matriculaTable.cursoId)

    return rows.length
  }

  /**
   * Deleta **todos** os semestres do calendário acadêmico.
   */
  static async deleteAllCalendarios(): Promise<number> {
    const result = await db.delete(calendarioTable).returning()
    return result.length
  }

  /**
   * Deleta **todos** os registros de estudantes — matrículas
   * vinculadas são removidas em cascata (ON DELETE CASCADE).
   */
  static async deleteAllEstudantesEMatriculas(): Promise<number> {
    const result = await db.delete(estudanteTable).returning()
    return result.length
  }

  /**
   * Deleta todos os cursos que **não** possuem matrículas vinculadas
   * em uma única query atômica (subquery com NOT IN).
   * Cursos com matrículas ativas são preservados automaticamente.
   *
   * @returns Lista dos cursos que foram deletados.
   */
  static async deleteCursosSemMatriculas(): Promise<CursoSemMatriculaResult[]> {
    const cursosComMatriculas = db
      .select({ id: matriculaTable.cursoId })
      .from(matriculaTable)
      .groupBy(matriculaTable.cursoId)

    const deleted = await db
      .delete(cursoTable)
      .where(notInArray(cursoTable.id, cursosComMatriculas))
      .returning({ id: cursoTable.id, nome: cursoTable.nome })

    return deleted
  }
}
