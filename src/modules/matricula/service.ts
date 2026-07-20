import type { CursoResponseDTO } from '@/modules/curso/dtos'
import type { EstudanteResponseDTO } from '@/modules/estudante/dtos'

import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'
import { CursoNotFoundError } from '@/modules/curso/errors'
import { CursoRepository } from '@/modules/curso/repository'
import { EstudanteNotFoundError } from '@/modules/estudante/errors'
import { EstudanteRepository } from '@/modules/estudante/repository'
import { formatDateISO } from '@/validation/parse-date'

import type { CreateMatriculaDTO, MatriculaResponseDTO, UpdateMatriculaDTO } from './dtos'

import {
  MatriculaCodigoConflictError,
  MatriculaCreationError,
  MatriculaDeleteError,
  MatriculaNotFoundError,
  MatriculaUpdateError,
} from './errors'
import { MatriculaRepository } from './repository'

export interface CursoRepoMethods {
  findById(id: string): Promise<CursoResponseDTO | null>
}

export interface EstudanteRepoMethods {
  findById(id: string): Promise<EstudanteResponseDTO | null>
}

export interface MatriculaRepoMethods {
  create(data: CreateMatriculaDTO): Promise<MatriculaResponseDTO | null>
  delete(id: string): Promise<boolean>
  findAll(): Promise<MatriculaResponseDTO[]>
  findByCodigo(codigo: string): Promise<MatriculaResponseDTO | null>
  findById(id: string): Promise<MatriculaResponseDTO | null>
  update(id: string, data: UpdateMatriculaDTO): Promise<MatriculaResponseDTO | null>
}

export interface MatriculaServiceRepos {
  cursoRepo?: CursoRepoMethods
  estudanteRepo?: EstudanteRepoMethods
  matriculaRepo?: MatriculaRepoMethods
}

export abstract class MatriculaService {
  static async createMatricula(
    data: CreateMatriculaDTO,
    repos: MatriculaServiceRepos = {},
  ): Promise<MatriculaResponseDTO> {
    const {
      cursoRepo = CursoRepository,
      estudanteRepo = EstudanteRepository,
      matriculaRepo = MatriculaRepository,
    } = repos

    try {
      await this.validateForeignKeys(data.cursoId, data.estudanteId, cursoRepo, estudanteRepo)
      await this.validateCodigoUniqueness(data.codigoMatricula, undefined, matriculaRepo)
      this.validatePorcentagem(data.integralizacaoPorcentagemDisciplinas)

      const created = await matriculaRepo.create({
        atividadeComplementar: data.atividadeComplementar ?? false,
        codigoMatricula: data.codigoMatricula.trim(),
        cursoId: data.cursoId,
        dataIngresso: formatDateISO(data.dataIngresso) ?? data.dataIngresso,
        dataProvavelConclusao:
          formatDateISO(data.dataProvavelConclusao) ?? data.dataProvavelConclusao,
        estagio: data.estagio ?? false,
        estudanteId: data.estudanteId,
        integralizacaoPorcentagemDisciplinas: data.integralizacaoPorcentagemDisciplinas ?? 0.0,
        periodoAtual: data.periodoAtual,
        periodoEntrada: data.periodoEntrada.trim(),
        situacao: data.situacao ?? 'Em curso',
        tcc: data.tcc ?? false,
      })

      if (!created) {
        throw new MatriculaCreationError('Falha ao criar matrícula no banco')
      }

      return created
    } catch (error) {
      if (error instanceof AppError) throw error
      throw this.throwCreateError(error)
    }
  }

  static async deleteMatricula(
    id: string,
    matriculaRepo: MatriculaRepoMethods = MatriculaRepository,
  ): Promise<void> {
    const matricula = await matriculaRepo.findById(id)

    if (!matricula) {
      throw new MatriculaNotFoundError()
    }

    const deleted = await matriculaRepo.delete(id)

    if (!deleted) {
      throw new MatriculaDeleteError('Falha ao deletar matrícula')
    }
  }

  static async getAllMatriculas(
    matriculaRepo: MatriculaRepoMethods = MatriculaRepository,
  ): Promise<MatriculaResponseDTO[]> {
    return await matriculaRepo.findAll()
  }

  static async getMatriculaById(
    id: string,
    matriculaRepo: MatriculaRepoMethods = MatriculaRepository,
  ): Promise<MatriculaResponseDTO> {
    const matricula = await matriculaRepo.findById(id)

    if (!matricula) {
      throw new MatriculaNotFoundError()
    }

    return matricula
  }

  static async updateMatricula(
    id: string,
    data: UpdateMatriculaDTO,
    repos: MatriculaServiceRepos = {},
  ): Promise<MatriculaResponseDTO> {
    const {
      cursoRepo = CursoRepository,
      estudanteRepo = EstudanteRepository,
      matriculaRepo = MatriculaRepository,
    } = repos

    try {
      const currentMatricula = await matriculaRepo.findById(id)

      if (!currentMatricula) {
        throw new MatriculaNotFoundError()
      }

      if (data.codigoMatricula !== undefined) {
        await this.validateCodigoUniqueness(data.codigoMatricula, id, matriculaRepo)
      }

      const updateData: Partial<UpdateMatriculaDTO> = {}

      if (data.atividadeComplementar !== undefined) {
        updateData.atividadeComplementar = data.atividadeComplementar
      }
      if (data.codigoMatricula !== undefined) {
        updateData.codigoMatricula = data.codigoMatricula.trim()
      }
      if (data.cursoId !== undefined) {
        await this.validateCursoExists(data.cursoId, cursoRepo)
        updateData.cursoId = data.cursoId
      }
      if (data.dataIngresso !== undefined) {
        updateData.dataIngresso = formatDateISO(data.dataIngresso) ?? data.dataIngresso
      }
      if (data.dataProvavelConclusao !== undefined) {
        updateData.dataProvavelConclusao =
          formatDateISO(data.dataProvavelConclusao) ?? data.dataProvavelConclusao
      }
      if (data.estagio !== undefined) {
        updateData.estagio = data.estagio
      }
      if (data.estudanteId !== undefined) {
        await this.validateEstudanteExists(data.estudanteId, estudanteRepo)
        updateData.estudanteId = data.estudanteId
      }
      if (data.integralizacaoPorcentagemDisciplinas !== undefined) {
        this.validatePorcentagem(data.integralizacaoPorcentagemDisciplinas)
        updateData.integralizacaoPorcentagemDisciplinas = data.integralizacaoPorcentagemDisciplinas
      }
      if (data.periodoAtual !== undefined) {
        updateData.periodoAtual = data.periodoAtual
      }
      if (data.periodoEntrada !== undefined) {
        updateData.periodoEntrada = data.periodoEntrada.trim()
      }
      if (data.situacao !== undefined) {
        updateData.situacao = data.situacao
      }
      if (data.tcc !== undefined) {
        updateData.tcc = data.tcc
      }

      const hasUpdatableField = Object.keys(updateData).length > 0

      if (!hasUpdatableField) {
        return currentMatricula
      }

      const updated = await matriculaRepo.update(id, updateData as UpdateMatriculaDTO)

      if (!updated) {
        throw new MatriculaUpdateError('Falha ao atualizar matrícula')
      }

      return updated
    } catch (error) {
      if (error instanceof AppError) throw error
      throw this.throwUpdateError(error)
    }
  }

  private static throwCreateError(error: unknown): never {
    console.error('[MatriculaService] create error:', error)
    throw new MatriculaCreationError()
  }

  private static throwUpdateError(error: unknown): never {
    console.error('[MatriculaService] update error:', error)
    throw new MatriculaUpdateError()
  }

  private static async validateCodigoUniqueness(
    codigo: string,
    excludeId?: string,
    matriculaRepo: MatriculaRepoMethods = MatriculaRepository,
  ): Promise<void> {
    const normalized = codigo.trim()
    const existing = await matriculaRepo.findByCodigo(normalized)

    if (existing && (!excludeId || existing.id !== excludeId)) {
      throw new MatriculaCodigoConflictError()
    }
  }

  private static async validateCursoExists(
    cursoId: string,
    cursoRepo: CursoRepoMethods = CursoRepository,
  ): Promise<void> {
    const curso = await cursoRepo.findById(cursoId)

    if (!curso) {
      throw new CursoNotFoundError()
    }
  }

  private static async validateEstudanteExists(
    estudanteId: string,
    estudanteRepo: EstudanteRepoMethods = EstudanteRepository,
  ): Promise<void> {
    const estudante = await estudanteRepo.findById(estudanteId)

    if (!estudante) {
      throw new EstudanteNotFoundError()
    }
  }

  private static async validateForeignKeys(
    cursoId: string,
    estudanteId: string,
    cursoRepo: CursoRepoMethods = CursoRepository,
    estudanteRepo: EstudanteRepoMethods = EstudanteRepository,
  ): Promise<void> {
    await this.validateCursoExists(cursoId, cursoRepo)
    await this.validateEstudanteExists(estudanteId, estudanteRepo)
  }

  private static validatePorcentagem(value?: null | number): void {
    if (value === undefined || value === null) return

    if (Number.isNaN(value)) {
      throw new AppError(
        ErrorCode.VALIDATION_ERROR,
        'Porcentagem de integralização deve ser um número válido',
        HttpStatusCode.BAD_REQUEST,
        null,
      )
    }

    if (value < 0 || value > 100) {
      throw new AppError(
        ErrorCode.VALIDATION_ERROR,
        'Porcentagem de integralização deve estar entre 0 e 100',
        HttpStatusCode.BAD_REQUEST,
        null,
      )
    }
  }
}
