import type {
  CreateEstudanteDTO,
  EstudanteComMatriculasDTO,
  EstudanteResponseDTO,
  UpdateEstudanteDTO,
} from './dtos'

import { sanitizeString } from '../../validation/sanitize'
import {
  EstudanteCreationError,
  EstudanteDeleteError,
  EstudanteEmailConflictError,
  EstudanteNotFoundError,
  EstudanteUpdateError,
} from './errors'
import { EstudanteRepository } from './repository'

export abstract class EstudanteService {
  static async createEstudante(data: CreateEstudanteDTO): Promise<EstudanteResponseDTO> {
    try {
      await this.validateEmailUniqueness(data.email)

      const created = await EstudanteRepository.create({
        celular: data.celular ? sanitizeString(data.celular) : null,
        email: data.email.toLowerCase().trim(),
        nome: sanitizeString(data.nome),
        nomeSocial: data.nomeSocial ? sanitizeString(data.nomeSocial) : null,
      })

      if (!created) {
        throw new EstudanteCreationError('Falha ao criar estudante no banco')
      }

      return created
    } catch (error) {
      if (error instanceof EstudanteEmailConflictError || error instanceof EstudanteCreationError) {
        throw error
      }
      throw this.throwCreateError(error)
    }
  }

  static async deleteEstudante(id: string): Promise<void> {
    const estudante = await EstudanteRepository.findById(id)

    if (!estudante) {
      throw new EstudanteNotFoundError()
    }

    const deleted = await EstudanteRepository.delete(id)

    if (!deleted) {
      throw new EstudanteDeleteError('Falha ao deletar estudante')
    }
  }

  static async getAllEstudantes(): Promise<EstudanteComMatriculasDTO[]> {
    return await EstudanteRepository.findAll()
  }

  static async getEstudanteById(id: string): Promise<EstudanteComMatriculasDTO> {
    const estudante = await EstudanteRepository.findById(id)

    if (!estudante) {
      throw new EstudanteNotFoundError()
    }

    return estudante
  }

  static async updateEstudante(
    id: string,
    data: UpdateEstudanteDTO,
  ): Promise<EstudanteResponseDTO> {
    try {
      const currentEstudante = await EstudanteRepository.findById(id)

      if (!currentEstudante) {
        throw new EstudanteNotFoundError()
      }

      if (data.email !== undefined) {
        await this.validateEmailUniqueness(data.email, id)
      }

      const updateData: Partial<UpdateEstudanteDTO> = {}

      if (data.email !== undefined) {
        updateData.email = data.email.toLowerCase().trim()
      }

      if (data.nome !== undefined) {
        updateData.nome = sanitizeString(data.nome)
      }

      if (data.nomeSocial !== undefined) {
        updateData.nomeSocial = data.nomeSocial ? sanitizeString(data.nomeSocial) : null
      }

      if (data.celular !== undefined) {
        updateData.celular = data.celular ? sanitizeString(data.celular) : null
      }

      const hasUpdatableField = Object.keys(updateData).length > 0

      if (!hasUpdatableField) {
        return currentEstudante
      }

      const updated = await EstudanteRepository.update(id, updateData as UpdateEstudanteDTO)

      if (!updated) {
        throw new EstudanteUpdateError('Falha ao atualizar estudante')
      }

      return updated
    } catch (error) {
      if (error instanceof EstudanteEmailConflictError || error instanceof EstudanteNotFoundError) {
        throw error
      }
      if (error instanceof EstudanteUpdateError) throw error
      throw this.throwUpdateError(error)
    }
  }

  private static throwCreateError(error: unknown): never {
    console.error('[EstudanteService] create error:', error)
    throw new EstudanteCreationError()
  }

  private static throwUpdateError(error: unknown): never {
    console.error('[EstudanteService] update error:', error)
    throw new EstudanteUpdateError()
  }

  private static async validateEmailUniqueness(email: string, excludeId?: string): Promise<void> {
    const emailNormalized = email.toLowerCase().trim()
    const existing = await EstudanteRepository.findByEmail(emailNormalized)

    if (existing && (!excludeId || existing.id !== excludeId)) {
      throw new EstudanteEmailConflictError()
    }
  }
}
