import { and, asc, count, eq } from 'drizzle-orm'

import { db } from '@/database/client'
import { curso as cursoTable, matricula as matriculaTable } from '@/database/schema'
import { CommonValidators } from '@/validation/validators'

import type { CreateCursoDTO, CursoResponseDTO, UpdateCursoDTO } from './dtos'

import { CURSO_SELECT_PUBLIC_FIELDS, toCursoResponse } from './mappers'

export abstract class CursoRepository {
  static async countMatriculas(cursoId: string): Promise<number> {
    CommonValidators.id(cursoId)

    const [result] = await db
      .select({ total: count() })
      .from(matriculaTable)
      .where(eq(matriculaTable.cursoId, cursoId))

    return result.total
  }

  static async create(data: CreateCursoDTO): Promise<CursoResponseDTO | null> {
    const [created] = await db.insert(cursoTable).values(data).returning(CURSO_SELECT_PUBLIC_FIELDS)

    return created ? toCursoResponse(created) : null
  }

  static async delete(id: string): Promise<boolean> {
    CommonValidators.id(id)

    const result = await db.delete(cursoTable).where(eq(cursoTable.id, id)).returning()

    return result.length > 0
  }

  static async findAll(): Promise<CursoResponseDTO[]> {
    const cursos = await db
      .select(CURSO_SELECT_PUBLIC_FIELDS)
      .from(cursoTable)
      .orderBy(asc(cursoTable.nome))

    return cursos.map(toCursoResponse)
  }

  static async findById(id: string): Promise<CursoResponseDTO | null> {
    CommonValidators.id(id)

    const [curso] = await db
      .select(CURSO_SELECT_PUBLIC_FIELDS)
      .from(cursoTable)
      .where(eq(cursoTable.id, id))

    return curso ? toCursoResponse(curso) : null
  }

  static async findByNomeAndMatrizVinculo(
    nome: string,
    matrizVinculo: number,
  ): Promise<CursoResponseDTO | null> {
    const [curso] = await db
      .select(CURSO_SELECT_PUBLIC_FIELDS)
      .from(cursoTable)
      .where(and(eq(cursoTable.nome, nome), eq(cursoTable.matrizVinculo, matrizVinculo)))

    return curso ? toCursoResponse(curso) : null
  }

  static async update(id: string, data: UpdateCursoDTO): Promise<CursoResponseDTO | null> {
    CommonValidators.id(id)

    const hasUpdatableField = Object.keys(data).some(
      (key) => data[key as keyof typeof data] !== undefined,
    )

    if (!hasUpdatableField) {
      return null
    }

    const [updated] = await db
      .update(cursoTable)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(cursoTable.id, id))
      .returning(CURSO_SELECT_PUBLIC_FIELDS)

    return updated ? toCursoResponse(updated) : null
  }
}
