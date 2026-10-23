import { Type } from '@sinclair/typebox'
import { Elysia, t } from 'elysia'

import {
  estudanteInsertSchema,
  estudanteSelectSchema,
  estudanteUpdateSchema,
} from '@/validation/drizzle-schemas'

const createEstudante = estudanteInsertSchema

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
        code: t.Literal('ESTUDANTE_NOT_FOUND', {
          description: 'Código de erro indicando que o estudante não foi encontrado',
          examples: ['ESTUDANTE_NOT_FOUND'],
        }),
        details: t.Null({ description: 'Sem detalhes adicionais para este tipo de erro' }),
        message: t.Literal('Estudante não encontrado', {
          description: 'Mensagem de erro em português',
          examples: ['Estudante não encontrado'],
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
    description: 'Erro 404 retornado quando estudante não existe',
    examples: [
      {
        error: {
          code: 'ESTUDANTE_NOT_FOUND',
          details: null,
          message: 'Estudante não encontrado',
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
              field: 'email',
              message: "Property 'email' should be email",
              problem: 'Deve ser um email válido',
              value: 'invalid-email',
            },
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

const emailConflictError = t.Object(
  {
    error: t.Object(
      {
        code: t.Literal('EMAIL_ALREADY_EXISTS', {
          description: 'Código de erro indicando que o email já existe no sistema',
          examples: ['EMAIL_ALREADY_EXISTS'],
        }),
        details: t.Null({ description: 'Sem detalhes adicionais para este tipo de erro' }),
        message: t.Literal('Email já cadastrado', {
          description: 'Mensagem descritiva do erro',
          examples: ['Email já cadastrado'],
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
    description: 'Erro 409 retornado quando o email já está cadastrado no sistema',
    examples: [
      {
        error: {
          code: 'EMAIL_ALREADY_EXISTS',
          details: null,
          message: 'Email já cadastrado',
          statusCode: 409,
        },
        success: false,
      },
    ],
  },
)

const updateEstudante = estudanteUpdateSchema

// Curso resumido para incluir dentro da matrícula
const cursoResumido = t.Object(
  {
    createdAt: t.String({
      description: 'Data de criação do registro (ISO 8601)',
      examples: ['2026-04-11T10:30:00.000Z'],
      format: 'date-time',
    }),
    id: t.String({
      description: 'ID único do curso (UUID v7)',
      examples: ['019d8373-96d0-7482-9838-a51b00466400'],
      format: 'uuid',
    }),
    matrizVinculo: Type.Integer({
      description: 'Matriz de vínculo do curso',
      examples: [12424],
    }),
    nome: t.String({
      description: 'Nome completo do curso',
      examples: ['Ciência da Computação'],
    }),
    prazoIntegralizacaoSemestres: Type.Integer({
      description: 'Prazo de integralização curricular em semestres',
      examples: [8],
    }),
    prazoLimiteIntegralizacaoSemestres: Type.Integer({
      description: 'Prazo limite de integralização em semestres',
      examples: [12],
    }),
    updatedAt: t.String({
      description: 'Data da última atualização (ISO 8601)',
      examples: ['2026-04-11T10:30:00.000Z'],
      format: 'date-time',
    }),
  },
  { description: 'Informações do curso vinculado à matrícula' },
)

// Matricula simplificada para incluir dentro do estudante
const matriculaResumida = t.Object(
  {
    atividadeComplementar: Type.Union([
      Type.String({
        description:
          'Situação da atividade complementar (texto livre, ex.: "Concluído", "Em curso")',
        examples: ['Concluído'],
      }),
      Type.Null({ description: 'Acompanhamento não informado' }),
    ]),
    codigoMatricula: t.String({
      description: 'Código único da matrícula',
      examples: ['2026.1.0001'],
    }),
    createdAt: t.String({
      description: 'Data de criação do registro (ISO 8601)',
      examples: ['2026-04-11T10:30:00.000Z'],
      format: 'date-time',
    }),
    curso: cursoResumido,
    cursoId: t.String({
      description: 'ID do curso',
      examples: ['019d8373-96d0-7482-9838-a51b00466400'],
      format: 'uuid',
    }),
    dataIngresso: t.String({
      description: 'Data de ingresso (YYYY-MM-DD)',
      examples: ['2026-02-01'],
    }),
    dataProvavelConclusao: t.String({
      description: 'Data provável de conclusão (YYYY-MM-DD)',
      examples: ['2030-12-31'],
    }),
    estagio: Type.Union([
      Type.String({
        description: 'Situação do estágio (texto livre, ex.: "Em curso", "Concluído")',
        examples: ['Em curso'],
      }),
      Type.Null({ description: 'Acompanhamento não informado' }),
    ]),
    estudanteId: t.String({
      description: 'ID do estudante',
      examples: ['019d8373-96d0-7482-9838-a51b00466400'],
      format: 'uuid',
    }),
    id: t.String({
      description: 'ID único da matrícula (UUID v7)',
      examples: ['019d8373-96d0-7482-9838-a51b00466400'],
      format: 'uuid',
    }),
    integralizacaoPorcentagemDisciplinas: Type.Number({
      description: 'Porcentagem de integralização das disciplinas',
      examples: [45.5],
    }),
    periodoAtual: Type.Integer({
      description: 'Período/semestre atual',
      examples: [1],
    }),
    periodoEntrada: t.String({
      description: 'Período de entrada',
      examples: ['2026/1'],
    }),
    situacao: t.String({
      description: 'Situação atual da matrícula',
      examples: ['Em curso'],
    }),
    tcc: Type.Union([
      Type.String({
        description: 'Situação do TCC (texto livre, ex.: "Aprovado por Nota", "Em curso")',
        examples: ['Aprovado por Nota'],
      }),
      Type.Null({ description: 'Acompanhamento não informado' }),
    ]),
    ultimaModificacaoStatus: t.Union([
      t.String({
        description: 'Data da última modificação de status (ISO 8601)',
        examples: ['2026-04-11T10:30:00.000Z'],
        format: 'date-time',
      }),
      t.Null({ description: 'Status ainda não modificado' }),
    ]),
    updatedAt: t.String({
      description: 'Data da última atualização (ISO 8601)',
      examples: ['2026-04-11T10:30:00.000Z'],
      format: 'date-time',
    }),
  },
  { description: 'Informações de uma matrícula vinculada ao estudante' },
)

// Estudante com matrículas — usado para GET list e GET by id
const estudanteComMatriculas = t.Composite(
  [
    estudanteSelectSchema,
    t.Object({
      matriculas: t.Array(matriculaResumida, {
        description: 'Matrículas do estudante',
      }),
    }),
  ],
  { description: 'Informações públicas de um estudante com suas matrículas' },
)

const successEstudante = t.Object(
  {
    data: estudanteComMatriculas,
    message: t.String({ description: 'Mensagem de sucesso descritiva' }),
    success: t.Literal(true),
  },
  {
    description: 'Resposta de sucesso com um estudante e suas matrículas',
    examples: [
      {
        data: {
          celular: '(11) 99999-8888',
          createdAt: '2026-04-12T20:48:03.857Z',
          email: 'joao@example.com',
          id: '019d8373-96d0-7482-9838-a51b00466400',
          matriculas: [
            {
              atividadeComplementar: 'Concluído',
              codigoMatricula: '2026.1.0001',
              createdAt: '2026-04-12T20:48:03.857Z',
              curso: {
                createdAt: '2026-04-12T20:48:03.857Z',
                id: '019d8373-96d0-7482-9838-a51b00466400',
                matrizVinculo: 12424,
                nome: 'Ciência da Computação',
                prazoIntegralizacaoSemestres: 8,
                prazoLimiteIntegralizacaoSemestres: 12,
                updatedAt: '2026-04-12T20:48:03.857Z',
              },
              cursoId: '019d8373-96d0-7482-9838-a51b00466400',
              dataIngresso: '2026-02-01',
              dataProvavelConclusao: '2030-12-31',
              estagio: 'Em curso',
              estudanteId: '019d8373-96d0-7482-9838-a51b00466400',
              id: '019d8373-96d0-7482-9838-a51b00466400',
              integralizacaoPorcentagemDisciplinas: 0.0,
              periodoAtual: 1,
              periodoEntrada: '2026.1',
              situacao: 'Em curso',
              tcc: 'Aprovado por Nota',
              ultimaModificacaoStatus: null,
              updatedAt: '2026-04-12T20:48:03.857Z',
            },
          ],
          nome: 'João Silva',
          nomeSocial: null,
          updatedAt: '2026-04-12T20:48:03.857Z',
        },
        message: 'Estudante encontrado com sucesso.',
        success: true,
      },
    ],
  },
)

const successEstudanteCreated = t.Object(
  {
    data: estudanteSelectSchema,
    message: t.String({ description: 'Mensagem de sucesso da criação' }),
    success: t.Literal(true),
  },
  {
    description: 'Estudante criado com sucesso',
    examples: [
      {
        data: {
          celular: null,
          createdAt: '2026-04-12T23:35:48.559Z',
          email: 'teste@example.com',
          id: '019d840d-29f7-7069-bcb2-e621931e79ba',
          nome: 'Teste Response',
          nomeSocial: null,
          updatedAt: '2026-04-12T23:35:48.559Z',
        },
        message: 'Estudante criado com sucesso.',
        success: true,
      },
    ],
  },
)

const successEstudanteUpdated = t.Object(
  {
    data: estudanteSelectSchema,
    message: t.String({ description: 'Mensagem de sucesso da atualização' }),
    success: t.Literal(true),
  },
  {
    description: 'Estudante atualizado com sucesso',
    examples: [
      {
        data: {
          celular: '(11) 99999-8888',
          createdAt: '2026-04-12T20:48:03.857Z',
          email: 'joao.silva@example.com',
          id: '019d8373-96d0-7482-9838-a51b00466400',
          nome: 'João Silva',
          nomeSocial: null,
          updatedAt: '2026-04-12T21:00:00.000Z',
        },
        message: 'Estudante atualizado com sucesso.',
        success: true,
      },
    ],
  },
)

const successEstudantes = t.Object(
  {
    data: t.Array(estudanteComMatriculas),
    message: t.String({ description: 'Mensagem de sucesso descritiva' }),
    success: t.Literal(true),
    total: Type.Integer({ description: 'Quantidade total de registros', examples: [1] }),
  },
  {
    description: 'Resposta de sucesso com lista de estudantes e suas matrículas',
    examples: [
      {
        data: [
          {
            celular: '(11) 99999-8888',
            createdAt: '2026-04-12T20:48:03.857Z',
            email: 'joao@example.com',
            id: '019d8373-96d0-7482-9838-a51b00466400',
            matriculas: [],
            nome: 'João Silva',
            nomeSocial: null,
            updatedAt: '2026-04-12T20:48:03.857Z',
          },
        ],
        message: 'Lista de estudantes retornada com sucesso.',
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
 * Use sufixos por módulo (ex.: notFoundEstudante) para evitar colisões
 * e sobrescrita de schemas entre módulos.
 */
export const EstudanteModel = new Elysia({ name: 'EstudanteModel' }).model({
  createEstudante,
  emailConflictError,
  estudanteComMatriculas,
  notFoundEstudante: notFound,
  successEstudante,
  successEstudanteCreated,
  successEstudantes,
  successEstudanteUpdated,
  updateEstudante,
  validationErrorEstudante: validationError,
})
