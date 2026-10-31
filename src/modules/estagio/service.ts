import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'
import { formatDateISO } from '@/validation/parse-date'
import { sanitizeString } from '@/validation/sanitize'

import type { CreateEstagioDTO, EstagioResponseDTO, UpdateEstagioDTO } from './dtos'

import {
  EstagioCodigoExternoConflictError,
  EstagioCreationError,
  EstagioDeleteError,
  EstagioNotFoundError,
  EstagioUpdateError,
} from './errors'
import { EstagioRepository } from './repository'

/**
 * Limites de tamanho das colunas de texto — espelham o snapshot textual da
 * tabela `estagio` (varchars) definido no schema do Drizzle.
 */
const LIMITE_PADRAO_TEXTO = 255
const LIMITE_CODIGO_CURSO = 10
const LIMITE_SITUACAO = 50
const LIMITE_TIPO = 50

export interface EstagioRepoMethods {
  create(data: CreateEstagioDTO): Promise<EstagioResponseDTO | null>
  delete(id: string): Promise<boolean>
  findAll(): Promise<EstagioResponseDTO[]>
  findByCodigoExterno(codigoExterno: number): Promise<EstagioResponseDTO | null>
  findById(id: string): Promise<EstagioResponseDTO | null>
  update(id: string, data: UpdateEstagioDTO): Promise<EstagioResponseDTO | null>
}

export interface EstagioServiceRepos {
  estagioRepo?: EstagioRepoMethods
}

export abstract class EstagioService {
  static async createEstagio(
    data: CreateEstagioDTO,
    repos: EstagioServiceRepos = {},
  ): Promise<EstagioResponseDTO> {
    const { estagioRepo = EstagioRepository } = repos

    try {
      this.validateCodigoExterno(data.codigoExterno)
      await this.validateCodigoExternoUnico(data.codigoExterno, undefined, estagioRepo)

      const createData = this.buildEstagioData(data)

      const created = await estagioRepo.create(createData)

      if (!created) {
        throw new EstagioCreationError('Falha ao criar estágio no banco')
      }

      return created
    } catch (error) {
      if (error instanceof AppError) throw error
      throw this.throwCreateError(error)
    }
  }

  static async deleteEstagio(
    id: string,
    estagioRepo: EstagioRepoMethods = EstagioRepository,
  ): Promise<void> {
    const estagio = await estagioRepo.findById(id)

    if (!estagio) {
      throw new EstagioNotFoundError()
    }

    const deleted = await estagioRepo.delete(id)

    if (!deleted) {
      throw new EstagioDeleteError('Falha ao deletar estágio')
    }
  }

  static async getAllEstagios(
    estagioRepo: EstagioRepoMethods = EstagioRepository,
  ): Promise<EstagioResponseDTO[]> {
    return await estagioRepo.findAll()
  }

  static async getEstagioById(
    id: string,
    estagioRepo: EstagioRepoMethods = EstagioRepository,
  ): Promise<EstagioResponseDTO> {
    const estagio = await estagioRepo.findById(id)

    if (!estagio) {
      throw new EstagioNotFoundError()
    }

    return estagio
  }

  static async updateEstagio(
    id: string,
    data: UpdateEstagioDTO,
    repos: EstagioServiceRepos = {},
  ): Promise<EstagioResponseDTO> {
    const { estagioRepo = EstagioRepository } = repos

    try {
      const currentEstagio = await estagioRepo.findById(id)

      if (!currentEstagio) {
        throw new EstagioNotFoundError()
      }

      const updateData: UpdateEstagioDTO = {}

      if (data.cargaHoraria !== undefined) {
        this.validateCargaHoraria(data.cargaHoraria)
        updateData.cargaHoraria = data.cargaHoraria
      }
      if (data.codigoExterno !== undefined) {
        this.validateCodigoExterno(data.codigoExterno)
        await this.validateCodigoExternoUnico(data.codigoExterno, id, estagioRepo)
        updateData.codigoExterno = data.codigoExterno
      }
      if (data.convenio !== undefined) {
        updateData.convenio = this.textoOpcional(
          data.convenio,
          'convenio',
          'Convênio',
          LIMITE_PADRAO_TEXTO,
        )
      }
      if (data.cursoCodigo !== undefined) {
        updateData.cursoCodigo = this.textoOpcional(
          data.cursoCodigo,
          'cursoCodigo',
          'Código do curso',
          LIMITE_CODIGO_CURSO,
        )
      }
      if (data.cursoNome !== undefined) {
        updateData.cursoNome = this.textoOpcional(
          data.cursoNome,
          'cursoNome',
          'Nome do curso',
          LIMITE_PADRAO_TEXTO,
        )
      }
      if (data.dataFechamento !== undefined) {
        updateData.dataFechamento = this.dataOpcional(
          data.dataFechamento,
          'dataFechamento',
          'Data de fechamento',
        )
      }
      if (data.dataInicio !== undefined) {
        updateData.dataInicio = this.dataObrigatoria(
          data.dataInicio,
          'dataInicio',
          'Data de início',
        )
      }
      if (data.dataPrevisaoEncerramento !== undefined) {
        updateData.dataPrevisaoEncerramento = this.dataOpcional(
          data.dataPrevisaoEncerramento,
          'dataPrevisaoEncerramento',
          'Data de previsão de encerramento',
        )
      }
      if (data.estudanteNome !== undefined) {
        updateData.estudanteNome = this.textoObrigatorio(
          data.estudanteNome,
          'estudanteNome',
          'Nome do estudante',
          LIMITE_PADRAO_TEXTO,
        )
      }
      if (data.orientador !== undefined) {
        updateData.orientador = this.textoOpcional(
          data.orientador,
          'orientador',
          'Orientador',
          LIMITE_PADRAO_TEXTO,
        )
      }
      if (data.planoAtividades !== undefined) {
        this.validatePlanoAtividades(data.planoAtividades)
        updateData.planoAtividades = data.planoAtividades
      }
      if (data.situacao !== undefined) {
        updateData.situacao =
          this.textoOpcional(data.situacao, 'situacao', 'Situação do estágio', LIMITE_SITUACAO) ??
          ''
      }
      if (data.tipo !== undefined) {
        updateData.tipo = this.textoObrigatorio(data.tipo, 'tipo', 'Tipo de estágio', LIMITE_TIPO)
      }

      const hasUpdatableField = Object.keys(updateData).length > 0

      if (!hasUpdatableField) {
        return currentEstagio
      }

      const updated = await estagioRepo.update(id, updateData)

      if (!updated) {
        throw new EstagioUpdateError('Falha ao atualizar estágio')
      }

      return updated
    } catch (error) {
      if (error instanceof AppError) throw error
      throw this.throwUpdateError(error)
    }
  }

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------

  private static buildEstagioData(data: CreateEstagioDTO): CreateEstagioDTO {
    this.validateCargaHoraria(data.cargaHoraria)

    return {
      cargaHoraria: data.cargaHoraria ?? null,
      codigoExterno: data.codigoExterno,
      convenio: this.textoOpcional(data.convenio, 'convenio', 'Convênio', LIMITE_PADRAO_TEXTO),
      cursoCodigo: this.textoOpcional(
        data.cursoCodigo,
        'cursoCodigo',
        'Código do curso',
        LIMITE_CODIGO_CURSO,
      ),
      cursoNome: this.textoOpcional(
        data.cursoNome,
        'cursoNome',
        'Nome do curso',
        LIMITE_PADRAO_TEXTO,
      ),
      dataFechamento: this.dataOpcional(
        data.dataFechamento,
        'dataFechamento',
        'Data de fechamento',
      ),
      dataInicio: this.dataObrigatoria(data.dataInicio, 'dataInicio', 'Data de início'),
      dataPrevisaoEncerramento: this.dataOpcional(
        data.dataPrevisaoEncerramento,
        'dataPrevisaoEncerramento',
        'Data de previsão de encerramento',
      ),
      estudanteNome: this.textoObrigatorio(
        data.estudanteNome,
        'estudanteNome',
        'Nome do estudante',
        LIMITE_PADRAO_TEXTO,
      ),
      orientador: this.textoOpcional(
        data.orientador,
        'orientador',
        'Orientador',
        LIMITE_PADRAO_TEXTO,
      ),
      planoAtividades: this.planoOpcional(data.planoAtividades),
      situacao: data.situacao ? sanitizeString(data.situacao).trim() : 'Iniciado',
      tipo: this.textoObrigatorio(data.tipo, 'tipo', 'Tipo de estágio', LIMITE_TIPO),
    }
  }

  private static dataObrigatoria(
    value: null | string | undefined,
    field: string,
    rotulo: string,
  ): string {
    const data = formatDateISO(sanitizeString(value ?? ''))

    if (!data) {
      throw validationError(field, `${rotulo} é obrigatória e deve ter formato válido (YYYY-MM-DD)`)
    }

    return data
  }

  private static dataOpcional(
    value: null | string | undefined,
    field: string,
    rotulo: string,
  ): null | string {
    if (value === undefined || value === null || value.trim().length === 0) return null

    const data = formatDateISO(sanitizeString(value))

    if (!data) {
      throw validationError(field, `${rotulo} deve ter formato válido (YYYY-MM-DD)`)
    }

    return data
  }

  private static planoOpcional(value: boolean | null | undefined): boolean | null {
    if (value === undefined || value === null) return null

    return value
  }

  private static textoObrigatorio(
    value: null | string | undefined,
    field: string,
    rotulo: string,
    limite: number,
  ): string {
    const texto = sanitizeString(value ?? '').trim()

    if (!texto) {
      throw validationError(field, `${rotulo} é obrigatório`)
    }

    if (texto.length > limite) {
      throw validationError(field, `${rotulo} deve ter no máximo ${limite} caracteres`)
    }

    return texto
  }

  private static textoOpcional(
    value: null | string | undefined,
    field: string,
    rotulo: string,
    limite: number,
  ): null | string {
    if (value === undefined || value === null) return null

    const texto = sanitizeString(value).trim()

    if (!texto) return null

    if (texto.length > limite) {
      throw validationError(field, `${rotulo} deve ter no máximo ${limite} caracteres`)
    }

    return texto
  }

  private static throwCreateError(error: unknown): never {
    console.error('[EstagioService] create error:', error)
    throw new EstagioCreationError()
  }

  private static throwUpdateError(error: unknown): never {
    console.error('[EstagioService] update error:', error)
    throw new EstagioUpdateError()
  }

  // ---------------------------------------------------------------------------
  // Validações
  // ---------------------------------------------------------------------------

  private static validateCargaHoraria(value?: null | number): void {
    if (value === undefined || value === null) return

    if (!Number.isInteger(value) || value < 0) {
      throw validationError('cargaHoraria', 'Carga horária deve ser um número inteiro não negativo')
    }
  }

  private static validateCodigoExterno(value?: null | number): void {
    if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) {
      throw validationError(
        'codigoExterno',
        'ID externo do relatório deve ser um número inteiro maior que zero',
      )
    }
  }

  /** Unicidade do `codigoExterno` (chave de negócio do snapshot do relatório). */
  private static async validateCodigoExternoUnico(
    codigoExterno: number,
    excludeId?: string,
    estagioRepo: EstagioRepoMethods = EstagioRepository,
  ): Promise<void> {
    const existing = await estagioRepo.findByCodigoExterno(codigoExterno)

    if (existing && (!excludeId || existing.id !== excludeId)) {
      throw new EstagioCodigoExternoConflictError()
    }
  }

  private static validatePlanoAtividades(value?: boolean | null): void {
    if (value === undefined || value === null) return

    if (typeof value !== 'boolean') {
      throw validationError('planoAtividades', 'Plano de atividades deve ser um booleano')
    }
  }
}

function validationError(field: string, message: string): never {
  throw new AppError(ErrorCode.VALIDATION_ERROR, 'Dados inválidos', HttpStatusCode.BAD_REQUEST, [
    { field, message },
  ])
}
