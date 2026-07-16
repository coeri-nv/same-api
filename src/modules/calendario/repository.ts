import { and, asc, eq, gte, lte, ne } from 'drizzle-orm'

import { db } from '@/database/client'
import { calendario as calendarioTable } from '@/database/schema'
import { CommonValidators } from '@/validation/validators'

import type { CalendarioResponseDTO, CreateCalendarioDTO, UpdateCalendarioDTO } from './dtos'

import { CALENDARIO_SELECT_PUBLIC_FIELDS, toCalendarioResponse } from './mappers'

export abstract class CalendarioRepository {
  static async create(data: CreateCalendarioDTO): Promise<CalendarioResponseDTO | null> {
    const [created] = await db
      .insert(calendarioTable)
      .values(data)
      .returning(CALENDARIO_SELECT_PUBLIC_FIELDS)

    return created ? toCalendarioResponse(created) : null
  }

  static async delete(id: string): Promise<boolean> {
    CommonValidators.id(id)

    const result = await db.delete(calendarioTable).where(eq(calendarioTable.id, id)).returning()

    return result.length > 0
  }

  static async findAll(): Promise<CalendarioResponseDTO[]> {
    const calendarios = await db
      .select(CALENDARIO_SELECT_PUBLIC_FIELDS)
      .from(calendarioTable)
      .orderBy(asc(calendarioTable.dataInicio))

    return calendarios.map(toCalendarioResponse)
  }

  static async findById(id: string): Promise<CalendarioResponseDTO | null> {
    CommonValidators.id(id)

    const [calendario] = await db
      .select(CALENDARIO_SELECT_PUBLIC_FIELDS)
      .from(calendarioTable)
      .where(eq(calendarioTable.id, id))

    return calendario ? toCalendarioResponse(calendario) : null
  }

  static async findBySemestre(semestre: string): Promise<CalendarioResponseDTO | null> {
    const [calendario] = await db
      .select(CALENDARIO_SELECT_PUBLIC_FIELDS)
      .from(calendarioTable)
      .where(eq(calendarioTable.semestre, semestre))

    return calendario ? toCalendarioResponse(calendario) : null
  }

  static async findOverlapping(
    dataInicio: string,
    dataFim: string,
    excludeId?: string,
  ): Promise<CalendarioResponseDTO[]> {
    const conditions = [
      lte(calendarioTable.dataInicio, dataFim),
      gte(calendarioTable.dataFim, dataInicio),
    ]

    if (excludeId) {
      conditions.push(ne(calendarioTable.id, excludeId))
    }

    const calendarios = await db
      .select(CALENDARIO_SELECT_PUBLIC_FIELDS)
      .from(calendarioTable)
      .where(and(...conditions))

    return calendarios.map(toCalendarioResponse)
  }

  static async update(
    id: string,
    data: UpdateCalendarioDTO,
  ): Promise<CalendarioResponseDTO | null> {
    CommonValidators.id(id)

    const hasUpdatableField = Object.keys(data).some(
      (key) => data[key as keyof typeof data] !== undefined,
    )

    if (!hasUpdatableField) {
      return null
    }

    const [updated] = await db
      .update(calendarioTable)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(calendarioTable.id, id))
      .returning(CALENDARIO_SELECT_PUBLIC_FIELDS)

    return updated ? toCalendarioResponse(updated) : null
  }
}
