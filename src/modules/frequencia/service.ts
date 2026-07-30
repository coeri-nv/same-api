import type { CursoResponseDTO } from '@/modules/curso/dtos'
import type { EstudanteResponseDTO } from '@/modules/estudante/dtos'
import type { MatriculaResponseDTO } from '@/modules/matricula/dtos'

import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'
import { CursoNotFoundError } from '@/modules/curso/errors'
import { CursoRepository } from '@/modules/curso/repository'
import { EstudanteNotFoundError } from '@/modules/estudante/errors'
import { EstudanteRepository } from '@/modules/estudante/repository'
import { MatriculaNotFoundError } from '@/modules/matricula/errors'
import { MatriculaRepository } from '@/modules/matricula/repository'
import { sanitizeString } from '@/validation/sanitize'

import type {
  CreateFrequenciaDTO,
  FrequenciaComEstudanteDTO,
  FrequenciaResponseDTO,
  UpdateFrequenciaDTO,
} from './dtos'

import {
  FrequenciaCreationError,
  FrequenciaDeleteError,
  FrequenciaMatriculaUCConflictError,
  FrequenciaNotFoundError,
  FrequenciaUpdateError,
} from './errors'
import { FrequenciaRepository } from './repository'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export interface CursoRepoMethods {
  findById(id: string): Promise<CursoResponseDTO | null>
}

export interface EstudanteRepoMethods {
  findById(id: string): Promise<EstudanteResponseDTO | null>
}

export interface FrequenciaRepoMethods {
  create(data: CreateFrequenciaDTO): Promise<FrequenciaResponseDTO | null>
  delete(id: string): Promise<boolean>
  findAll(): Promise<FrequenciaComEstudanteDTO[]>
  findById(id: string): Promise<FrequenciaComEstudanteDTO | null>
  findByMatriculaAndUC(
    matriculaId: string,
    unidadeCurricular: string,
  ): Promise<FrequenciaResponseDTO | null>
  update(id: string, data: UpdateFrequenciaDTO): Promise<FrequenciaResponseDTO | null>
}

export interface FrequenciaServiceRepos {
  cursoRepo?: CursoRepoMethods
  estudanteRepo?: EstudanteRepoMethods
  frequenciaRepo?: FrequenciaRepoMethods
  matriculaRepo?: MatriculaRepoMethods
}

export interface MatriculaRepoMethods {
  findById(id: string): Promise<MatriculaResponseDTO | null>
}

export abstract class FrequenciaService {
  static async createFrequencia(
    data: CreateFrequenciaDTO,
    repos: FrequenciaServiceRepos = {},
  ): Promise<FrequenciaResponseDTO> {
    const {
      cursoRepo = CursoRepository,
      estudanteRepo = EstudanteRepository,
      frequenciaRepo = FrequenciaRepository,
      matriculaRepo = MatriculaRepository,
    } = repos

    try {
      await this.validateForeignKeys(
        data.cursoId,
        data.estudanteId,
        data.matriculaId,
        cursoRepo,
        estudanteRepo,
        matriculaRepo,
      )

      await this.validateMatriculaUCUniqueness(
        data.matriculaId,
        data.unidadeCurricular,
        undefined,
        frequenciaRepo,
      )

      this.validateFaltas(data.faltas)
      this.validateAulasPeriodo(data.aulasPeriodo)
      this.validatePercentuais(data.percentualFaltasNoPeriodo, 'percentualFaltasNoPeriodo')
      this.validatePercentuais(data.percentualFaltasTotal, 'percentualFaltasTotal')
      this.validateEmailInstitucional(data.emailInstitucional)
      this.validateProfessor(data.professor)
      this.validateUnidadeCurricular(data.unidadeCurricular)

      const created = await frequenciaRepo.create({
        aulasPeriodo: data.aulasPeriodo,
        classe: data.classe ? sanitizeString(data.classe) : null,
        cursoId: data.cursoId,
        emailInstitucional: data.emailInstitucional
          ? data.emailInstitucional.toLowerCase().trim()
          : null,
        estudanteId: data.estudanteId,
        faltas: data.faltas ?? 0,
        matriculaId: data.matriculaId,
        percentualFaltasNoPeriodo: data.percentualFaltasNoPeriodo ?? null,
        percentualFaltasTotal: data.percentualFaltasTotal ?? null,
        professor: sanitizeString(data.professor),
        quantidadeAulas: data.quantidadeAulas ?? null,
        situacaoUC: data.situacaoUC ?? 'Em curso',
        unidadeCurricular: sanitizeString(data.unidadeCurricular),
      })

      if (!created) {
        throw new FrequenciaCreationError('Falha ao criar frequência no banco')
      }

      return created
    } catch (error) {
      if (error instanceof AppError) throw error
      throw this.throwCreateError(error)
    }
  }

  static async deleteFrequencia(
    id: string,
    frequenciaRepo: FrequenciaRepoMethods = FrequenciaRepository,
  ): Promise<void> {
    const frequencia = await frequenciaRepo.findById(id)

    if (!frequencia) {
      throw new FrequenciaNotFoundError()
    }

    const deleted = await frequenciaRepo.delete(id)

    if (!deleted) {
      throw new FrequenciaDeleteError('Falha ao deletar frequência')
    }
  }

  static async getAllFrequencias(
    frequenciaRepo: FrequenciaRepoMethods = FrequenciaRepository,
  ): Promise<FrequenciaComEstudanteDTO[]> {
    return await frequenciaRepo.findAll()
  }

  static async getFrequenciaById(
    id: string,
    frequenciaRepo: FrequenciaRepoMethods = FrequenciaRepository,
  ): Promise<FrequenciaComEstudanteDTO> {
    const frequencia = await frequenciaRepo.findById(id)

    if (!frequencia) {
      throw new FrequenciaNotFoundError()
    }

    return frequencia
  }

  static async updateFrequencia(
    id: string,
    data: UpdateFrequenciaDTO,
    repos: FrequenciaServiceRepos = {},
  ): Promise<FrequenciaResponseDTO> {
    const {
      cursoRepo = CursoRepository,
      estudanteRepo = EstudanteRepository,
      frequenciaRepo = FrequenciaRepository,
      matriculaRepo = MatriculaRepository,
    } = repos

    try {
      const currentFrequencia = await frequenciaRepo.findById(id)

      if (!currentFrequencia) {
        throw new FrequenciaNotFoundError()
      }

      const updateData: Partial<UpdateFrequenciaDTO> = {}

      if (data.aulasPeriodo !== undefined) {
        this.validateAulasPeriodo(data.aulasPeriodo)
        updateData.aulasPeriodo = data.aulasPeriodo
      }
      if (data.classe !== undefined) {
        updateData.classe = data.classe ? sanitizeString(data.classe) : null
      }
      if (data.cursoId !== undefined) {
        await this.validateCursoExists(data.cursoId, cursoRepo)
        updateData.cursoId = data.cursoId
      }
      if (data.emailInstitucional !== undefined) {
        this.validateEmailInstitucional(data.emailInstitucional)
        updateData.emailInstitucional = data.emailInstitucional
          ? data.emailInstitucional.toLowerCase().trim()
          : null
      }
      if (data.estudanteId !== undefined) {
        await this.validateEstudanteExists(data.estudanteId, estudanteRepo)
        updateData.estudanteId = data.estudanteId
      }
      if (data.faltas !== undefined) {
        this.validateFaltas(data.faltas)
        updateData.faltas = data.faltas
      }
      if (data.matriculaId !== undefined) {
        await this.validateMatriculaExists(data.matriculaId, matriculaRepo)
        updateData.matriculaId = data.matriculaId
      }
      if (data.percentualFaltasNoPeriodo !== undefined) {
        this.validatePercentuais(data.percentualFaltasNoPeriodo, 'percentualFaltasNoPeriodo')
        updateData.percentualFaltasNoPeriodo = data.percentualFaltasNoPeriodo
      }
      if (data.percentualFaltasTotal !== undefined) {
        this.validatePercentuais(data.percentualFaltasTotal, 'percentualFaltasTotal')
        updateData.percentualFaltasTotal = data.percentualFaltasTotal
      }
      if (data.professor !== undefined) {
        this.validateProfessor(data.professor)
        updateData.professor = sanitizeString(data.professor)
      }
      if (data.quantidadeAulas !== undefined) {
        updateData.quantidadeAulas = data.quantidadeAulas
      }
      if (data.situacaoUC !== undefined) {
        updateData.situacaoUC = data.situacaoUC
      }
      if (data.matriculaId !== undefined || data.unidadeCurricular !== undefined) {
        await this.validateMatriculaUCUniqueness(
          data.matriculaId ?? currentFrequencia.matriculaId,
          data.unidadeCurricular ?? currentFrequencia.unidadeCurricular,
          id,
          frequenciaRepo,
        )
      }

      if (data.unidadeCurricular !== undefined) {
        this.validateUnidadeCurricular(data.unidadeCurricular)
        updateData.unidadeCurricular = sanitizeString(data.unidadeCurricular)
      }

      const hasUpdatableField = Object.keys(updateData).length > 0

      if (!hasUpdatableField) {
        return currentFrequencia
      }

      const updated = await frequenciaRepo.update(id, updateData as UpdateFrequenciaDTO)

      if (!updated) {
        throw new FrequenciaUpdateError('Falha ao atualizar frequência')
      }

      return updated
    } catch (error) {
      if (error instanceof AppError) throw error
      throw this.throwUpdateError(error)
    }
  }

  // ---------------------------------------------------------------------------
  // Private helpers
  // ---------------------------------------------------------------------------

  private static throwCreateError(error: unknown): never {
    console.error('[FrequenciaService] create error:', error)
    throw new FrequenciaCreationError()
  }

  private static throwUpdateError(error: unknown): never {
    console.error('[FrequenciaService] update error:', error)
    throw new FrequenciaUpdateError()
  }

  // ---------------------------------------------------------------------------
  // Validações de chaves estrangeiras
  // ---------------------------------------------------------------------------

  private static validateAulasPeriodo(value?: null | number): void {
    if (value === undefined || value === null) return

    if (!Number.isInteger(value) || value < 1) {
      throw new AppError(
        ErrorCode.VALIDATION_ERROR,
        'Dados inválidos',
        HttpStatusCode.BAD_REQUEST,
        [
          {
            field: 'aulasPeriodo',
            message: 'Aulas do período deve ser um número inteiro maior que zero',
          },
        ],
      )
    }
  }

  private static async validateCursoExists(
    cursoId: string,
    cursoRepo: CursoRepoMethods = CursoRepository,
  ): Promise<void> {
    const curso = await cursoRepo.findById(cursoId)

    if (!curso) {
      throw new CursoNotFoundError()
    }
  }

  private static validateEmailInstitucional(value?: null | string): void {
    if (value === undefined || value === null || value.trim().length === 0) return

    if (!EMAIL_REGEX.test(value.trim())) {
      throw new AppError(
        ErrorCode.VALIDATION_ERROR,
        'Dados inválidos',
        HttpStatusCode.BAD_REQUEST,
        [
          {
            field: 'emailInstitucional',
            message: 'Email institucional inválido',
          },
        ],
      )
    }
  }

  private static async validateEstudanteExists(
    estudanteId: string,
    estudanteRepo: EstudanteRepoMethods = EstudanteRepository,
  ): Promise<void> {
    const estudante = await estudanteRepo.findById(estudanteId)

    if (!estudante) {
      throw new EstudanteNotFoundError()
    }
  }

  // ---------------------------------------------------------------------------
  // Validações de regras de negócio
  // ---------------------------------------------------------------------------

  private static validateFaltas(value?: null | number): void {
    if (value === undefined || value === null) return

    if (!Number.isInteger(value) || value < 0) {
      throw new AppError(
        ErrorCode.VALIDATION_ERROR,
        'Dados inválidos',
        HttpStatusCode.BAD_REQUEST,
        [
          {
            field: 'faltas',
            message: 'Faltas deve ser um número inteiro não negativo',
          },
        ],
      )
    }
  }

  private static async validateForeignKeys(
    cursoId: string,
    estudanteId: string,
    matriculaId: string,
    cursoRepo: CursoRepoMethods = CursoRepository,
    estudanteRepo: EstudanteRepoMethods = EstudanteRepository,
    matriculaRepo: MatriculaRepoMethods = MatriculaRepository,
  ): Promise<void> {
    await this.validateCursoExists(cursoId, cursoRepo)
    await this.validateEstudanteExists(estudanteId, estudanteRepo)
    await this.validateMatriculaExists(matriculaId, matriculaRepo)
  }

  private static async validateMatriculaExists(
    matriculaId: string,
    matriculaRepo: MatriculaRepoMethods = MatriculaRepository,
  ): Promise<void> {
    const matricula = await matriculaRepo.findById(matriculaId)

    if (!matricula) {
      throw new MatriculaNotFoundError()
    }
  }

  private static async validateMatriculaUCUniqueness(
    matriculaId: string,
    unidadeCurricular: string,
    excludeId?: string,
    frequenciaRepo: FrequenciaRepoMethods = FrequenciaRepository,
  ): Promise<void> {
    const existing = await frequenciaRepo.findByMatriculaAndUC(
      matriculaId,
      unidadeCurricular.trim(),
    )

    if (existing && (!excludeId || existing.id !== excludeId)) {
      throw new FrequenciaMatriculaUCConflictError()
    }
  }

  private static validatePercentuais(value?: null | number, field = 'percentual'): void {
    if (value === undefined || value === null) return

    if (Number.isNaN(value)) {
      throw new AppError(
        ErrorCode.VALIDATION_ERROR,
        'Dados inválidos',
        HttpStatusCode.BAD_REQUEST,
        [
          {
            field,
            message: `${field} deve ser um número válido`,
          },
        ],
      )
    }

    if (value < 0 || value > 100) {
      throw new AppError(
        ErrorCode.VALIDATION_ERROR,
        'Dados inválidos',
        HttpStatusCode.BAD_REQUEST,
        [
          {
            field,
            message: `${field} deve estar entre 0 e 100`,
          },
        ],
      )
    }
  }

  private static validateProfessor(value?: null | string): void {
    if (!value || value.trim().length === 0) {
      throw new AppError(
        ErrorCode.VALIDATION_ERROR,
        'Dados inválidos',
        HttpStatusCode.BAD_REQUEST,
        [
          {
            field: 'professor',
            message: 'Professor é obrigatório',
          },
        ],
      )
    }
  }

  private static validateUnidadeCurricular(value?: null | string): void {
    if (!value || value.trim().length === 0) {
      throw new AppError(
        ErrorCode.VALIDATION_ERROR,
        'Dados inválidos',
        HttpStatusCode.BAD_REQUEST,
        [
          {
            field: 'unidadeCurricular',
            message: 'Unidade curricular é obrigatória',
          },
        ],
      )
    }
  }
}
