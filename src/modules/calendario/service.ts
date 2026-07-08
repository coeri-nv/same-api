import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'

import type { CalendarioResponseDTO, CreateCalendarioDTO, UpdateCalendarioDTO } from './dtos'

import { sanitizeString } from '../../validation/sanitize'
import {
  CalendarioCreationError,
  CalendarioDeleteError,
  CalendarioNotFoundError,
  CalendarioSemestreConflictError,
  CalendarioUpdateError,
} from './errors'
import { CalendarioRepository } from './repository'

export abstract class CalendarioService {
  static async createCalendario(data: CreateCalendarioDTO): Promise<CalendarioResponseDTO> {
    try {
      this.validateDateRange(data.dataInicio, data.dataFim)
      await this.validateSemestreUniqueness(data.semestre)

      const created = await CalendarioRepository.create({
        dataFim: data.dataFim,
        dataInicio: data.dataInicio,
        semestre: sanitizeString(data.semestre),
      })

      if (!created) {
        throw new CalendarioCreationError('Falha ao criar calendário no banco')
      }

      return created
    } catch (error) {
      if (error instanceof AppError) throw error
      throw this.throwCreateError(error)
    }
  }

  static async deleteCalendario(id: string): Promise<void> {
    const calendario = await CalendarioRepository.findById(id)

    if (!calendario) {
      throw new CalendarioNotFoundError()
    }

    const deleted = await CalendarioRepository.delete(id)

    if (!deleted) {
      throw new CalendarioDeleteError('Falha ao deletar calendário')
    }
  }

  static async getAllCalendarios(): Promise<CalendarioResponseDTO[]> {
    return await CalendarioRepository.findAll()
  }

  static async getCalendarioById(id: string): Promise<CalendarioResponseDTO> {
    const calendario = await CalendarioRepository.findById(id)

    if (!calendario) {
      throw new CalendarioNotFoundError()
    }

    return calendario
  }

  static async updateCalendario(
    id: string,
    data: UpdateCalendarioDTO,
  ): Promise<CalendarioResponseDTO> {
    try {
      const currentCalendario = await CalendarioRepository.findById(id)

      if (!currentCalendario) {
        throw new CalendarioNotFoundError()
      }

      const updateData: Partial<UpdateCalendarioDTO> = {}

      if (data.semestre !== undefined) {
        await this.validateSemestreUniqueness(data.semestre, id)
        updateData.semestre = sanitizeString(data.semestre)
      }

      if (data.dataInicio !== undefined || data.dataFim !== undefined) {
        this.validateDateRange(
          data.dataInicio ?? currentCalendario.dataInicio,
          data.dataFim ?? currentCalendario.dataFim,
        )
      }

      if (data.dataInicio !== undefined) {
        updateData.dataInicio = data.dataInicio
      }

      if (data.dataFim !== undefined) {
        updateData.dataFim = data.dataFim
      }

      const hasUpdatableField = Object.keys(updateData).length > 0

      if (!hasUpdatableField) {
        return currentCalendario
      }

      const updated = await CalendarioRepository.update(id, updateData as UpdateCalendarioDTO)

      if (!updated) {
        throw new CalendarioUpdateError('Falha ao atualizar calendário')
      }

      return updated
    } catch (error) {
      if (error instanceof AppError) throw error
      throw this.throwUpdateError(error)
    }
  }

  private static throwCreateError(error: unknown): never {
    console.error('[CalendarioService] create error:', error)
    throw new CalendarioCreationError()
  }

  private static throwUpdateError(error: unknown): never {
    console.error('[CalendarioService] update error:', error)
    throw new CalendarioUpdateError()
  }

  private static validateDateRange(dataInicio: string, dataFim: string): void {
    const inicio = new Date(dataInicio)
    const fim = new Date(dataFim)

    if (Number.isNaN(inicio.getTime())) {
      throw new AppError(
        ErrorCode.VALIDATION_ERROR,
        'Dados inválidos',
        HttpStatusCode.BAD_REQUEST,
        [{ field: 'dataInicio', message: 'Data de início inválida' }],
      )
    }

    if (Number.isNaN(fim.getTime())) {
      throw new AppError(
        ErrorCode.VALIDATION_ERROR,
        'Dados inválidos',
        HttpStatusCode.BAD_REQUEST,
        [{ field: 'dataFim', message: 'Data de fim inválida' }],
      )
    }

    if (fim <= inicio) {
      throw new AppError(
        ErrorCode.VALIDATION_ERROR,
        'Dados inválidos',
        HttpStatusCode.BAD_REQUEST,
        [
          {
            field: 'dataFim',
            message: 'Data de fim deve ser posterior à data de início',
          },
        ],
      )
    }
  }

  private static async validateSemestreUniqueness(
    semestre: string,
    excludeId?: string,
  ): Promise<void> {
    const semestreNormalized = sanitizeString(semestre)
    const existing = await CalendarioRepository.findBySemestre(semestreNormalized)

    if (existing && (!excludeId || existing.id !== excludeId)) {
      throw new CalendarioSemestreConflictError()
    }
  }
}
