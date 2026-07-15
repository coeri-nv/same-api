import { eq } from 'drizzle-orm'

import { db } from '@/database/client'
import { estudante as estudanteTable } from '@/database/schema'
import { toMatriculaComCursoResponse } from '@/modules/matricula/mappers'
import { CommonValidators } from '@/validation/validators'

import type {
  CreateEstudanteDTO,
  EstudanteComMatriculasDTO,
  EstudanteResponseDTO,
  UpdateEstudanteDTO,
} from './dtos'

import { ESTUDANTE_SELECT_PUBLIC_FIELDS, toEstudanteResponse, withMatriculas } from './mappers'

export abstract class EstudanteRepository {
  static async create(data: CreateEstudanteDTO): Promise<EstudanteResponseDTO | null> {
    CommonValidators.email(data.email)

    const [created] = await db
      .insert(estudanteTable)
      .values(data)
      .returning(ESTUDANTE_SELECT_PUBLIC_FIELDS)

    return created ? toEstudanteResponse(created) : null
  }

  static async delete(id: string): Promise<boolean> {
    CommonValidators.id(id)

    const result = await db.delete(estudanteTable).where(eq(estudanteTable.id, id)).returning()

    return result.length > 0
  }

  static async findAll(): Promise<EstudanteComMatriculasDTO[]> {
    const result = await db.query.estudante.findMany({
      orderBy: (estudante, { asc }) => [asc(estudante.nome)],
      with: {
        matriculas: {
          with: {
            curso: true,
          },
        },
      },
    })

    return result
      .filter((row) => row.matriculas.length > 0)
      .map((row) =>
        withMatriculas(toEstudanteResponse(row), row.matriculas.map(toMatriculaComCursoResponse)),
      )
  }

  static async findByEmail(email: string): Promise<EstudanteResponseDTO | null> {
    CommonValidators.email(email)

    const [estudante] = await db
      .select(ESTUDANTE_SELECT_PUBLIC_FIELDS)
      .from(estudanteTable)
      .where(eq(estudanteTable.email, email))

    return estudante ? toEstudanteResponse(estudante) : null
  }

  static async findById(id: string): Promise<EstudanteComMatriculasDTO | null> {
    CommonValidators.id(id)

    const result = await db.query.estudante.findFirst({
      where: eq(estudanteTable.id, id),
      with: {
        matriculas: {
          with: {
            curso: true,
          },
        },
      },
    })

    if (!result) return null

    return withMatriculas(
      toEstudanteResponse(result),
      result.matriculas.map(toMatriculaComCursoResponse),
    )
  }

  static async update(id: string, data: UpdateEstudanteDTO): Promise<EstudanteResponseDTO | null> {
    CommonValidators.id(id)

    const hasUpdatableField = Object.keys(data).some(
      (key) => data[key as keyof typeof data] !== undefined,
    )

    if (!hasUpdatableField) {
      return null
    }

    const [updated] = await db
      .update(estudanteTable)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(estudanteTable.id, id))
      .returning(ESTUDANTE_SELECT_PUBLIC_FIELDS)

    return updated ? toEstudanteResponse(updated) : null
  }
}
