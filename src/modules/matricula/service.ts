import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'
import { CursoNotFoundError } from '@/modules/curso/errors'
import { CursoRepository } from '@/modules/curso/repository'
import { EstudanteNotFoundError } from '@/modules/estudante/errors'
import { EstudanteRepository } from '@/modules/estudante/repository'

import type { CreateMatriculaDTO, MatriculaResponseDTO, UpdateMatriculaDTO } from './dtos'

import {
  MatriculaCodigoConflictError,
  MatriculaCreationError,
  MatriculaDeleteError,
  MatriculaNotFoundError,
  MatriculaUpdateError,
} from './errors'
import { MatriculaRepository } from './repository'

export abstract class MatriculaService {
  static async createMatricula(data: CreateMatriculaDTO): Promise<MatriculaResponseDTO> {
    try {
      await this.validateForeignKeys(data.cursoId, data.estudanteId)
      await this.validateCodigoUniqueness(data.codigoMatricula)
      this.validatePorcentagem(data.integralizacaoPorcentagemDisciplinas)

      const created = await MatriculaRepository.create({
        atividadeComplementar: data.atividadeComplementar ?? false,
        codigoMatricula: data.codigoMatricula.trim(),
        cursoId: data.cursoId,
        dataIngresso: data.dataIngresso,
        dataProvavelConclusao: data.dataProvavelConclusao ?? null,
        estagio: data.estagio ?? false,
        estudanteId: data.estudanteId,
        integralizacaoPorcentagemDisciplinas: data.integralizacaoPorcentagemDisciplinas ?? '0.00',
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

  static async deleteMatricula(id: string): Promise<void> {
    const matricula = await MatriculaRepository.findById(id)

    if (!matricula) {
      throw new MatriculaNotFoundError()
    }

    const deleted = await MatriculaRepository.delete(id)

    if (!deleted) {
      throw new MatriculaDeleteError('Falha ao deletar matrícula')
    }
  }

  static async getAllMatriculas(): Promise<MatriculaResponseDTO[]> {
    return await MatriculaRepository.findAll()
  }

  static async getMatriculaById(id: string): Promise<MatriculaResponseDTO> {
    const matricula = await MatriculaRepository.findById(id)

    if (!matricula) {
      throw new MatriculaNotFoundError()
    }

    return matricula
  }

  static async updateMatricula(
    id: string,
    data: UpdateMatriculaDTO,
  ): Promise<MatriculaResponseDTO> {
    try {
      const currentMatricula = await MatriculaRepository.findById(id)

      if (!currentMatricula) {
        throw new MatriculaNotFoundError()
      }

      if (data.codigoMatricula !== undefined) {
        await this.validateCodigoUniqueness(data.codigoMatricula, id)
      }

      const updateData: Partial<UpdateMatriculaDTO> = {}

      if (data.atividadeComplementar !== undefined) {
        updateData.atividadeComplementar = data.atividadeComplementar
      }
      if (data.codigoMatricula !== undefined) {
        updateData.codigoMatricula = data.codigoMatricula.trim()
      }
      if (data.cursoId !== undefined) {
        await this.validateCursoExists(data.cursoId)
        updateData.cursoId = data.cursoId
      }
      if (data.dataIngresso !== undefined) {
        updateData.dataIngresso = data.dataIngresso
      }
      if (data.dataProvavelConclusao !== undefined) {
        updateData.dataProvavelConclusao = data.dataProvavelConclusao
      }
      if (data.estagio !== undefined) {
        updateData.estagio = data.estagio
      }
      if (data.estudanteId !== undefined) {
        await this.validateEstudanteExists(data.estudanteId)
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

      const updated = await MatriculaRepository.update(id, updateData as UpdateMatriculaDTO)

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

  private static async validateCodigoUniqueness(codigo: string, excludeId?: string): Promise<void> {
    const normalized = codigo.trim()
    const existing = await MatriculaRepository.findByCodigo(normalized)

    if (existing && (!excludeId || existing.id !== excludeId)) {
      throw new MatriculaCodigoConflictError()
    }
  }

  private static async validateCursoExists(cursoId: string): Promise<void> {
    const curso = await CursoRepository.findById(cursoId)

    if (!curso) {
      throw new CursoNotFoundError()
    }
  }

  private static async validateEstudanteExists(estudanteId: string): Promise<void> {
    const estudante = await EstudanteRepository.findById(estudanteId)

    if (!estudante) {
      throw new EstudanteNotFoundError()
    }
  }

  private static async validateForeignKeys(cursoId: string, estudanteId: string): Promise<void> {
    await this.validateCursoExists(cursoId)
    await this.validateEstudanteExists(estudanteId)
  }

  private static validatePorcentagem(value?: null | string): void {
    if (value === undefined || value === null) return

    const numero = Number.parseFloat(value)

    if (Number.isNaN(numero)) {
      throw new AppError(
        ErrorCode.VALIDATION_ERROR,
        'Porcentagem de integralização deve ser um número válido',
        HttpStatusCode.BAD_REQUEST,
        null,
      )
    }

    if (numero < 0 || numero > 100) {
      throw new AppError(
        ErrorCode.VALIDATION_ERROR,
        'Porcentagem de integralização deve estar entre 0.00 e 100.00',
        HttpStatusCode.BAD_REQUEST,
        null,
      )
    }
  }
}
