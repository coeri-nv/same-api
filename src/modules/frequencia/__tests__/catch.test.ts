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

import type { CreateFrequenciaDTO, FrequenciaResponseDTO, UpdateFrequenciaDTO } from '../dtos'

import { FrequenciaCreationError, FrequenciaUpdateError } from '../errors'

// Mock curso repository
mock.module('@/modules/curso/repository', () => ({
  CursoRepository: {
    findById: () =>
      Promise.resolve({
        id: '11111111-1111-4111-a111-111111111111',
        matrizVinculo: 124,
        nome: 'Engenharia',
      }),
  },
}))

// Mock estudante repository
mock.module('@/modules/estudante/repository', () => ({
  EstudanteRepository: {
    findById: () =>
      Promise.resolve({
        id: '22222222-2222-4222-a222-222222222222',
        nome: 'Ana Costa',
      }),
  },
}))

// Mock matricula repository
mock.module('@/modules/matricula/repository', () => ({
  MatriculaRepository: {
    findById: () =>
      Promise.resolve({
        codigoMatricula: '2025.1.0001',
        id: '33333333-3333-4333-a333-333333333333',
      }),
  },
}))

const mockCreate = mock<(data: CreateFrequenciaDTO) => Promise<FrequenciaResponseDTO | null>>()
const mockFindById = mock<(id: string) => Promise<FrequenciaResponseDTO | null>>()
const mockUpdate =
  mock<(id: string, data: UpdateFrequenciaDTO) => Promise<FrequenciaResponseDTO | null>>()

mock.module('@/modules/frequencia/repository', () => ({
  FrequenciaRepository: {
    create: mockCreate,
    delete: () => false,
    findAll: () => [],
    findById: mockFindById,
    findByMatriculaAndUC: () => null,
    update: mockUpdate,
  },
}))

const { FrequenciaService } = await import('../service')

const VALID_DATA: CreateFrequenciaDTO = {
  aulasPeriodo: 60,
  classe: 'A',
  cursoId: '11111111-1111-4111-a111-111111111111',
  emailInstitucional: 'joao@instituicao.edu',
  estudanteId: '22222222-2222-4222-a222-222222222222',
  faltas: 5,
  matriculaId: '33333333-3333-4333-a333-333333333333',
  percentualFaltasNoPeriodo: 8.33,
  percentualFaltasTotal: 10.5,
  professor: 'Prof. Carlos',
  quantidadeAulas: 72,
  situacaoUC: 'Em curso',
  unidadeCurricular: 'Cálculo I',
}

import type { FrequenciaComEstudanteDTO } from '../dtos'

const VALID_FREQUENCIA: FrequenciaComEstudanteDTO = {
  aulasPeriodo: 60,
  classe: 'A',
  createdAt: '2026-01-01T00:00:00.000Z',
  cursoId: '11111111-1111-4111-a111-111111111111',
  emailInstitucional: 'joao@instituicao.edu',
  estudante: {
    celular: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    email: 'ana@test.com',
    id: '22222222-2222-4222-a222-222222222222',
    nome: 'Ana Costa',
    nomeSocial: null,
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  estudanteId: '22222222-2222-4222-a222-222222222222',
  faltas: 5,
  id: '44444444-4444-4444-a444-444444444444',
  matriculaId: '33333333-3333-4333-a333-333333333333',
  percentualFaltasNoPeriodo: 8.33,
  percentualFaltasTotal: 10.5,
  professor: 'Prof. Carlos',
  quantidadeAulas: 72,
  situacaoUC: 'Em curso',
  unidadeCurricular: 'Cálculo I',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

describe('FrequenciaService.createFrequencia catch', () => {
  it('deve relançar AppError vindo do repository sem encapsular', async () => {
    mockCreate.mockImplementation(() => {
      throw new AppError(
        ErrorCode.VALIDATION_ERROR,
        'Erro de validação do BD',
        HttpStatusCode.BAD_REQUEST,
        null,
      )
    })

    await expect(FrequenciaService.createFrequencia(VALID_DATA)).rejects.toThrow(AppError)
  })

  it('deve encapsular Error comum como FrequenciaCreationError', async () => {
    mockCreate.mockImplementation(() => {
      throw new Error('Erro inesperado no banco')
    })

    await expect(FrequenciaService.createFrequencia(VALID_DATA)).rejects.toThrow(
      FrequenciaCreationError,
    )
  })

  it('deve encapsular string como FrequenciaCreationError', async () => {
    mockCreate.mockImplementation(() => {
      throw 'erro string'
    })

    await expect(FrequenciaService.createFrequencia(VALID_DATA)).rejects.toThrow(
      FrequenciaCreationError,
    )
  })

  it('deve encapsular null como FrequenciaCreationError', async () => {
    mockCreate.mockImplementation(() => {
      throw null
    })

    await expect(FrequenciaService.createFrequencia(VALID_DATA)).rejects.toThrow(
      FrequenciaCreationError,
    )
  })

  it('deve encapsular undefined como FrequenciaCreationError', async () => {
    mockCreate.mockImplementation(() => {
      throw undefined
    })

    await expect(FrequenciaService.createFrequencia(VALID_DATA)).rejects.toThrow(
      FrequenciaCreationError,
    )
  })

  it('deve encapsular objeto como FrequenciaCreationError', async () => {
    mockCreate.mockImplementation(() => {
      throw { detail: 'erro' }
    })

    await expect(FrequenciaService.createFrequencia(VALID_DATA)).rejects.toThrow(
      FrequenciaCreationError,
    )
  })

  it('deve encapsular número como FrequenciaCreationError', async () => {
    mockCreate.mockImplementation(() => {
      throw 99
    })

    await expect(FrequenciaService.createFrequencia(VALID_DATA)).rejects.toThrow(
      FrequenciaCreationError,
    )
  })
})

describe('FrequenciaService.updateFrequencia catch', () => {
  const UPDATE_DATA: UpdateFrequenciaDTO = { faltas: 10 }

  it('deve relançar AppError vindo do repository', async () => {
    mockFindById.mockImplementation(() => Promise.resolve(VALID_FREQUENCIA))
    mockUpdate.mockImplementation(() => {
      throw new AppError(
        ErrorCode.VALIDATION_ERROR,
        'Erro de validação',
        HttpStatusCode.BAD_REQUEST,
        null,
      )
    })

    await expect(
      FrequenciaService.updateFrequencia('44444444-4444-4444-a444-444444444444', UPDATE_DATA),
    ).rejects.toThrow(AppError)
  })

  it('deve encapsular Error comum como FrequenciaUpdateError', async () => {
    mockFindById.mockImplementation(() => Promise.resolve(VALID_FREQUENCIA))
    mockUpdate.mockImplementation(() => {
      throw new Error('Erro inesperado')
    })

    await expect(
      FrequenciaService.updateFrequencia('44444444-4444-4444-a444-444444444444', UPDATE_DATA),
    ).rejects.toThrow(FrequenciaUpdateError)
  })

  it('deve encapsular null como FrequenciaUpdateError', async () => {
    mockFindById.mockImplementation(() => Promise.resolve(VALID_FREQUENCIA))
    mockUpdate.mockImplementation(() => {
      throw null
    })

    await expect(
      FrequenciaService.updateFrequencia('44444444-4444-4444-a444-444444444444', UPDATE_DATA),
    ).rejects.toThrow(FrequenciaUpdateError)
  })

  it('deve encapsular undefined como FrequenciaUpdateError', async () => {
    mockFindById.mockImplementation(() => Promise.resolve(VALID_FREQUENCIA))
    mockUpdate.mockImplementation(() => {
      throw undefined
    })

    await expect(
      FrequenciaService.updateFrequencia('44444444-4444-4444-a444-444444444444', UPDATE_DATA),
    ).rejects.toThrow(FrequenciaUpdateError)
  })

  it('deve encapsular objeto como FrequenciaUpdateError', async () => {
    mockFindById.mockImplementation(() => Promise.resolve(VALID_FREQUENCIA))
    mockUpdate.mockImplementation(() => {
      throw { detail: 'erro' }
    })

    await expect(
      FrequenciaService.updateFrequencia('44444444-4444-4444-a444-444444444444', UPDATE_DATA),
    ).rejects.toThrow(FrequenciaUpdateError)
  })
})
