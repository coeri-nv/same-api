import { notInArray } from 'drizzle-orm'

import { db } from '@/database/client'
import {
  calendario as calendarioTable,
  curso as cursoTable,
  estagio as estagioTable,
  estudante as estudanteTable,
  frequencia as frequenciaTable,
  matricula as matriculaTable,
} from '@/database/schema'

import type { CursoSemMatriculaResult, ResetSistemaResult } from './dtos'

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

  /**
   * Apaga TODOS os dados operacionais em uma única transação: frequências,
   * estágios, matrículas, estudantes, cursos e calendários (nesta ordem,
   * respeitando as FKs). Tabelas de autenticação (user, session, account,
   * verification) e de convites NÃO são tocadas — se qualquer delete falhar,
   * a transação inteira é revertida.
   */
  static resetAllSistema(): Promise<ResetSistemaResult> {
    return db.transaction(async (tx) => {
      const frequencias = await tx.delete(frequenciaTable).returning({ id: frequenciaTable.id })
      const estagios = await tx.delete(estagioTable).returning({ id: estagioTable.id })
      const matriculas = await tx.delete(matriculaTable).returning({ id: matriculaTable.id })
      const estudantes = await tx.delete(estudanteTable).returning({ id: estudanteTable.id })
      const cursos = await tx.delete(cursoTable).returning({ id: cursoTable.id })
      const calendarios = await tx.delete(calendarioTable).returning({ id: calendarioTable.id })

      return {
        totalCalendarios: calendarios.length,
        totalCursos: cursos.length,
        totalEstagios: estagios.length,
        totalEstudantes: estudantes.length,
        totalFrequencias: frequencias.length,
        totalMatriculas: matriculas.length,
      }
    })
  }
}
