import { Type } from '@sinclair/typebox'
import { Elysia, t } from 'elysia'

import {
  calendarioInsertSchema,
  calendarioSelectSchema,
  calendarioUpdateSchema,
} from '@/validation/drizzle-schemas'

const createCalendario = calendarioInsertSchema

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
        code: t.Literal('CALENDARIO_NOT_FOUND', {
          description: 'Código de erro indicando que o calendário não foi encontrado',
          examples: ['CALENDARIO_NOT_FOUND'],
        }),
        details: t.Null({ description: 'Sem detalhes adicionais para este tipo de erro' }),
        message: t.Literal('Calendário não encontrado', {
          description: 'Mensagem de erro em português',
          examples: ['Calendário não encontrado'],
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
    description: 'Erro 404 retornado quando calendário não existe',
    examples: [
      {
        error: {
          code: 'CALENDARIO_NOT_FOUND',
          details: null,
          message: 'Calendário não encontrado',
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
              field: 'semestre',
              message: 'Expected string length greater or equal to 1',
              problem: 'Semestre é obrigatório',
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

const semestreConflictError = t.Object(
  {
    error: t.Object(
      {
        code: t.Literal('SEMESTRE_ALREADY_EXISTS', {
          description: 'Código de erro indicando que o semestre já existe no sistema',
          examples: ['SEMESTRE_ALREADY_EXISTS'],
        }),
        details: t.Null({ description: 'Sem detalhes adicionais para este tipo de erro' }),
        message: t.Literal('Semestre já cadastrado', {
          description: 'Mensagem descritiva do erro',
          examples: ['Semestre já cadastrado'],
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
    description: 'Erro 409 retornado quando o semestre já está cadastrado no sistema',
    examples: [
      {
        error: {
          code: 'SEMESTRE_ALREADY_EXISTS',
          details: null,
          message: 'Semestre já cadastrado',
          statusCode: 409,
        },
        success: false,
      },
    ],
  },
)

const updateCalendario = calendarioUpdateSchema

const calendario = calendarioSelectSchema

const successCalendario = t.Object(
  {
    data: calendario,
    message: t.String({ description: 'Mensagem de sucesso descritiva' }),
    success: t.Literal(true),
  },
  {
    description: 'Resposta de sucesso com um calendário',
    examples: [
      {
        data: {
          createdAt: '2026-04-12T20:48:03.857Z',
          dataFim: '2026-12-31',
          dataInicio: '2026-02-01',
          id: '019d8373-96d0-7482-9838-a51b00466400',
          semestre: '2026/1',
          updatedAt: '2026-04-12T20:48:03.857Z',
        },
        message: 'Calendário encontrado com sucesso.',
        success: true,
      },
    ],
  },
)

const successCalendarioCreated = t.Object(
  {
    data: calendario,
    message: t.String({ description: 'Mensagem de sucesso da criação' }),
    success: t.Literal(true),
  },
  {
    description: 'Calendário criado com sucesso',
    examples: [
      {
        data: {
          createdAt: '2026-04-12T23:35:48.559Z',
          dataFim: '2026-12-31',
          dataInicio: '2026-02-01',
          id: '019d840d-29f7-7069-bcb2-e621931e79ba',
          semestre: '2026/1',
          updatedAt: '2026-04-12T23:35:48.559Z',
        },
        message: 'Calendário criado com sucesso.',
        success: true,
      },
    ],
  },
)

const successCalendarios = t.Object(
  {
    data: t.Array(calendario),
    message: t.String({ description: 'Mensagem de sucesso descritiva' }),
    success: t.Literal(true),
    total: Type.Integer({ description: 'Quantidade total de registros', examples: [2] }),
  },
  {
    description: 'Resposta de sucesso com lista de calendários',
    examples: [
      {
        data: [
          {
            createdAt: '2026-04-12T20:48:03.857Z',
            dataFim: '2026-12-31',
            dataInicio: '2026-02-01',
            id: '019d8373-96d0-7482-9838-a51b00466400',
            semestre: '2026/1',
            updatedAt: '2026-04-12T20:48:03.857Z',
          },
          {
            createdAt: '2026-04-12T20:48:03.857Z',
            dataFim: '2027-12-31',
            dataInicio: '2027-02-01',
            id: '019d8373-96d0-7482-9838-aaa5cc62d1d0',
            semestre: '2027/2',
            updatedAt: '2026-04-12T20:48:03.857Z',
          },
        ],
        message: 'Lista de calendários retornada com sucesso.',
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
 * Use sufixos por módulo (ex.: notFoundCalendario) para evitar colisões
 * e sobrescrita de schemas entre módulos.
 */
export const CalendarioModel = new Elysia({ name: 'CalendarioModel' }).model({
  createCalendario,
  notFoundCalendario: notFound,
  semestreConflictError,
  successCalendario,
  successCalendarioCreated,
  successCalendarios,
  updateCalendario,
  validationErrorCalendario: validationError,
})
