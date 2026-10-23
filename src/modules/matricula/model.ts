import { Type } from '@sinclair/typebox'
import { Elysia, t } from 'elysia'

import {
  matriculaInsertSchema,
  matriculaSelectSchema,
  matriculaUpdateSchema,
} from '@/validation/drizzle-schemas'

const createMatricula = matriculaInsertSchema

const validationErrorDetail = t.Object({
  field: t.String({ description: 'Nome do campo com erro' }),
  message: t.String({ description: 'Mensagem técnica de validação' }),
  problem: t.Optional(t.String({ description: 'Descrição humana do problema' })),
  value: t.Optional(t.Unknown({ description: 'Valor inválido enviado' })),
})

const notFound = t.Object(
  {
    error: t.Object(
      {
        code: t.Literal('MATRICULA_NOT_FOUND', {
          description: 'Código de erro indicando que a matrícula não foi encontrada',
          examples: ['MATRICULA_NOT_FOUND'],
        }),
        details: t.Null({ description: 'Sem detalhes adicionais para este tipo de erro' }),
        message: t.Literal('Matrícula não encontrada', {
          description: 'Mensagem de erro em português',
          examples: ['Matrícula não encontrada'],
        }),
        statusCode: t.Literal(404, {
          description: 'Status HTTP 404 Not Found',
          examples: [404],
        }),
      },
      { description: 'Objeto com informações do erro' },
    ),
    success: t.Literal(false, { description: 'Indica falha na requisição' }),
  },
  {
    description: 'Erro 404 retornado quando matrícula não existe',
    examples: [
      {
        error: {
          code: 'MATRICULA_NOT_FOUND',
          details: null,
          message: 'Matrícula não encontrada',
          statusCode: 404,
        },
        success: false,
      },
    ],
  },
)

const validationError = t.Object(
  {
    error: t.Object(
      {
        code: t.Literal('VALIDATION_ERROR', {
          description: 'Código de erro indicando falha na validação de dados',
          examples: ['VALIDATION_ERROR'],
        }),
        details: t.Array(validationErrorDetail, {
          description: 'Array com detalhes de cada campo que falhou na validação',
        }),
        message: t.Literal('Dados inválidos', {
          description: 'Mensagem genérica de erro em português',
          examples: ['Dados inválidos'],
        }),
        statusCode: t.Literal(400, {
          description: 'Status HTTP 400 Bad Request',
          examples: [400],
        }),
      },
      { description: 'Objeto com informações completas do erro de validação' },
    ),
    success: t.Literal(false, { description: 'Indica falha na requisição' }),
  },
  {
    description: 'Erro 400 retornado quando dados enviados não passam na validação',
    examples: [
      {
        error: {
          code: 'VALIDATION_ERROR',
          details: [
            {
              field: 'codigoMatricula',
              message: 'Expected string length greater or equal to 1',
              problem: 'Código da matrícula é obrigatório',
              value: '',
            },
          ],
          message: 'Dados inválidos',
          statusCode: 400,
        },
        success: false,
      },
    ],
  },
)

const codigoConflictError = t.Object(
  {
    error: t.Object(
      {
        code: t.Literal('MATRICULA_CODIGO_CONFLICT', {
          description: 'Código de erro indicando que o código de matrícula já existe',
          examples: ['MATRICULA_CODIGO_CONFLICT'],
        }),
        details: t.Null({ description: 'Sem detalhes adicionais' }),
        message: t.Literal('Código de matrícula já cadastrado', {
          description: 'Mensagem descritiva do erro',
          examples: ['Código de matrícula já cadastrado'],
        }),
        statusCode: t.Literal(409, {
          description: 'Status HTTP 409 Conflict',
          examples: [409],
        }),
      },
      { description: 'Objeto com informações do erro de conflito' },
    ),
    success: t.Literal(false, { description: 'Indica falha na requisição' }),
  },
  {
    description: 'Erro 409 retornado quando o código de matrícula já existe',
    examples: [
      {
        error: {
          code: 'MATRICULA_CODIGO_CONFLICT',
          details: null,
          message: 'Código de matrícula já cadastrado',
          statusCode: 409,
        },
        success: false,
      },
    ],
  },
)

const updateMatricula = matriculaUpdateSchema

const matricula = matriculaSelectSchema

const successMatricula = t.Object(
  {
    data: matricula,
    message: t.String({ description: 'Mensagem de sucesso descritiva' }),
    success: t.Literal(true),
  },
  {
    description: 'Resposta de sucesso com uma matrícula',
    examples: [
      {
        data: {
          atividadeComplementar: 'Concluído',
          codigoMatricula: '2026.1.0001',
          createdAt: '2026-04-12T20:48:03.857Z',
          cursoId: '019d8373-96d0-7482-9838-a51b00466400',
          dataIngresso: '2026-02-01',
          dataProvavelConclusao: '2030-12-31',
          estagio: 'Em curso',
          estudanteId: '019d8373-96d0-7482-9838-a51b00466400',
          id: '019d8373-96d0-7482-9838-a51b00466400',
          integralizacaoPorcentagemDisciplinas: 0.0,
          periodoAtual: 1,
          periodoEntrada: '2026/1',
          situacao: 'Em curso',
          tcc: 'Aprovado por Nota',
          ultimaModificacaoStatus: null,
          updatedAt: '2026-04-12T20:48:03.857Z',
        },
        message: 'Matrícula encontrada com sucesso.',
        success: true,
      },
    ],
  },
)

const successMatriculaCreated = t.Object(
  {
    data: matricula,
    message: t.String({ description: 'Mensagem de sucesso da criação' }),
    success: t.Literal(true),
  },
  {
    description: 'Matrícula criada com sucesso',
    examples: [
      {
        data: {
          atividadeComplementar: 'Concluído',
          codigoMatricula: '2026.1.0001',
          createdAt: '2026-04-12T23:35:48.559Z',
          cursoId: '019d840d-29f7-7069-bcb2-e621931e79ba',
          dataIngresso: '2026-02-01',
          dataProvavelConclusao: '2030-12-31',
          estagio: 'Em curso',
          estudanteId: '019d840d-29f7-7069-bcb2-e621931e79ba',
          id: '019d840d-29f7-7069-bcb2-e621931e79ba',
          integralizacaoPorcentagemDisciplinas: 0.0,
          periodoAtual: 1,
          periodoEntrada: '2026/1',
          situacao: 'Em curso',
          tcc: 'Aprovado por Nota',
          ultimaModificacaoStatus: '2026-04-12T23:35:48.559Z',
          updatedAt: '2026-04-12T23:35:48.559Z',
        },
        message: 'Matrícula criada com sucesso.',
        success: true,
      },
    ],
  },
)

const successMatriculas = t.Object(
  {
    data: t.Array(matricula),
    message: t.String({ description: 'Mensagem de sucesso descritiva' }),
    success: t.Literal(true),
    total: Type.Integer({ description: 'Quantidade total de registros', examples: [1] }),
  },
  {
    description: 'Resposta de sucesso com lista de matrículas',
    examples: [
      {
        data: [
          {
            atividadeComplementar: 'Concluído',
            codigoMatricula: '2026.1.0001',
            createdAt: '2026-04-12T20:48:03.857Z',
            cursoId: '019d8373-96d0-7482-9838-a51b00466400',
            dataIngresso: '2026-02-01',
            dataProvavelConclusao: '2030-12-31',
            estagio: 'Em curso',
            estudanteId: '019d8373-96d0-7482-9838-a51b00466400',
            id: '019d8373-96d0-7482-9838-a51b00466400',
            integralizacaoPorcentagemDisciplinas: 0.0,
            periodoAtual: 1,
            periodoEntrada: '2026/1',
            situacao: 'Em curso',
            tcc: 'Aprovado por Nota',
            ultimaModificacaoStatus: '2026-04-12T20:48:03.857Z',
            updatedAt: '2026-04-12T20:48:03.857Z',
          },
        ],
        message: 'Lista de matrículas retornada com sucesso.',
        success: true,
        total: 1,
      },
    ],
  },
)

/**
 * Model Injection Pattern
 *
 * ⚠️ Chaves de modelos são registradas em escopo GLOBAL no Elysia.
 * Use sufixos por módulo (ex.: notFoundMatricula) para evitar colisões
 * e sobrescrita de schemas entre módulos.
 */
export const MatriculaModel = new Elysia({ name: 'MatriculaModel' }).model({
  codigoConflictError,
  createMatricula,
  notFoundMatricula: notFound,
  successMatricula,
  successMatriculaCreated,
  successMatriculas,
  updateMatricula,
  validationErrorMatricula: validationError,
})
