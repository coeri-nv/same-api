import { desc, eq } from 'drizzle-orm'

import { db } from '@/database/client'
import { estagio as estagioTable } from '@/database/schema'
import { CommonValidators } from '@/validation/validators'

import type { CreateEstagioDTO, EstagioResponseDTO, UpdateEstagioDTO } from './dtos'

import { ESTAGIO_SELECT_PUBLIC_FIELDS, toEstagioResponse } from './mappers'

export abstract class EstagioRepository {
  static async create(data: CreateEstagioDTO): Promise<EstagioResponseDTO | null> {
    const [created] = await db
      .insert(estagioTable)
      .values(data)
      .returning(ESTAGIO_SELECT_PUBLIC_FIELDS)

    return created ? toEstagioResponse(created) : null
  }

  static async delete(id: string): Promise<boolean> {
    CommonValidators.id(id)

    const result = await db.delete(estagioTable).where(eq(estagioTable.id, id)).returning()

    return result.length > 0
  }

  static async findAll(): Promise<EstagioResponseDTO[]> {
    const records = await db
      .select(ESTAGIO_SELECT_PUBLIC_FIELDS)
      .from(estagioTable)
      .orderBy(desc(estagioTable.createdAt))

    return records.map(toEstagioResponse)
  }

  static async findByCodigoExterno(codigoExterno: number): Promise<EstagioResponseDTO | null> {
    const [record] = await db
      .select(ESTAGIO_SELECT_PUBLIC_FIELDS)
      .from(estagioTable)
      .where(eq(estagioTable.codigoExterno, codigoExterno))

    return record ? toEstagioResponse(record) : null
  }

  static async findById(id: string): Promise<EstagioResponseDTO | null> {
    CommonValidators.id(id)

    const [record] = await db
      .select(ESTAGIO_SELECT_PUBLIC_FIELDS)
      .from(estagioTable)
      .where(eq(estagioTable.id, id))

    return record ? toEstagioResponse(record) : null
  }

  static async update(id: string, data: UpdateEstagioDTO): Promise<EstagioResponseDTO | null> {
    CommonValidators.id(id)

    const hasUpdatableField = Object.keys(data).some(
      (key) => data[key as keyof typeof data] !== undefined,
    )

    if (!hasUpdatableField) {
      return null
    }

    const [updated] = await db
      .update(estagioTable)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(estagioTable.id, id))
      .returning(ESTAGIO_SELECT_PUBLIC_FIELDS)

    return updated ? toEstagioResponse(updated) : null
  }
}
