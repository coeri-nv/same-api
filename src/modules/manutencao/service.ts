import { AppError } from '@/errors/AppError'
import { finishProcessing, tryStartProcessing } from '@/modules/health/processing'

import type { CursoSemMatriculaResult, ResetSistemaResult } from './dtos'

import {
  ManutencaoCalendariosFailedError,
  ManutencaoCursosFailedError,
  ManutencaoOperacaoConcorrenteError,
  ManutencaoResetSistemaFailedError,
} from './errors'
import { ManutencaoRepository } from './repository'

export interface ManutencaoRepoMethods {
  countCursosComMatriculas(): Promise<number>
  deleteAllCalendarios(): Promise<number>
  deleteCursosSemMatriculas(): Promise<CursoSemMatriculaResult[]>
  resetAllSistema(): Promise<ResetSistemaResult>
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
   * Reset completo do sistema: apaga TODOS os dados operacionais (frequências,
   * estágios, matrículas e estudantes) em uma única transação.
   *
   * Os cursos, calendários acadêmicos, usuários, sessões e convites são
   * preservados.
   * Durante toda a execução o
   * servidor marca o lock global de processamento (mesmo das importações);
   * se outra operação pesada estiver em andamento, o reset é abortado.
   */
  static async resetSistema(
    repo: ManutencaoRepoMethods = ManutencaoRepository,
  ): Promise<ResetSistemaResult> {
    if (!tryStartProcessing('Reset completo do sistema')) {
      throw new ManutencaoOperacaoConcorrenteError()
    }

    const startTime = Date.now()

    try {
      const resultado = await repo.resetAllSistema()

      console.log('[Manutencao] Reset do sistema executado:', resultado)

      return resultado
    } catch (error) {
      if (error instanceof AppError) throw error

      console.error('[ManutencaoService] resetSistema error:', error)
      throw new ManutencaoResetSistemaFailedError()
    } finally {
      finishProcessing()
      console.log(`[Manutencao] Reset do sistema finalizado (${Date.now() - startTime}ms)`)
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
}
