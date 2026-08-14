import { and, desc, eq } from 'drizzle-orm'

import { db } from '@/database/client'
import {
  estudante as estudanteTable,
  frequencia as frequenciaTable,
  matricula as matriculaTable,
} from '@/database/schema'
import { CommonValidators } from '@/validation/validators'

import type {
  CreateFrequenciaDTO,
  FrequenciaComEstudanteDTO,
  FrequenciaResponseDTO,
  UpdateFrequenciaDTO,
} from './dtos'

import {
  FREQUENCIA_SELECT_PUBLIC_FIELDS,
  toFrequenciaComEstudanteResponse,
  toFrequenciaResponse,
} from './mappers'

export abstract class FrequenciaRepository {
  static async create(data: CreateFrequenciaDTO): Promise<FrequenciaResponseDTO | null> {
    CommonValidators.id(data.estudanteId)
    CommonValidators.id(data.cursoId)
    CommonValidators.id(data.matriculaId)

    const [created] = await db
      .insert(frequenciaTable)
      .values(data)
      .returning(FREQUENCIA_SELECT_PUBLIC_FIELDS)

    return created ? toFrequenciaResponse(created) : null
  }

  static async delete(id: string): Promise<boolean> {
    CommonValidators.id(id)

    const result = await db.delete(frequenciaTable).where(eq(frequenciaTable.id, id)).returning()

    return result.length > 0
  }

  static async findAll(): Promise<FrequenciaComEstudanteDTO[]> {
    const records = await db
      .select({
        ...FREQUENCIA_SELECT_PUBLIC_FIELDS,
        estudante: {
          id: estudanteTable.id,
          nome: estudanteTable.nome,
        },
        matricula: {
          codigoMatricula: matriculaTable.codigoMatricula,
        },
      })
      .from(frequenciaTable)
      .innerJoin(estudanteTable, eq(frequenciaTable.estudanteId, estudanteTable.id))
      .innerJoin(matriculaTable, eq(frequenciaTable.matriculaId, matriculaTable.id))
      .orderBy(desc(frequenciaTable.createdAt))

    return records.map((r) =>
      toFrequenciaComEstudanteResponse(r as Parameters<typeof toFrequenciaComEstudanteResponse>[0]),
    )
  }

  static async findById(id: string): Promise<FrequenciaComEstudanteDTO | null> {
    CommonValidators.id(id)

    const [record] = await db
      .select({
        ...FREQUENCIA_SELECT_PUBLIC_FIELDS,
        estudante: {
          id: estudanteTable.id,
          nome: estudanteTable.nome,
        },
        matricula: {
          codigoMatricula: matriculaTable.codigoMatricula,
        },
      })
      .from(frequenciaTable)
      .innerJoin(estudanteTable, eq(frequenciaTable.estudanteId, estudanteTable.id))
      .innerJoin(matriculaTable, eq(frequenciaTable.matriculaId, matriculaTable.id))
      .where(eq(frequenciaTable.id, id))

    return record
      ? toFrequenciaComEstudanteResponse(
          record as Parameters<typeof toFrequenciaComEstudanteResponse>[0],
        )
      : null
  }

  static async findByMatriculaAndUC(
    matriculaId: string,
    unidadeCurricular: string,
  ): Promise<FrequenciaResponseDTO | null> {
    CommonValidators.id(matriculaId)

    const [record] = await db
      .select(FREQUENCIA_SELECT_PUBLIC_FIELDS)
      .from(frequenciaTable)
      .where(
        and(
          eq(frequenciaTable.matriculaId, matriculaId),
          eq(frequenciaTable.unidadeCurricular, unidadeCurricular),
        ),
      )

    return record ? toFrequenciaResponse(record) : null
  }

  static async update(
    id: string,
    data: UpdateFrequenciaDTO,
  ): Promise<FrequenciaResponseDTO | null> {
    CommonValidators.id(id)

    const hasUpdatableField = Object.keys(data).some(
      (key) => data[key as keyof typeof data] !== undefined,
    )

    if (!hasUpdatableField) {
      return null
    }

    const [updated] = await db
      .update(frequenciaTable)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(frequenciaTable.id, id))
      .returning(FREQUENCIA_SELECT_PUBLIC_FIELDS)

    return updated ? toFrequenciaResponse(updated) : null
  }
}
