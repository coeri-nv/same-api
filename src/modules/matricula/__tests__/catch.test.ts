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

import type { CreateMatriculaDTO, MatriculaResponseDTO, UpdateMatriculaDTO } from '../dtos'

import { MatriculaCreationError, MatriculaUpdateError } from '../errors'

// Mock curso repository
const mockCursoFindById = mock<
  (id: string) => Promise<null | { id: string; matrizVinculo: number; nome: string }>
>(() =>
  Promise.resolve({
    id: '019d8373-96d0-7482-9838-a51b00466400',
    matrizVinculo: 124,
    nome: 'Ciência da Computação',
  }),
)

mock.module('@/modules/curso/repository', () => ({
  CursoRepository: {
    countMatriculas: () => 0,
    create: () => null,
    delete: () => false,
    findAll: () => [],
    findById: mockCursoFindById,
    update: () => null,
  },
}))

// Mock estudante repository
const mockEstudanteFindById = mock<(id: string) => Promise<null | { id: string; nome: string }>>(
  () =>
    Promise.resolve({
      id: '019d8373-96d0-7482-9838-bbb5cc62d1d0',
      nome: 'João Silva',
    }),
)

mock.module('@/modules/estudante/repository', () => ({
  EstudanteRepository: {
    create: () => null,
    delete: () => false,
    findAll: () => [],
    findByEmail: () => null,
    findById: mockEstudanteFindById,
    update: () => null,
  },
}))

// Mock matricula repository
const mockFindByCodigo = mock<(codigo: string) => Promise<MatriculaResponseDTO | null>>(() =>
  Promise.resolve(null),
)
const mockFindById = mock<(id: string) => Promise<MatriculaResponseDTO | null>>()
const mockCreate = mock<(data: CreateMatriculaDTO) => Promise<MatriculaResponseDTO | null>>()
const mockUpdate =
  mock<(id: string, data: UpdateMatriculaDTO) => Promise<MatriculaResponseDTO | null>>()

mock.module('@/modules/matricula/repository', () => ({
  MatriculaRepository: {
    create: mockCreate,
    delete: () => false,
    findAll: () => [],
    findByCodigo: mockFindByCodigo,
    findById: mockFindById,
    update: mockUpdate,
  },
}))

const { MatriculaService } = await import('../service')

const VALID_DATA: CreateMatriculaDTO = {
  codigoMatricula: '2026.1.0001',
  cursoId: '019d8373-96d0-7482-9838-a51b00466400',
  dataIngresso: '2026-02-01',
  dataProvavelConclusao: '2030-12-31',
  estudanteId: '019d8373-96d0-7482-9838-bbb5cc62d1d0',
  periodoAtual: 1,
  periodoEntrada: '2026/1',
}

const VALID_MATRICULA: MatriculaResponseDTO = {
  atividadeComplementar: false,
  codigoMatricula: '2026.1.0001',
  createdAt: '2026-01-01T00:00:00.000Z',
  cursoId: '019d8373-96d0-7482-9838-a51b00466400',
  dataIngresso: '2026-02-01',
  dataProvavelConclusao: '2030-12-31',
  estagio: false,
  estudanteId: '019d8373-96d0-7482-9838-bbb5cc62d1d0',
  id: '019d8373-96d0-7482-9838-ccc5cc62d1d0',
  integralizacaoPorcentagemDisciplinas: 0.0,
  periodoAtual: 1,
  periodoEntrada: '2026/1',
  situacao: 'Em curso',
  tcc: false,
  ultimaModificacaoStatus: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

describe('MatriculaService.createMatricula catch', () => {
  it('deve relançar AppError vindo do repository sem encapsular', async () => {
    mockFindByCodigo.mockImplementation(() => Promise.resolve(null))
    mockCreate.mockImplementation(() => {
      throw new AppError(
        ErrorCode.VALIDATION_ERROR,
        'Erro de validação do BD',
        HttpStatusCode.BAD_REQUEST,
        null,
      )
    })

    await expect(MatriculaService.createMatricula(VALID_DATA)).rejects.toThrow(AppError)
  })

  it('deve encapsular Error comum como MatriculaCreationError', async () => {
    mockFindByCodigo.mockImplementation(() => Promise.resolve(null))
    mockCreate.mockImplementation(() => {
      throw new Error('Erro inesperado no banco')
    })

    await expect(MatriculaService.createMatricula(VALID_DATA)).rejects.toThrow(
      MatriculaCreationError,
    )
  })

  it('deve encapsular string como MatriculaCreationError', async () => {
    mockFindByCodigo.mockImplementation(() => Promise.resolve(null))
    mockCreate.mockImplementation(() => {
      throw 'erro string'
    })

    await expect(MatriculaService.createMatricula(VALID_DATA)).rejects.toThrow(
      MatriculaCreationError,
    )
  })

  it('deve encapsular null como MatriculaCreationError', async () => {
    mockFindByCodigo.mockImplementation(() => Promise.resolve(null))
    mockCreate.mockImplementation(() => {
      throw null
    })

    await expect(MatriculaService.createMatricula(VALID_DATA)).rejects.toThrow(
      MatriculaCreationError,
    )
  })

  it('deve encapsular undefined como MatriculaCreationError', async () => {
    mockFindByCodigo.mockImplementation(() => Promise.resolve(null))
    mockCreate.mockImplementation(() => {
      throw undefined
    })

    await expect(MatriculaService.createMatricula(VALID_DATA)).rejects.toThrow(
      MatriculaCreationError,
    )
  })

  it('deve encapsular objeto como MatriculaCreationError', async () => {
    mockFindByCodigo.mockImplementation(() => Promise.resolve(null))
    mockCreate.mockImplementation(() => {
      throw { detail: 'erro' }
    })

    await expect(MatriculaService.createMatricula(VALID_DATA)).rejects.toThrow(
      MatriculaCreationError,
    )
  })

  it('deve encapsular número como MatriculaCreationError', async () => {
    mockFindByCodigo.mockImplementation(() => Promise.resolve(null))
    mockCreate.mockImplementation(() => {
      throw 123
    })

    await expect(MatriculaService.createMatricula(VALID_DATA)).rejects.toThrow(
      MatriculaCreationError,
    )
  })
})

describe('MatriculaService.updateMatricula catch', () => {
  const UPDATE_DATA: UpdateMatriculaDTO = { situacao: 'Trancado' }

  it('deve relançar AppError vindo do repository', async () => {
    mockFindById.mockImplementation(() => Promise.resolve(VALID_MATRICULA))
    mockUpdate.mockImplementation(() => {
      throw new AppError(
        ErrorCode.VALIDATION_ERROR,
        'Erro de validação',
        HttpStatusCode.BAD_REQUEST,
        null,
      )
    })

    await expect(
      MatriculaService.updateMatricula('019d8373-96d0-7482-9838-ccc5cc62d1d0', UPDATE_DATA),
    ).rejects.toThrow(AppError)
  })

  it('deve encapsular Error comum como MatriculaUpdateError', async () => {
    mockFindById.mockImplementation(() => Promise.resolve(VALID_MATRICULA))
    mockUpdate.mockImplementation(() => {
      throw new Error('Erro inesperado')
    })

    await expect(
      MatriculaService.updateMatricula('019d8373-96d0-7482-9838-ccc5cc62d1d0', UPDATE_DATA),
    ).rejects.toThrow(MatriculaUpdateError)
  })

  it('deve encapsular null como MatriculaUpdateError', async () => {
    mockFindById.mockImplementation(() => Promise.resolve(VALID_MATRICULA))
    mockUpdate.mockImplementation(() => {
      throw null
    })

    await expect(
      MatriculaService.updateMatricula('019d8373-96d0-7482-9838-ccc5cc62d1d0', UPDATE_DATA),
    ).rejects.toThrow(MatriculaUpdateError)
  })

  it('deve encapsular undefined como MatriculaUpdateError', async () => {
    mockFindById.mockImplementation(() => Promise.resolve(VALID_MATRICULA))
    mockUpdate.mockImplementation(() => {
      throw undefined
    })

    await expect(
      MatriculaService.updateMatricula('019d8373-96d0-7482-9838-ccc5cc62d1d0', UPDATE_DATA),
    ).rejects.toThrow(MatriculaUpdateError)
  })

  it('deve encapsular objeto como MatriculaUpdateError', async () => {
    mockFindById.mockImplementation(() => Promise.resolve(VALID_MATRICULA))
    mockUpdate.mockImplementation(() => {
      throw { detail: 'erro' }
    })

    await expect(
      MatriculaService.updateMatricula('019d8373-96d0-7482-9838-ccc5cc62d1d0', UPDATE_DATA),
    ).rejects.toThrow(MatriculaUpdateError)
  })
})
