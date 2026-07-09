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

import type { CreateCursoDTO, CursoResponseDTO, UpdateCursoDTO } from '../dtos'

import { CursoCreationError, CursoUpdateError } from '../errors'

const mockCreate = mock<(data: CreateCursoDTO) => Promise<CursoResponseDTO | null>>()
const mockFindById = mock<(id: string) => Promise<CursoResponseDTO | null>>()
const mockUpdate = mock<(id: string, data: UpdateCursoDTO) => Promise<CursoResponseDTO | null>>()

mock.module('@/modules/curso/repository', () => ({
  CursoRepository: {
    countMatriculas: () => 0,
    create: mockCreate,
    delete: () => false,
    findAll: () => [],
    findById: mockFindById,
    findByNomeAndMatrizVinculo: () => null,
    update: mockUpdate,
  },
}))

const { CursoService } = await import('../service')

const VALID_DATA: CreateCursoDTO = {
  matrizVinculo: 12424,
  nome: 'Engenharia de Software',
  prazoIntegralizacaoSemestres: 8,
  prazoLimiteIntegralizacaoSemestres: 12,
}

const VALID_CURSO: CursoResponseDTO = {
  createdAt: '2026-01-01T00:00:00.000Z',
  id: '019d8373-96d0-7482-9838-a51b00466400',
  matrizVinculo: 124,
  nome: 'Engenharia de Software',
  prazoIntegralizacaoSemestres: 8,
  prazoLimiteIntegralizacaoSemestres: 12,
  updatedAt: '2026-01-01T00:00:00.000Z',
}

describe('CursoService.createCurso catch', () => {
  it('deve relançar AppError vindo do repository sem encapsular', async () => {
    mockCreate.mockImplementation(() => {
      throw new AppError(
        ErrorCode.VALIDATION_ERROR,
        'Erro de validação do BD',
        HttpStatusCode.BAD_REQUEST,
        null,
      )
    })

    await expect(CursoService.createCurso(VALID_DATA)).rejects.toThrow(AppError)
  })

  it('deve encapsular Error comum como CursoCreationError', async () => {
    mockCreate.mockImplementation(() => {
      throw new Error('Erro inesperado no banco')
    })

    await expect(CursoService.createCurso(VALID_DATA)).rejects.toThrow(CursoCreationError)
  })

  it('deve encapsular string como CursoCreationError', async () => {
    mockCreate.mockImplementation(() => {
      throw 'erro string'
    })

    await expect(CursoService.createCurso(VALID_DATA)).rejects.toThrow(CursoCreationError)
  })

  it('deve encapsular null como CursoCreationError', async () => {
    mockCreate.mockImplementation(() => {
      throw null
    })

    await expect(CursoService.createCurso(VALID_DATA)).rejects.toThrow(CursoCreationError)
  })

  it('deve encapsular undefined como CursoCreationError', async () => {
    mockCreate.mockImplementation(() => {
      throw undefined
    })

    await expect(CursoService.createCurso(VALID_DATA)).rejects.toThrow(CursoCreationError)
  })

  it('deve encapsular objeto como CursoCreationError', async () => {
    mockCreate.mockImplementation(() => {
      throw { detail: 'erro' }
    })

    await expect(CursoService.createCurso(VALID_DATA)).rejects.toThrow(CursoCreationError)
  })

  it('deve encapsular número como CursoCreationError', async () => {
    mockCreate.mockImplementation(() => {
      throw 99
    })

    await expect(CursoService.createCurso(VALID_DATA)).rejects.toThrow(CursoCreationError)
  })
})

describe('CursoService.updateCurso catch', () => {
  const UPDATE_DATA: UpdateCursoDTO = { nome: 'Novo Nome' }

  it('deve relançar AppError vindo do repository', async () => {
    mockFindById.mockImplementation(() => Promise.resolve(VALID_CURSO))
    mockUpdate.mockImplementation(() => {
      throw new AppError(
        ErrorCode.VALIDATION_ERROR,
        'Erro de validação',
        HttpStatusCode.BAD_REQUEST,
        null,
      )
    })

    await expect(
      CursoService.updateCurso('019d8373-96d0-7482-9838-aaa5cc62d1d0', UPDATE_DATA),
    ).rejects.toThrow(AppError)
  })

  it('deve encapsular Error comum como CursoUpdateError', async () => {
    mockFindById.mockImplementation(() => Promise.resolve(VALID_CURSO))
    mockUpdate.mockImplementation(() => {
      throw new Error('Erro inesperado')
    })

    await expect(
      CursoService.updateCurso('019d8373-96d0-7482-9838-aaa5cc62d1d0', UPDATE_DATA),
    ).rejects.toThrow(CursoUpdateError)
  })

  it('deve encapsular null como CursoUpdateError', async () => {
    mockFindById.mockImplementation(() => Promise.resolve(VALID_CURSO))
    mockUpdate.mockImplementation(() => {
      throw null
    })

    await expect(
      CursoService.updateCurso('019d8373-96d0-7482-9838-aaa5cc62d1d0', UPDATE_DATA),
    ).rejects.toThrow(CursoUpdateError)
  })

  it('deve encapsular undefined como CursoUpdateError', async () => {
    mockFindById.mockImplementation(() => Promise.resolve(VALID_CURSO))
    mockUpdate.mockImplementation(() => {
      throw undefined
    })

    await expect(
      CursoService.updateCurso('019d8373-96d0-7482-9838-aaa5cc62d1d0', UPDATE_DATA),
    ).rejects.toThrow(CursoUpdateError)
  })

  it('deve encapsular objeto como CursoUpdateError', async () => {
    mockFindById.mockImplementation(() => Promise.resolve(VALID_CURSO))
    mockUpdate.mockImplementation(() => {
      throw { detail: 'erro' }
    })

    await expect(
      CursoService.updateCurso('019d8373-96d0-7482-9838-aaa5cc62d1d0', UPDATE_DATA),
    ).rejects.toThrow(CursoUpdateError)
  })
})
