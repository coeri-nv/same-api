import { Type } from '@sinclair/typebox'
import { Elysia, t } from 'elysia'

import {
  cursoInsertSchema,
  cursoSelectSchema,
  cursoUpdateSchema,
} from '@/validation/drizzle-schemas'

const createCurso = cursoInsertSchema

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
        code: t.Literal('CURSO_NOT_FOUND', {
          description: 'Código de erro indicando que o curso não foi encontrado',
          examples: ['CURSO_NOT_FOUND'],
        }),
        details: t.Null({ description: 'Sem detalhes adicionais para este tipo de erro' }),
        message: t.Literal('Curso não encontrado', {
          description: 'Mensagem de erro em português',
          examples: ['Curso não encontrado'],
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
    description: 'Erro 404 retornado quando curso não existe',
    examples: [
      {
        error: {
          code: 'CURSO_NOT_FOUND',
          details: null,
          message: 'Curso não encontrado',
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
              field: 'nome',
              message: 'Expected string length greater or equal to 1',
              problem: 'Nome é obrigatório',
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

const cursoHasMatriculas = t.Object(
  {
    error: t.Object(
      {
        code: t.Literal('CURSO_HAS_MATRICULAS', {
          description: 'Código de erro indicando que o curso possui matrículas vinculadas',
          examples: ['CURSO_HAS_MATRICULAS'],
        }),
        details: t.Null({ description: 'Sem detalhes adicionais para este tipo de erro' }),
        message: t.Literal('Curso não pode ser deletado pois possui matrículas vinculadas', {
          description: 'Mensagem descritiva do erro',
          examples: ['Curso não pode ser deletado pois possui matrículas vinculadas'],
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
    description:
      'Erro 409 retornado quando tenta deletar um curso que ainda possui matrículas vinculadas',
    examples: [
      {
        error: {
          code: 'CURSO_HAS_MATRICULAS',
          details: null,
          message: 'Curso não pode ser deletado pois possui matrículas vinculadas',
          statusCode: 409,
        },
        success: false,
      },
    ],
  },
)

const nomeMatrizConflictError = t.Object(
  {
    error: t.Object(
      {
        code: t.Literal('CURSO_NOME_MATRIZ_CONFLICT', {
          description:
            'Código de erro indicando que já existe um curso com este nome e matriz de vínculo',
          examples: ['CURSO_NOME_MATRIZ_CONFLICT'],
        }),
        details: t.Null({ description: 'Sem detalhes adicionais para este tipo de erro' }),
        message: t.Literal('Curso com este nome e matriz de vínculo já cadastrado', {
          description: 'Mensagem descritiva do erro',
          examples: ['Curso com este nome e matriz de vínculo já cadastrado'],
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
    description:
      'Erro 409 retornado quando já existe um curso cadastrado com o mesmo nome e matriz de vínculo',
    examples: [
      {
        error: {
          code: 'CURSO_NOME_MATRIZ_CONFLICT',
          details: null,
          message: 'Curso com este nome e matriz de vínculo já cadastrado',
          statusCode: 409,
        },
        success: false,
      },
    ],
  },
)

const updateCurso = cursoUpdateSchema

const curso = cursoSelectSchema

const successCurso = t.Object(
  {
    data: curso,
    message: t.String({ description: 'Mensagem de sucesso descritiva' }),
    success: t.Literal(true),
  },
  {
    description: 'Resposta de sucesso com um curso',
    examples: [
      {
        data: {
          createdAt: '2026-04-12T20:48:03.857Z',
          id: '019d8373-96d0-7482-9838-a51b00466400',
          nome: 'Ciência da Computação',
          prazoIntegralizacaoSemestres: 8,
          prazoLimiteIntegralizacaoSemestres: 12,
          updatedAt: '2026-04-12T20:48:03.857Z',
        },
        message: 'Curso encontrado com sucesso.',
        success: true,
      },
    ],
  },
)

const successCursoCreated = t.Object(
  {
    data: curso,
    message: t.String({ description: 'Mensagem de sucesso da criação' }),
    success: t.Literal(true),
  },
  {
    description: 'Curso criado com sucesso',
    examples: [
      {
        data: {
          createdAt: '2026-04-12T23:35:48.559Z',
          id: '019d840d-29f7-7069-bcb2-e621931e79ba',
          nome: 'Ciência da Computação',
          prazoIntegralizacaoSemestres: 8,
          prazoLimiteIntegralizacaoSemestres: 12,
          updatedAt: '2026-04-12T23:35:48.559Z',
        },
        message: 'Curso criado com sucesso.',
        success: true,
      },
    ],
  },
)

const successCursos = t.Object(
  {
    data: t.Array(curso),
    message: t.String({ description: 'Mensagem de sucesso descritiva' }),
    success: t.Literal(true),
    total: Type.Integer({ description: 'Quantidade total de registros', examples: [2] }),
  },
  {
    description: 'Resposta de sucesso com lista de cursos',
    examples: [
      {
        data: [
          {
            createdAt: '2026-04-12T20:48:03.857Z',
            id: '019d8373-96d0-7482-9838-a51b00466400',
            nome: 'Ciência da Computação',
            prazoIntegralizacaoSemestres: 8,
            prazoLimiteIntegralizacaoSemestres: 12,
            updatedAt: '2026-04-12T20:48:03.857Z',
          },
          {
            createdAt: '2026-04-12T20:48:03.857Z',
            id: '019d8373-96d0-7482-9838-aaa5cc62d1d0',
            nome: 'Engenharia de Software',
            prazoIntegralizacaoSemestres: 8,
            prazoLimiteIntegralizacaoSemestres: 12,
            updatedAt: '2026-04-12T20:48:03.857Z',
          },
        ],
        message: 'Lista de cursos retornada com sucesso.',
        success: true,
        total: 2,
      },
    ],
  },
)

/**
 * Model Injection Pattern
 *
 * ⚠️ Chaves de modelos são registradas em escopo GLOBAL no Elysia.
 * Use sufixos por módulo (ex.: notFoundCurso) para evitar colisões
 * e sobrescrita de schemas entre módulos.
 */
export const CursoModel = new Elysia({ name: 'CursoModel' }).model({
  createCurso,
  cursoHasMatriculas,
  nomeMatrizConflictError,
  notFoundCurso: notFound,
  successCurso,
  successCursoCreated,
  successCursos,
  updateCurso,
  validationErrorCurso: validationError,
})
