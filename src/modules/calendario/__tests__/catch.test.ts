import { afterAll, beforeAll, describe, expect, it, mock } from 'bun:test'

const originalConsoleError = console.error

beforeAll(() => {
  console.error = () => {}
})

afterAll(() => {
  console.error = originalConsoleError
})

import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'

import type { CalendarioResponseDTO, CreateCalendarioDTO, UpdateCalendarioDTO } from '../dtos'

import {
  CalendarioCreationError,
  CalendarioSemestreConflictError,
  CalendarioUpdateError,
} from '../errors'

const mockFindBySemestre = mock<(semestre: string) => Promise<CalendarioResponseDTO | null>>(() =>
  Promise.resolve(null),
)
const mockFindById = mock<(id: string) => Promise<CalendarioResponseDTO | null>>()
const mockCreate = mock<(data: CreateCalendarioDTO) => Promise<CalendarioResponseDTO | null>>()
const mockFindOverlapping = mock<
  (dataInicio: string, dataFim: string, excludeId?: string) => Promise<CalendarioResponseDTO[]>
>(() => Promise.resolve([]))
const mockUpdate =
  mock<(id: string, data: UpdateCalendarioDTO) => Promise<CalendarioResponseDTO | null>>()

mock.module('@/modules/calendario/repository', () => ({
  CalendarioRepository: {
    create: mockCreate,
    delete: () => false,
    findAll: () => [],
    findById: mockFindById,
    findBySemestre: mockFindBySemestre,
    findOverlapping: mockFindOverlapping,
    update: mockUpdate,
  },
}))

const { CalendarioService } = await import('../service')

const VALID_DATA: CreateCalendarioDTO = {
  dataFim: '2026-12-31',
  dataInicio: '2026-02-01',
  semestre: '2026/1',
}

const VALID_CALENDARIO: CalendarioResponseDTO = {
  createdAt: '2026-01-01T00:00:00.000Z',
  dataFim: '2026-12-31',
  dataInicio: '2026-02-01',
  id: '019d8373-96d0-7482-9838-a51b00466400',
  semestre: '2026/1',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

describe('CalendarioService.createCalendario catch', () => {
  it('deve relançar AppError vindo do repository sem encapsular', async () => {
    mockFindBySemestre.mockImplementation(() => Promise.resolve(null))
    mockCreate.mockImplementation(() => {
      throw new AppError(
        ErrorCode.VALIDATION_ERROR,
        'Erro de validação do BD',
        HttpStatusCode.BAD_REQUEST,
        null,
      )
    })

    await expect(CalendarioService.createCalendario(VALID_DATA)).rejects.toThrow(AppError)
  })

  it('deve relançar AppError com mesmo código e status', async () => {
    mockFindBySemestre.mockImplementation(() => Promise.resolve(null))
    const appError = new CalendarioSemestreConflictError()
    mockCreate.mockImplementation(() => {
      throw appError
    })

    await expect(CalendarioService.createCalendario(VALID_DATA)).rejects.toThrow(
      CalendarioSemestreConflictError,
    )
  })

  it('deve encapsular Error comum como CalendarioCreationError', async () => {
    mockFindBySemestre.mockImplementation(() => Promise.resolve(null))
    mockCreate.mockImplementation(() => {
      throw new Error('Erro inesperado no banco')
    })

    await expect(CalendarioService.createCalendario(VALID_DATA)).rejects.toThrow(
      CalendarioCreationError,
    )
  })

  it('deve encapsular string como CalendarioCreationError', async () => {
    mockFindBySemestre.mockImplementation(() => Promise.resolve(null))
    mockCreate.mockImplementation(() => {
      throw 'erro string'
    })

    await expect(CalendarioService.createCalendario(VALID_DATA)).rejects.toThrow(
      CalendarioCreationError,
    )
  })

  it('deve encapsular null como CalendarioCreationError', async () => {
    mockFindBySemestre.mockImplementation(() => Promise.resolve(null))
    mockCreate.mockImplementation(() => {
      throw null
    })

    await expect(CalendarioService.createCalendario(VALID_DATA)).rejects.toThrow(
      CalendarioCreationError,
    )
  })

  it('deve encapsular undefined como CalendarioCreationError', async () => {
    mockFindBySemestre.mockImplementation(() => Promise.resolve(null))
    mockCreate.mockImplementation(() => {
      throw undefined
    })

    await expect(CalendarioService.createCalendario(VALID_DATA)).rejects.toThrow(
      CalendarioCreationError,
    )
  })

  it('deve encapsular objeto como CalendarioCreationError', async () => {
    mockFindBySemestre.mockImplementation(() => Promise.resolve(null))
    mockCreate.mockImplementation(() => {
      throw { detail: 'erro objeto' }
    })

    await expect(CalendarioService.createCalendario(VALID_DATA)).rejects.toThrow(
      CalendarioCreationError,
    )
  })

  it('deve encapsular número como CalendarioCreationError', async () => {
    mockFindBySemestre.mockImplementation(() => Promise.resolve(null))
    mockCreate.mockImplementation(() => {
      throw 42
    })

    await expect(CalendarioService.createCalendario(VALID_DATA)).rejects.toThrow(
      CalendarioCreationError,
    )
  })
})

describe('CalendarioService.updateCalendario catch', () => {
  const UPDATE_DATA: UpdateCalendarioDTO = { dataFim: '2027-06-30' }

  it('deve relançar AppError vindo do repository', async () => {
    mockFindById.mockImplementation(() => Promise.resolve(VALID_CALENDARIO))
    mockUpdate.mockImplementation(() => {
      throw new AppError(
        ErrorCode.VALIDATION_ERROR,
        'Erro de validação',
        HttpStatusCode.BAD_REQUEST,
        null,
      )
    })

    await expect(
      CalendarioService.updateCalendario('019d8373-96d0-7482-9838-aaa5cc62d1d0', UPDATE_DATA),
    ).rejects.toThrow(AppError)
  })

  it('deve encapsular Error comum como CalendarioUpdateError', async () => {
    mockFindById.mockImplementation(() => Promise.resolve(VALID_CALENDARIO))
    mockUpdate.mockImplementation(() => {
      throw new Error('Erro inesperado')
    })

    await expect(
      CalendarioService.updateCalendario('019d8373-96d0-7482-9838-aaa5cc62d1d0', UPDATE_DATA),
    ).rejects.toThrow(CalendarioUpdateError)
  })

  it('deve encapsular null como CalendarioUpdateError', async () => {
    mockFindById.mockImplementation(() => Promise.resolve(VALID_CALENDARIO))
    mockUpdate.mockImplementation(() => {
      throw null
    })

    await expect(
      CalendarioService.updateCalendario('019d8373-96d0-7482-9838-aaa5cc62d1d0', UPDATE_DATA),
    ).rejects.toThrow(CalendarioUpdateError)
  })

  it('deve encapsular undefined como CalendarioUpdateError', async () => {
    mockFindById.mockImplementation(() => Promise.resolve(VALID_CALENDARIO))
    mockUpdate.mockImplementation(() => {
      throw undefined
    })

    await expect(
      CalendarioService.updateCalendario('019d8373-96d0-7482-9838-aaa5cc62d1d0', UPDATE_DATA),
    ).rejects.toThrow(CalendarioUpdateError)
  })

  it('deve encapsular objeto como CalendarioUpdateError', async () => {
    mockFindById.mockImplementation(() => Promise.resolve(VALID_CALENDARIO))
    mockUpdate.mockImplementation(() => {
      throw { detail: 'erro' }
    })

    await expect(
      CalendarioService.updateCalendario('019d8373-96d0-7482-9838-aaa5cc62d1d0', UPDATE_DATA),
    ).rejects.toThrow(CalendarioUpdateError)
  })
})
