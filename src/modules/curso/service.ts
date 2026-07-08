import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'

import type { CreateCursoDTO, CursoResponseDTO, UpdateCursoDTO } from './dtos'

import { sanitizeString } from '../../validation/sanitize'
import {
  CursoCreationError,
  CursoDeleteError,
  CursoHasMatriculasError,
  CursoNotFoundError,
  CursoUpdateError,
} from './errors'
import { CursoRepository } from './repository'

export abstract class CursoService {
  static async createCurso(data: CreateCursoDTO): Promise<CursoResponseDTO> {
    try {
      this.validatePrazos(
        data.prazoIntegralizacaoSemestres,
        data.prazoLimiteIntegralizacaoSemestres,
      )

      const created = await CursoRepository.create({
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

  static async deleteCurso(id: string): Promise<void> {
    const curso = await CursoRepository.findById(id)

    if (!curso) {
      throw new CursoNotFoundError()
    }

    const matriculasCount = await CursoRepository.countMatriculas(id)

    if (matriculasCount > 0) {
      throw new CursoHasMatriculasError()
    }

    const deleted = await CursoRepository.delete(id)

    if (!deleted) {
      throw new CursoDeleteError('Falha ao deletar curso')
    }
  }

  static async getAllCursos(): Promise<CursoResponseDTO[]> {
    return await CursoRepository.findAll()
  }

  static async getCursoById(id: string): Promise<CursoResponseDTO> {
    const curso = await CursoRepository.findById(id)

    if (!curso) {
      throw new CursoNotFoundError()
    }

    return curso
  }

  static async updateCurso(id: string, data: UpdateCursoDTO): Promise<CursoResponseDTO> {
    try {
      const currentCurso = await CursoRepository.findById(id)

      if (!currentCurso) {
        throw new CursoNotFoundError()
      }

      const updateData: Partial<UpdateCursoDTO> = {}

      if (data.nome !== undefined) {
        updateData.nome = sanitizeString(data.nome)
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

      const updated = await CursoRepository.update(id, updateData as UpdateCursoDTO)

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
