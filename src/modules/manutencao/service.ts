import { AppError } from '@/errors/AppError'

import type { CursoSemMatriculaResult } from './dtos'

import {
  ManutencaoCalendariosFailedError,
  ManutencaoCursosFailedError,
  ManutencaoEstudantesFailedError,
} from './errors'
import { ManutencaoRepository } from './repository'

export interface ManutencaoRepoMethods {
  countCursosComMatriculas(): Promise<number>
  deleteAllCalendarios(): Promise<number>
  deleteAllEstudantesEMatriculas(): Promise<number>
  deleteCursosSemMatriculas(): Promise<CursoSemMatriculaResult[]>
}

export abstract class ManutencaoService {
  /**
   * Apaga **todos** os semestres do calendário acadêmico.
   */
  static async deleteAllCalendarios(
    repo: ManutencaoRepoMethods = ManutencaoRepository,
  ): Promise<{ totalDeletados: number }> {
    try {
      const total = await repo.deleteAllCalendarios()

      return { totalDeletados: total }
    } catch (error) {
      if (error instanceof AppError) throw error
      throw this.throwCalendariosError(error)
    }
  }

  /**
   * Apaga todos os cursos que **não** possuem matrículas vinculadas.
   *
   * @returns Dados dos cursos deletados e quantos foram preservados.
   */
  static async deleteAllCursos(repo: ManutencaoRepoMethods = ManutencaoRepository): Promise<{
    cursosDeletados: CursoSemMatriculaResult[]
    totalCursosComMatriculas: number
    totalDeletados: number
  }> {
    try {
      const [deletados, totalCursosComMatriculas] = await Promise.all([
        repo.deleteCursosSemMatriculas(),
        repo.countCursosComMatriculas(),
      ])

      return {
        cursosDeletados: deletados,
        totalCursosComMatriculas,
        totalDeletados: deletados.length,
      }
    } catch (error) {
      if (error instanceof AppError) throw error
      throw this.throwCursosError(error)
    }
  }

  /**
   * Apaga **todos** os registros de estudantes e suas matrículas.
   */
  static async deleteAllEstudantesEMatriculas(
    repo: ManutencaoRepoMethods = ManutencaoRepository,
  ): Promise<{ totalDeletados: number }> {
    try {
      const total = await repo.deleteAllEstudantesEMatriculas()

      return { totalDeletados: total }
    } catch (error) {
      if (error instanceof AppError) throw error
      throw this.throwEstudantesError(error)
    }
  }

  private static throwCalendariosError(error: unknown): never {
    console.error('[ManutencaoService] deleteAllCalendarios error:', error)
    throw new ManutencaoCalendariosFailedError()
  }

  private static throwCursosError(error: unknown): never {
    console.error('[ManutencaoService] deleteAllCursos error:', error)
    throw new ManutencaoCursosFailedError()
  }

  private static throwEstudantesError(error: unknown): never {
    console.error('[ManutencaoService] deleteAllEstudantesEMatriculas error:', error)
    throw new ManutencaoEstudantesFailedError()
  }
}
