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

import type {
  CreateEstudanteDTO,
  EstudanteComMatriculasDTO,
  EstudanteResponseDTO,
  UpdateEstudanteDTO,
} from '../dtos'

import { EstudanteCreationError, EstudanteUpdateError } from '../errors'

const mockFindByEmail = mock<(email: string) => Promise<EstudanteResponseDTO | null>>(() =>
  Promise.resolve(null),
)
const mockFindById = mock<(id: string) => Promise<EstudanteComMatriculasDTO | null>>()
const mockCreate = mock<(data: CreateEstudanteDTO) => Promise<EstudanteResponseDTO | null>>()
const mockUpdate =
  mock<(id: string, data: UpdateEstudanteDTO) => Promise<EstudanteResponseDTO | null>>()

mock.module('@/modules/estudante/repository', () => ({
  EstudanteRepository: {
    create: mockCreate,
    delete: () => false,
    findAll: () => [],
    findByEmail: mockFindByEmail,
    findById: mockFindById,
    update: mockUpdate,
  },
}))

const { EstudanteService } = await import('../service')

const VALID_DATA: CreateEstudanteDTO = {
  celular: null,
  email: 'joao@example.com',
  nome: 'João Silva',
  nomeSocial: null,
}

const VALID_ESTUDANTE: EstudanteComMatriculasDTO = {
  celular: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  email: 'joao@example.com',
  id: '019d8373-96d0-7482-9838-a51b00466400',
  matriculas: [],
  nome: 'João Silva',
  nomeSocial: null,
  updatedAt: '2026-01-01T00:00:00.000Z',
}

describe('EstudanteService.createEstudante catch', () => {
  it('deve relançar AppError vindo do repository sem encapsular', async () => {
    mockFindByEmail.mockImplementation(() => Promise.resolve(null))
    mockCreate.mockImplementation(() => {
      throw new AppError(
        ErrorCode.VALIDATION_ERROR,
        'Erro de validação do BD',
        HttpStatusCode.BAD_REQUEST,
        null,
      )
    })

    await expect(EstudanteService.createEstudante(VALID_DATA)).rejects.toThrow(AppError)
  })

  it('deve encapsular Error comum como EstudanteCreationError', async () => {
    mockFindByEmail.mockImplementation(() => Promise.resolve(null))
    mockCreate.mockImplementation(() => {
      throw new Error('Erro inesperado no banco')
    })

    await expect(EstudanteService.createEstudante(VALID_DATA)).rejects.toThrow(
      EstudanteCreationError,
    )
  })

  it('deve encapsular string como EstudanteCreationError', async () => {
    mockFindByEmail.mockImplementation(() => Promise.resolve(null))
    mockCreate.mockImplementation(() => {
      throw 'erro string'
    })

    await expect(EstudanteService.createEstudante(VALID_DATA)).rejects.toThrow(
      EstudanteCreationError,
    )
  })

  it('deve encapsular null como EstudanteCreationError', async () => {
    mockFindByEmail.mockImplementation(() => Promise.resolve(null))
    mockCreate.mockImplementation(() => {
      throw null
    })

    await expect(EstudanteService.createEstudante(VALID_DATA)).rejects.toThrow(
      EstudanteCreationError,
    )
  })

  it('deve encapsular undefined como EstudanteCreationError', async () => {
    mockFindByEmail.mockImplementation(() => Promise.resolve(null))
    mockCreate.mockImplementation(() => {
      throw undefined
    })

    await expect(EstudanteService.createEstudante(VALID_DATA)).rejects.toThrow(
      EstudanteCreationError,
    )
  })

  it('deve encapsular objeto como EstudanteCreationError', async () => {
    mockFindByEmail.mockImplementation(() => Promise.resolve(null))
    mockCreate.mockImplementation(() => {
      throw { detail: 'erro' }
    })

    await expect(EstudanteService.createEstudante(VALID_DATA)).rejects.toThrow(
      EstudanteCreationError,
    )
  })

  it('deve encapsular número como EstudanteCreationError', async () => {
    mockFindByEmail.mockImplementation(() => Promise.resolve(null))
    mockCreate.mockImplementation(() => {
      throw 7
    })

    await expect(EstudanteService.createEstudante(VALID_DATA)).rejects.toThrow(
      EstudanteCreationError,
    )
  })
})

describe('EstudanteService.updateEstudante catch', () => {
  const UPDATE_DATA: UpdateEstudanteDTO = { nome: 'Novo Nome' }

  it('deve relançar AppError vindo do repository', async () => {
    mockFindById.mockImplementation(() => Promise.resolve(VALID_ESTUDANTE))
    mockUpdate.mockImplementation(() => {
      throw new AppError(
        ErrorCode.VALIDATION_ERROR,
        'Erro de validação',
        HttpStatusCode.BAD_REQUEST,
        null,
      )
    })

    await expect(
      EstudanteService.updateEstudante('019d8373-96d0-7482-9838-aaa5cc62d1d0', UPDATE_DATA),
    ).rejects.toThrow(AppError)
  })

  it('deve encapsular Error comum como EstudanteUpdateError', async () => {
    mockFindById.mockImplementation(() => Promise.resolve(VALID_ESTUDANTE))
    mockUpdate.mockImplementation(() => {
      throw new Error('Erro inesperado')
    })

    await expect(
      EstudanteService.updateEstudante('019d8373-96d0-7482-9838-aaa5cc62d1d0', UPDATE_DATA),
    ).rejects.toThrow(EstudanteUpdateError)
  })

  it('deve encapsular null como EstudanteUpdateError', async () => {
    mockFindById.mockImplementation(() => Promise.resolve(VALID_ESTUDANTE))
    mockUpdate.mockImplementation(() => {
      throw null
    })

    await expect(
      EstudanteService.updateEstudante('019d8373-96d0-7482-9838-aaa5cc62d1d0', UPDATE_DATA),
    ).rejects.toThrow(EstudanteUpdateError)
  })

  it('deve encapsular undefined como EstudanteUpdateError', async () => {
    mockFindById.mockImplementation(() => Promise.resolve(VALID_ESTUDANTE))
    mockUpdate.mockImplementation(() => {
      throw undefined
    })

    await expect(
      EstudanteService.updateEstudante('019d8373-96d0-7482-9838-aaa5cc62d1d0', UPDATE_DATA),
    ).rejects.toThrow(EstudanteUpdateError)
  })

  it('deve encapsular objeto como EstudanteUpdateError', async () => {
    mockFindById.mockImplementation(() => Promise.resolve(VALID_ESTUDANTE))
    mockUpdate.mockImplementation(() => {
      throw { detail: 'erro' }
    })

    await expect(
      EstudanteService.updateEstudante('019d8373-96d0-7482-9838-aaa5cc62d1d0', UPDATE_DATA),
    ).rejects.toThrow(EstudanteUpdateError)
  })
})
