import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'

import type { CreateCursoDTO, CursoResponseDTO, UpdateCursoDTO } from './dtos'

import { sanitizeString } from '../../validation/sanitize'
import {
  CursoCreationError,
  CursoDeleteError,
  CursoHasMatriculasError,
  CursoNomeMatrizConflictError,
  CursoNotFoundError,
  CursoUpdateError,
} from './errors'
import { CursoRepository } from './repository'

export interface CursoRepoMethods {
  countMatriculas(cursoId: string): Promise<number>
  create(data: CreateCursoDTO): Promise<CursoResponseDTO | null>
  delete(id: string): Promise<boolean>
  findAll(): Promise<CursoResponseDTO[]>
  findById(id: string): Promise<CursoResponseDTO | null>
  findByNomeAndMatrizVinculo(nome: string, matrizVinculo: number): Promise<CursoResponseDTO | null>
  update(id: string, data: UpdateCursoDTO): Promise<CursoResponseDTO | null>
}

export abstract class CursoService {
  static async createCurso(
    data: CreateCursoDTO,
    repo: CursoRepoMethods = CursoRepository,
  ): Promise<CursoResponseDTO> {
    try {
      this.validateMatrizVinculo(data.matrizVinculo)
      this.validatePrazos(
        data.prazoIntegralizacaoSemestres,
        data.prazoLimiteIntegralizacaoSemestres,
      )

      await this.validateNomeMatrizUniqueness(
        sanitizeString(data.nome),
        data.matrizVinculo,
        undefined,
        repo,
      )

      const created = await repo.create({
        matrizVinculo: data.matrizVinculo,
        nome: sanitizeString(data.nome),
        prazoIntegralizacaoSemestres: data.prazoIntegralizacaoSemestres,
        prazoLimiteIntegralizacaoSemestres: data.prazoLimiteIntegralizacaoSemestres,
      })

      if (!created) {
        throw new CursoCreationError('Falha ao criar curso no banco')
      }

      return created
    } catch (error) {
      if (error instanceof AppError) throw error
      throw this.throwCreateError(error)
    }
  }

  static async deleteCurso(id: string, repo: CursoRepoMethods = CursoRepository): Promise<void> {
    const curso = await repo.findById(id)

    if (!curso) {
      throw new CursoNotFoundError()
    }

    const matriculasCount = await repo.countMatriculas(id)

    if (matriculasCount > 0) {
      throw new CursoHasMatriculasError()
    }

    const deleted = await repo.delete(id)

    if (!deleted) {
      throw new CursoDeleteError('Falha ao deletar curso')
    }
  }

  static async getAllCursos(repo: CursoRepoMethods = CursoRepository): Promise<CursoResponseDTO[]> {
    return await repo.findAll()
  }

  static async getCursoById(
    id: string,
    repo: CursoRepoMethods = CursoRepository,
  ): Promise<CursoResponseDTO> {
    const curso = await repo.findById(id)

    if (!curso) {
      throw new CursoNotFoundError()
    }

    return curso
  }

  static async updateCurso(
    id: string,
    data: UpdateCursoDTO,
    repo: CursoRepoMethods = CursoRepository,
  ): Promise<CursoResponseDTO> {
    try {
      const currentCurso = await repo.findById(id)

      if (!currentCurso) {
        throw new CursoNotFoundError()
      }

      if (data.matrizVinculo !== undefined) {
        this.validateMatrizVinculo(data.matrizVinculo)
      }

      const updateData: Partial<UpdateCursoDTO> = {}

      if (data.nome !== undefined) {
        updateData.nome = sanitizeString(data.nome)
      }

      if (data.matrizVinculo !== undefined || data.nome !== undefined) {
        await this.validateNomeMatrizUniqueness(
          data.nome !== undefined ? sanitizeString(data.nome) : currentCurso.nome,
          data.matrizVinculo ?? currentCurso.matrizVinculo,
          id,
          repo,
        )
      }

      if (
        data.prazoIntegralizacaoSemestres !== undefined ||
        data.prazoLimiteIntegralizacaoSemestres !== undefined
      ) {
        this.validatePrazos(
          data.prazoIntegralizacaoSemestres ?? currentCurso.prazoIntegralizacaoSemestres,
          data.prazoLimiteIntegralizacaoSemestres ??
            currentCurso.prazoLimiteIntegralizacaoSemestres,
        )
      }

      if (data.matrizVinculo !== undefined) {
        updateData.matrizVinculo = data.matrizVinculo
      }

      if (data.prazoIntegralizacaoSemestres !== undefined) {
        updateData.prazoIntegralizacaoSemestres = data.prazoIntegralizacaoSemestres
      }

      if (data.prazoLimiteIntegralizacaoSemestres !== undefined) {
        updateData.prazoLimiteIntegralizacaoSemestres = data.prazoLimiteIntegralizacaoSemestres
      }

      const hasUpdatableField = Object.keys(updateData).length > 0

      if (!hasUpdatableField) {
        return currentCurso
      }

      const updated = await repo.update(id, updateData as UpdateCursoDTO)

      if (!updated) {
        throw new CursoUpdateError('Falha ao atualizar curso')
      }

      return updated
    } catch (error) {
      if (error instanceof AppError) throw error
      throw this.throwUpdateError(error)
    }
  }

  private static throwCreateError(error: unknown): never {
    console.error('[CursoService] create error:', error)
    throw new CursoCreationError()
  }

  private static throwUpdateError(error: unknown): never {
    console.error('[CursoService] update error:', error)
    throw new CursoUpdateError()
  }

  private static validateMatrizVinculo(value: number): void {
    if (!Number.isInteger(value) || value < 1) {
      throw new AppError(
        ErrorCode.VALIDATION_ERROR,
        'Dados inválidos',
        HttpStatusCode.BAD_REQUEST,
        [
          {
            field: 'matrizVinculo',
            message: 'Matriz de vínculo deve ser um número inteiro positivo',
          },
        ],
      )
    }
  }

  private static async validateNomeMatrizUniqueness(
    nome: string,
    matrizVinculo: number,
    excludeId?: string,
    repo: CursoRepoMethods = CursoRepository,
  ): Promise<void> {
    const existing = await repo.findByNomeAndMatrizVinculo(nome, matrizVinculo)

    if (existing && (!excludeId || existing.id !== excludeId)) {
      throw new CursoNomeMatrizConflictError()
    }
  }

  private static validatePrazos(prazoIntegralizacao: number, prazoLimite: number): void {
    if (prazoLimite <= prazoIntegralizacao) {
      throw new AppError(
        ErrorCode.VALIDATION_ERROR,
        'Dados inválidos',
        HttpStatusCode.BAD_REQUEST,
        [
          {
            field: 'prazoLimiteIntegralizacaoSemestres',
            message: 'Prazo limite deve ser maior que o prazo de integralização',
          },
        ],
      )
    }
  }
}
