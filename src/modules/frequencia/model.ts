import { Type } from '@sinclair/typebox'
import { Elysia, t } from 'elysia'

import {
  frequenciaInsertSchema,
  frequenciaSelectSchema,
  frequenciaUpdateSchema,
} from '@/validation/drizzle-schemas'

const createFrequencia = frequenciaInsertSchema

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
        code: t.Literal('FREQUENCIA_NOT_FOUND', {
          description: 'Código de erro indicando que a frequência não foi encontrada',
          examples: ['FREQUENCIA_NOT_FOUND'],
        }),
        details: t.Null({ description: 'Sem detalhes adicionais para este tipo de erro' }),
        message: t.Literal('Frequência não encontrada', {
          description: 'Mensagem de erro em português',
          examples: ['Frequência não encontrada'],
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
    description: 'Erro 404 retornado quando frequência não existe',
    examples: [
      {
        error: {
          code: 'FREQUENCIA_NOT_FOUND',
          details: null,
          message: 'Frequência não encontrada',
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
              field: 'unidadeCurricular',
              message: 'Expected string length greater or equal to 1',
              problem: 'Unidade curricular é obrigatória',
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

const ucConflictError = t.Object(
  {
    error: t.Object(
      {
        code: t.Literal('FREQUENCIA_MATRICULA_UC_CONFLICT', {
          description: 'Código de erro indicando que a matrícula já possui frequência para esta UC',
          examples: ['FREQUENCIA_MATRICULA_UC_CONFLICT'],
        }),
        details: t.Null({ description: 'Sem detalhes adicionais' }),
        message: t.Literal(
          'Esta matrícula já possui registro de frequência para esta unidade curricular',
          {
            description: 'Mensagem descritiva do erro',
            examples: [
              'Esta matrícula já possui registro de frequência para esta unidade curricular',
            ],
          },
        ),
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
    description: 'Erro 409 retornado quando a matrícula já possui frequência para esta UC',
    examples: [
      {
        error: {
          code: 'FREQUENCIA_MATRICULA_UC_CONFLICT',
          details: null,
          message: 'Esta matrícula já possui registro de frequência para esta unidade curricular',
          statusCode: 409,
        },
        success: false,
      },
    ],
  },
)

const updateFrequencia = frequenciaUpdateSchema

const frequenciaEstudante = t.Object({
  codigoMatricula: t.String({
    description: 'Código da matrícula do estudante',
    examples: ['2024.1.0001'],
  }),
  id: t.String({
    description: 'ID único do estudante',
    examples: ['019d8373-96d0-7482-9838-a51b00466400'],
  }),
  nome: t.String({
    description: 'Nome do estudante',
    examples: ['João Silva'],
  }),
})

const frequenciaComEstudante = t.Composite([
  frequenciaSelectSchema,
  t.Object({
    estudante: frequenciaEstudante,
  }),
])

const frequencia = frequenciaSelectSchema

const successFrequenciaCreated = t.Object(
  {
    data: frequencia,
    message: t.String({ description: 'Mensagem de sucesso da criação' }),
    success: t.Literal(true),
  },
  {
    description: 'Frequência criada com sucesso',
    examples: [
      {
        data: {
          aulasPeriodo: 60,
          classe: 'A',
          createdAt: '2026-04-12T23:35:48.559Z',
          cursoId: '019d840d-29f7-7069-bcb2-e621931e79ba',
          emailInstitucional: 'joao@instituicao.edu',
          estudanteId: '019d840d-29f7-7069-bcb2-e621931e79ba',
          faltas: 5,
          id: '019d840d-29f7-7069-bcb2-e621931e79ba',
          matriculaId: '019d840d-29f7-7069-bcb2-e621931e79ba',
          percentualFaltasNoPeriodo: 8.33,
          percentualFaltasTotal: 10.5,
          professor: 'Prof. Carlos',
          quantidadeAulas: 72,
          situacaoUC: 'Em curso',
          unidadeCurricular: 'Cálculo I',
          updatedAt: '2026-04-12T23:35:48.559Z',
        },
        message: 'Frequência criada com sucesso.',
        success: true,
      },
    ],
  },
)

const successFrequencia = t.Object(
  {
    data: frequencia,
    message: t.String({ description: 'Mensagem de sucesso descritiva' }),
    success: t.Literal(true),
  },
  {
    description: 'Resposta de sucesso com uma frequência',
    examples: [
      {
        data: {
          aulasPeriodo: 60,
          classe: 'A',
          createdAt: '2026-04-12T20:48:03.857Z',
          cursoId: '019d8373-96d0-7482-9838-a51b00466400',
          emailInstitucional: 'joao@instituicao.edu',
          estudanteId: '019d8373-96d0-7482-9838-a51b00466400',
          faltas: 5,
          id: '019d8373-96d0-7482-9838-a51b00466400',
          matriculaId: '019d8373-96d0-7482-9838-a51b00466400',
          percentualFaltasNoPeriodo: 8.33,
          percentualFaltasTotal: 10.5,
          professor: 'Prof. Carlos',
          quantidadeAulas: 72,
          situacaoUC: 'Em curso',
          unidadeCurricular: 'Cálculo I',
          updatedAt: '2026-04-12T20:48:03.857Z',
        },
        message: 'Frequência encontrada com sucesso.',
        success: true,
      },
    ],
  },
)

const successFrequenciaComEstudante = t.Object(
  {
    data: frequenciaComEstudante,
    message: t.String({ description: 'Mensagem de sucesso descritiva' }),
    success: t.Literal(true),
  },
  {
    description: 'Resposta de sucesso com uma frequência e dados do estudante',
    examples: [
      {
        data: {
          aulasPeriodo: 60,
          classe: 'A',
          createdAt: '2026-04-12T20:48:03.857Z',
          cursoId: '019d8373-96d0-7482-9838-a51b00466400',
          emailInstitucional: 'joao@instituicao.edu',
          estudante: {
            codigoMatricula: '2024.1.0001',
            id: '019d8373-96d0-7482-9838-a51b00466400',
            nome: 'João Silva',
          },
          estudanteId: '019d8373-96d0-7482-9838-a51b00466400',
          faltas: 5,
          id: '019d8373-96d0-7482-9838-a51b00466400',
          matriculaId: '019d8373-96d0-7482-9838-a51b00466400',
          percentualFaltasNoPeriodo: 8.33,
          percentualFaltasTotal: 10.5,
          professor: 'Prof. Carlos',
          quantidadeAulas: 72,
          situacaoUC: 'Em curso',
          unidadeCurricular: 'Cálculo I',
          updatedAt: '2026-04-12T20:48:03.857Z',
        },
        message: 'Frequência encontrada com sucesso.',
        success: true,
      },
    ],
  },
)

const successFrequencias = t.Object(
  {
    data: t.Array(frequenciaComEstudante),
    message: t.String({ description: 'Mensagem de sucesso descritiva' }),
    success: t.Literal(true),
    total: Type.Integer({ description: 'Quantidade total de registros', examples: [1] }),
  },
  {
    description: 'Resposta de sucesso com lista de frequências e dados do estudante',
    examples: [
      {
        data: [
          {
            aulasPeriodo: 60,
            classe: 'A',
            createdAt: '2026-04-12T20:48:03.857Z',
            cursoId: '019d8373-96d0-7482-9838-a51b00466400',
            emailInstitucional: 'joao@instituicao.edu',
            estudante: {
              celular: '(11) 99999-8888',
              email: 'joao@email.com',
              id: '019d8373-96d0-7482-9838-a51b00466400',
              nome: 'João Silva',
              nomeSocial: null,
            },
            estudanteId: '019d8373-96d0-7482-9838-a51b00466400',
            faltas: 5,
            id: '019d8373-96d0-7482-9838-a51b00466400',
            matriculaId: '019d8373-96d0-7482-9838-a51b00466400',
            percentualFaltasNoPeriodo: 8.33,
            percentualFaltasTotal: 10.5,
            professor: 'Prof. Carlos',
            quantidadeAulas: 72,
            situacaoUC: 'Em curso',
            unidadeCurricular: 'Cálculo I',
            updatedAt: '2026-04-12T20:48:03.857Z',
          },
        ],
        message: 'Lista de frequências retornada com sucesso.',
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
 * Use sufixos por módulo (ex.: notFoundFrequencia) para evitar colisões
 * e sobrescrita de schemas entre módulos.
 */
export const FrequenciaModel = new Elysia({ name: 'FrequenciaModel' }).model({
  createFrequencia,
  notFoundFrequencia: notFound,
  successFrequencia,
  successFrequenciaComEstudante,
  successFrequenciaCreated,
  successFrequencias,
  ucConflictError,
  updateFrequencia,
  validationErrorFrequencia: validationError,
})
