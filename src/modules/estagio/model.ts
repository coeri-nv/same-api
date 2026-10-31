import { Type } from '@sinclair/typebox'
import { Elysia, t } from 'elysia'

import {
  estagioInsertSchema,
  estagioSelectSchema,
  estagioUpdateSchema,
} from '@/validation/drizzle-schemas'

const createEstagio = estagioInsertSchema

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
        code: t.Literal('ESTAGIO_NOT_FOUND', {
          description: 'Código de erro indicando que o estágio não foi encontrado',
          examples: ['ESTAGIO_NOT_FOUND'],
        }),
        details: t.Null({ description: 'Sem detalhes adicionais para este tipo de erro' }),
        message: t.Literal('Estágio não encontrado', {
          description: 'Mensagem de erro em português',
          examples: ['Estágio não encontrado'],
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
    description: 'Erro 404 retornado quando estágio não existe',
    examples: [
      {
        error: {
          code: 'ESTAGIO_NOT_FOUND',
          details: null,
          message: 'Estágio não encontrado',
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
              field: 'dataInicio',
              message: 'Data de início é obrigatória e deve ter formato válido (YYYY-MM-DD)',
              problem: 'Data de início inválida',
              value: '31/99/2026',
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
        code: t.Literal('ESTAGIO_CODIGO_EXTERNO_CONFLICT', {
          description:
            'Código de erro indicando que já existe estágio com este ID externo do relatório',
          examples: ['ESTAGIO_CODIGO_EXTERNO_CONFLICT'],
        }),
        details: t.Null({ description: 'Sem detalhes adicionais' }),
        message: t.Literal('Já existe um estágio registrado com este ID externo do relatório', {
          description: 'Mensagem descritiva do erro',
          examples: ['Já existe um estágio registrado com este ID externo do relatório'],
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
    description: 'Erro 409 retornado quando o ID externo já está registrado',
    examples: [
      {
        error: {
          code: 'ESTAGIO_CODIGO_EXTERNO_CONFLICT',
          details: null,
          message: 'Já existe um estágio registrado com este ID externo do relatório',
          statusCode: 409,
        },
        success: false,
      },
    ],
  },
)

const updateEstagio = estagioUpdateSchema

const estagio = estagioSelectSchema

const successEstagioCreated = t.Object(
  {
    data: estagio,
    message: t.String({ description: 'Mensagem de sucesso da criação' }),
    success: t.Literal(true),
  },
  {
    description: 'Estágio criado com sucesso',
    examples: [
      {
        data: {
          cargaHoraria: 180,
          codigoExterno: 8112,
          convenio: 'Estágio Interno - Edital nº 010/2023',
          createdAt: '2026-04-12T23:35:48.559Z',
          cursoCodigo: '098',
          cursoNome: 'Técnico em Informática para Internet',
          dataFechamento: '2023-11-27',
          dataInicio: '2023-03-20',
          dataPrevisaoEncerramento: '2023-06-09',
          estudanteNome: 'JOE DOE',
          id: '019d840d-29f7-7069-bcb2-e621931e79ba',
          orientador: 'PAULO',
          planoAtividades: true,
          situacao: 'Finalizado',
          tipo: 'Obrigatório',
          updatedAt: '2026-04-12T23:35:48.559Z',
        },
        message: 'Estágio criado com sucesso.',
        success: true,
      },
    ],
  },
)

const successEstagio = t.Object(
  {
    data: estagio,
    message: t.String({ description: 'Mensagem de sucesso descritiva' }),
    success: t.Literal(true),
  },
  {
    description: 'Resposta de sucesso com um estágio',
    examples: [
      {
        data: {
          cargaHoraria: 180,
          codigoExterno: 8112,
          convenio: 'Estágio Interno - Edital nº 010/2023',
          createdAt: '2026-04-12T20:48:03.857Z',
          cursoCodigo: '098',
          cursoNome: 'Técnico em Informática para Internet',
          dataFechamento: '2023-11-27',
          dataInicio: '2023-03-20',
          dataPrevisaoEncerramento: '2023-06-09',
          estudanteNome: 'JOE DOE',
          id: '019d840d-29f7-7069-bcb2-e621931e79ba',
          orientador: 'PAULO',
          planoAtividades: true,
          situacao: 'Finalizado',
          tipo: 'Obrigatório',
          updatedAt: '2026-04-12T20:48:03.857Z',
        },
        message: 'Estágio encontrado com sucesso.',
        success: true,
      },
    ],
  },
)

const successEstagios = t.Object(
  {
    data: t.Array(estagio),
    message: t.String({ description: 'Mensagem de sucesso descritiva' }),
    success: t.Literal(true),
    total: Type.Integer({ description: 'Quantidade total de registros', examples: [1] }),
  },
  {
    description: 'Resposta de sucesso com lista de estágios',
    examples: [
      {
        data: [
          {
            cargaHoraria: 180,
            codigoExterno: 8112,
            convenio: 'Estágio Interno - Edital nº 010/2023',
            createdAt: '2026-04-12T20:48:03.857Z',
            cursoCodigo: '098',
            cursoNome: 'Técnico em Informática para Internet',
            dataFechamento: '2023-11-27',
            dataInicio: '2023-03-20',
            dataPrevisaoEncerramento: '2023-06-09',
            estudanteNome: 'JOE DOE',
            id: '019d840d-29f7-7069-bcb2-e621931e79ba',
            orientador: 'PAULO',
            planoAtividades: true,
            situacao: 'Finalizado',
            tipo: 'Obrigatório',
            updatedAt: '2026-04-12T20:48:03.857Z',
          },
        ],
        message: 'Lista de estágios retornada com sucesso.',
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
 * Use sufixos por módulo (ex.: notFoundEstagio) para evitar colisões
 * e sobrescrita de schemas entre módulos.
 */
export const EstagioModel = new Elysia({ name: 'EstagioModel' }).model({
  codigoConflictErrorEstagio: codigoConflictError,
  createEstagio,
  notFoundEstagio: notFound,
  successEstagio,
  successEstagioCreated,
  successEstagios,
  updateEstagio,
  validationErrorEstagio: validationError,
})
