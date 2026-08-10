import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'

import type { CalendarioResponseDTO, CreateCalendarioDTO, UpdateCalendarioDTO } from './dtos'

import { formatDateISO, parseDateFlexivel } from '../../validation/parse-date'
import { sanitizeString } from '../../validation/sanitize'
import {
  CalendarioCreationError,
  CalendarioDeleteError,
  CalendarioNotFoundError,
  CalendarioSemestreConflictError,
  CalendarioUpdateError,
} from './errors'
import { CalendarioRepository } from './repository'

/** Duração mínima de um semestre válido (dias). */
const MIN_SEMESTRE_DURATION_DAYS = 30

export interface CalendarioRepoMethods {
  create(data: CreateCalendarioDTO): Promise<CalendarioResponseDTO | null>
  delete(id: string): Promise<boolean>
  findAll(): Promise<CalendarioResponseDTO[]>
  findById(id: string): Promise<CalendarioResponseDTO | null>
  findBySemestre(semestre: string): Promise<CalendarioResponseDTO | null>
  findOverlapping(
    dataInicio: string,
    dataFim: string,
    excludeId?: string,
  ): Promise<CalendarioResponseDTO[]>
  update(id: string, data: UpdateCalendarioDTO): Promise<CalendarioResponseDTO | null>
}

export abstract class CalendarioService {
  static async createCalendario(
    data: CreateCalendarioDTO,
    repo: CalendarioRepoMethods = CalendarioRepository,
  ): Promise<CalendarioResponseDTO> {
    try {
      const dataInicio = formatDateISO(data.dataInicio) ?? data.dataInicio
      const dataFim = formatDateISO(data.dataFim) ?? data.dataFim

      this.validateDateRange(dataInicio, dataFim)
      await this.validateSemestreUniqueness(data.semestre, undefined, repo)
      await this.validateDateOverlap(dataInicio, dataFim, undefined, repo)

      const created = await repo.create({
        dataFim,
        dataInicio,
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

  static async deleteCalendario(
    id: string,
    repo: CalendarioRepoMethods = CalendarioRepository,
  ): Promise<void> {
    const calendario = await repo.findById(id)

    if (!calendario) {
      throw new CalendarioNotFoundError()
    }

    const deleted = await repo.delete(id)

    if (!deleted) {
      throw new CalendarioDeleteError('Falha ao deletar calendário')
    }
  }

  static async getAllCalendarios(
    repo: CalendarioRepoMethods = CalendarioRepository,
  ): Promise<CalendarioResponseDTO[]> {
    return await repo.findAll()
  }

  static async getCalendarioById(
    id: string,
    repo: CalendarioRepoMethods = CalendarioRepository,
  ): Promise<CalendarioResponseDTO> {
    const calendario = await repo.findById(id)

    if (!calendario) {
      throw new CalendarioNotFoundError()
    }

    return calendario
  }

  static async updateCalendario(
    id: string,
    data: UpdateCalendarioDTO,
    repo: CalendarioRepoMethods = CalendarioRepository,
  ): Promise<CalendarioResponseDTO> {
    try {
      const currentCalendario = await repo.findById(id)

      if (!currentCalendario) {
        throw new CalendarioNotFoundError()
      }

      const updateData: Partial<UpdateCalendarioDTO> = {}

      if (data.semestre !== undefined) {
        await this.validateSemestreUniqueness(data.semestre, id, repo)
        updateData.semestre = sanitizeString(data.semestre)
      }

      if (data.dataInicio !== undefined || data.dataFim !== undefined) {
        const effectiveDataInicio =
          formatDateISO(data.dataInicio ?? currentCalendario.dataInicio) ??
          data.dataInicio ??
          currentCalendario.dataInicio
        const effectiveDataFim =
          formatDateISO(data.dataFim ?? currentCalendario.dataFim) ??
          data.dataFim ??
          currentCalendario.dataFim

        this.validateDateRange(effectiveDataInicio, effectiveDataFim)
        await this.validateDateOverlap(effectiveDataInicio, effectiveDataFim, id, repo)
      }

      if (data.dataInicio !== undefined) {
        updateData.dataInicio = formatDateISO(data.dataInicio) ?? data.dataInicio
      }

      if (data.dataFim !== undefined) {
        updateData.dataFim = formatDateISO(data.dataFim) ?? data.dataFim
      }

      const hasUpdatableField = Object.keys(updateData).length > 0

      if (!hasUpdatableField) {
        return currentCalendario
      }

      const updated = await repo.update(id, updateData as UpdateCalendarioDTO)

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

  private static async validateDateOverlap(
    dataInicio: string,
    dataFim: string,
    excludeId?: string,
    repo: CalendarioRepoMethods = CalendarioRepository,
  ): Promise<void> {
    const overlapping = await repo.findOverlapping(dataInicio, dataFim, excludeId)

    if (overlapping.length > 0) {
      throw new AppError(
        ErrorCode.VALIDATION_ERROR,
        'Dados inválidos',
        HttpStatusCode.BAD_REQUEST,
        [
          {
            field: 'dataInicio',
            message: 'As datas informadas se sobrepõem a um calendário já existente',
          },
          {
            field: 'dataFim',
            message: 'As datas informadas se sobrepõem a um calendário já existente',
          },
        ],
      )
    }
  }

  private static validateDateRange(dataInicio: string, dataFim: string): void {
    const inicio = parseDateFlexivel(dataInicio)
    const fim = parseDateFlexivel(dataFim)

    if (!inicio) {
      throw new AppError(
        ErrorCode.VALIDATION_ERROR,
        'Dados inválidos',
        HttpStatusCode.BAD_REQUEST,
        [{ field: 'dataInicio', message: 'Data de início inválida' }],
      )
    }

    if (!fim) {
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

    const durationDays = (fim.getTime() - inicio.getTime()) / (1000 * 60 * 60 * 24)

    if (durationDays < MIN_SEMESTRE_DURATION_DAYS) {
      throw new AppError(
        ErrorCode.VALIDATION_ERROR,
        'Dados inválidos',
        HttpStatusCode.BAD_REQUEST,
        [
          {
            field: 'dataFim',
            message: `Duração mínima do semestre é de ${MIN_SEMESTRE_DURATION_DAYS} dias`,
          },
        ],
      )
    }
  }

  private static async validateSemestreUniqueness(
    semestre: string,
    excludeId?: string,
    repo: CalendarioRepoMethods = CalendarioRepository,
  ): Promise<void> {
    const semestreNormalized = sanitizeString(semestre)
    const existing = await repo.findBySemestre(semestreNormalized)

    if (existing && (!excludeId || existing.id !== excludeId)) {
      throw new CalendarioSemestreConflictError()
    }
  }
}
