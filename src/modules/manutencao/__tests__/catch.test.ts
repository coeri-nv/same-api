import { describe, expect, it, mock } from 'bun:test'

import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'
import { silenciarConsole } from '@/test-utils/silence-console'

import type { CursoSemMatriculaResult, ResetSistemaResult } from '../dtos'

import {
  ManutencaoCalendariosFailedError,
  ManutencaoCursosFailedError,
  ManutencaoResetSistemaFailedError,
} from '../errors'

silenciarConsole()

const mockDeleteAllCalendarios = mock<() => Promise<number>>()
const mockDeleteCursosSemMatriculas = mock<() => Promise<CursoSemMatriculaResult[]>>()
const mockCountCursosComMatriculas = mock<() => Promise<number>>()
const mockResetAllSistema = mock<() => Promise<ResetSistemaResult>>()

mock.module('@/modules/manutencao/repository', () => ({
  ManutencaoRepository: {
    countCursosComMatriculas: mockCountCursosComMatriculas,
    deleteAllCalendarios: mockDeleteAllCalendarios,
    deleteCursosSemMatriculas: mockDeleteCursosSemMatriculas,
    resetAllSistema: mockResetAllSistema,
  },
}))

const { ManutencaoService } = await import('../service')

describe('ManutencaoService.deleteAllCalendarios catch', () => {
  it('deve relançar AppError vindo do repository sem encapsular', async () => {
    mockDeleteAllCalendarios.mockImplementation(() => {
      throw new AppError(
        ErrorCode.VALIDATION_ERROR,
        'Erro de validação do BD',
        HttpStatusCode.BAD_REQUEST,
        null,
      )
    })

    await expect(ManutencaoService.deleteAllCalendarios()).rejects.toThrow(AppError)
  })

  it('deve encapsular Error comum como ManutencaoCalendariosFailedError', async () => {
    mockDeleteAllCalendarios.mockImplementation(() => {
      throw new Error('Erro inesperado no banco')
    })

    await expect(ManutencaoService.deleteAllCalendarios()).rejects.toThrow(
      ManutencaoCalendariosFailedError,
    )
  })

  it('deve encapsular string como ManutencaoCalendariosFailedError', async () => {
    mockDeleteAllCalendarios.mockImplementation(() => {
      throw 'erro string'
    })

    await expect(ManutencaoService.deleteAllCalendarios()).rejects.toThrow(
      ManutencaoCalendariosFailedError,
    )
  })

  it('deve encapsular null como ManutencaoCalendariosFailedError', async () => {
    mockDeleteAllCalendarios.mockImplementation(() => {
      throw null
    })

    await expect(ManutencaoService.deleteAllCalendarios()).rejects.toThrow(
      ManutencaoCalendariosFailedError,
    )
  })

  it('deve encapsular undefined como ManutencaoCalendariosFailedError', async () => {
    mockDeleteAllCalendarios.mockImplementation(() => {
      throw undefined
    })

    await expect(ManutencaoService.deleteAllCalendarios()).rejects.toThrow(
      ManutencaoCalendariosFailedError,
    )
  })

  it('deve encapsular objeto como ManutencaoCalendariosFailedError', async () => {
    mockDeleteAllCalendarios.mockImplementation(() => {
      throw { detail: 'erro' }
    })

    await expect(ManutencaoService.deleteAllCalendarios()).rejects.toThrow(
      ManutencaoCalendariosFailedError,
    )
  })

  it('deve encapsular número como ManutencaoCalendariosFailedError', async () => {
    mockDeleteAllCalendarios.mockImplementation(() => {
      throw 42
    })

    await expect(ManutencaoService.deleteAllCalendarios()).rejects.toThrow(
      ManutencaoCalendariosFailedError,
    )
  })
})

describe('ManutencaoService.deleteAllCursos catch', () => {
  it('deve relançar AppError vindo do repository sem encapsular', async () => {
    mockDeleteCursosSemMatriculas.mockImplementation(() => {
      throw new AppError(
        ErrorCode.VALIDATION_ERROR,
        'Erro de validação do BD',
        HttpStatusCode.BAD_REQUEST,
        null,
      )
    })

    await expect(ManutencaoService.deleteAllCursos()).rejects.toThrow(AppError)
  })

  it('deve encapsular Error comum como ManutencaoCursosFailedError', async () => {
    mockDeleteCursosSemMatriculas.mockImplementation(() => {
      throw new Error('Erro inesperado no banco')
    })

    await expect(ManutencaoService.deleteAllCursos()).rejects.toThrow(ManutencaoCursosFailedError)
  })

  it('deve encapsular string como ManutencaoCursosFailedError', async () => {
    mockDeleteCursosSemMatriculas.mockImplementation(() => {
      throw 'erro string'
    })

    await expect(ManutencaoService.deleteAllCursos()).rejects.toThrow(ManutencaoCursosFailedError)
  })

  it('deve encapsular null como ManutencaoCursosFailedError', async () => {
    mockDeleteCursosSemMatriculas.mockImplementation(() => {
      throw null
    })

    await expect(ManutencaoService.deleteAllCursos()).rejects.toThrow(ManutencaoCursosFailedError)
  })

  it('deve encapsular undefined como ManutencaoCursosFailedError', async () => {
    mockDeleteCursosSemMatriculas.mockImplementation(() => {
      throw undefined
    })

    await expect(ManutencaoService.deleteAllCursos()).rejects.toThrow(ManutencaoCursosFailedError)
  })

  it('deve encapsular objeto como ManutencaoCursosFailedError', async () => {
    mockDeleteCursosSemMatriculas.mockImplementation(() => {
      throw { detail: 'erro' }
    })

    await expect(ManutencaoService.deleteAllCursos()).rejects.toThrow(ManutencaoCursosFailedError)
  })

  it('deve encapsular número como ManutencaoCursosFailedError', async () => {
    mockDeleteCursosSemMatriculas.mockImplementation(() => {
      throw 99
    })

    await expect(ManutencaoService.deleteAllCursos()).rejects.toThrow(ManutencaoCursosFailedError)
  })
})

describe('ManutencaoService.resetSistema catch', () => {
  it('deve relançar AppError vindo do repository sem encapsular', async () => {
    mockResetAllSistema.mockImplementation(() => {
      throw new AppError(
        ErrorCode.VALIDATION_ERROR,
        'Erro de validação do BD',
        HttpStatusCode.BAD_REQUEST,
        null,
      )
    })

    await expect(ManutencaoService.resetSistema()).rejects.toThrow(AppError)
  })

  it('deve encapsular Error comum como ManutencaoResetSistemaFailedError', async () => {
    mockResetAllSistema.mockImplementation(() => {
      throw new Error('Erro inesperado no banco')
    })

    await expect(ManutencaoService.resetSistema()).rejects.toThrow(
      ManutencaoResetSistemaFailedError,
    )
  })

  it('deve encapsular string como ManutencaoResetSistemaFailedError', async () => {
    mockResetAllSistema.mockImplementation(() => {
      throw 'erro string'
    })

    await expect(ManutencaoService.resetSistema()).rejects.toThrow(
      ManutencaoResetSistemaFailedError,
    )
  })
})
