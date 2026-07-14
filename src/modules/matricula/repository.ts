import { desc, eq } from 'drizzle-orm'

import { db } from '@/database/client'
import { matricula as matriculaTable } from '@/database/schema'
import { CommonValidators } from '@/validation/validators'

import type { CreateMatriculaDTO, MatriculaResponseDTO, UpdateMatriculaDTO } from './dtos'

import { MATRICULA_SELECT_PUBLIC_FIELDS, toMatriculaResponse } from './mappers'

export abstract class MatriculaRepository {
  static async create(data: CreateMatriculaDTO): Promise<MatriculaResponseDTO | null> {
    CommonValidators.id(data.estudanteId)
    CommonValidators.id(data.cursoId)

    const [created] = await db
      .insert(matriculaTable)
      .values(data)
      .returning(MATRICULA_SELECT_PUBLIC_FIELDS)

    return created ? toMatriculaResponse(created) : null
  }

  static async delete(id: string): Promise<boolean> {
    CommonValidators.id(id)

    const result = await db.delete(matriculaTable).where(eq(matriculaTable.id, id)).returning()

    return result.length > 0
  }

  static async findAll(): Promise<MatriculaResponseDTO[]> {
    const matriculas = await db
      .select(MATRICULA_SELECT_PUBLIC_FIELDS)
      .from(matriculaTable)
      .orderBy(desc(matriculaTable.dataIngresso))

    return matriculas.map(toMatriculaResponse)
  }

  static async findByCodigo(codigo: string): Promise<MatriculaResponseDTO | null> {
    const [matricula] = await db
      .select(MATRICULA_SELECT_PUBLIC_FIELDS)
      .from(matriculaTable)
      .where(eq(matriculaTable.codigoMatricula, codigo))

    return matricula ? toMatriculaResponse(matricula) : null
  }

  static async findById(id: string): Promise<MatriculaResponseDTO | null> {
    CommonValidators.id(id)

    const [matricula] = await db
      .select(MATRICULA_SELECT_PUBLIC_FIELDS)
      .from(matriculaTable)
      .where(eq(matriculaTable.id, id))

    return matricula ? toMatriculaResponse(matricula) : null
  }

  static async update(id: string, data: UpdateMatriculaDTO): Promise<MatriculaResponseDTO | null> {
    CommonValidators.id(id)

    const hasUpdatableField = Object.keys(data).some(
      (key) => data[key as keyof typeof data] !== undefined,
    )

    if (!hasUpdatableField) {
      return null
    }

    const [updated] = await db
      .update(matriculaTable)
      .set({ ...data, ultimaModificacaoStatus: new Date(), updatedAt: new Date() })
      .where(eq(matriculaTable.id, id))
      .returning(MATRICULA_SELECT_PUBLIC_FIELDS)

    return updated ? toMatriculaResponse(updated) : null
  }
}
