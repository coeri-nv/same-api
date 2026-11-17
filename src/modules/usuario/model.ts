import { Elysia, t } from 'elysia'

import {
  usuarioInsertSchema,
  usuarioSelectSchema,
  usuarioUpdateSchema,
} from '@/validation/drizzle-schemas'

const createUsuario = usuarioInsertSchema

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
        code: t.Literal('USUARIO_NOT_FOUND', {
          description: 'Código de erro indicando que o usuário não foi encontrado',
          examples: ['USUARIO_NOT_FOUND'],
        }),
        details: t.Null({ description: 'Sem detalhes adicionais para este tipo de erro' }),
        message: t.Literal('Usuário não encontrado', {
          description: 'Mensagem de erro em português',
          examples: ['Usuário não encontrado'],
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
    description: 'Erro 404 retornado quando usuário não existe',
    examples: [
      {
        error: {
          code: 'USUARIO_NOT_FOUND',
          details: null,
          message: 'Usuário não encontrado',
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

const deleteUsuario = t.Object({
  senha: t.String({
    description: 'Senha atual do admin logado (confirmação da exclusão)',
    examples: ['senha-atual-123'],
    maxLength: 128,
    minLength: 1,
  }),
})

const senhaAtualIncorretaError = t.Object({
  error: t.Object({
    code: t.Literal('SENHA_ATUAL_INCORRETA', {
      description: 'Código de erro indicando que a senha atual está incorreta',
      examples: ['SENHA_ATUAL_INCORRETA'],
    }),
    details: t.Null({ description: 'Sem detalhes adicionais para este tipo de erro' }),
    message: t.Literal('Senha atual incorreta', {
      description: 'Mensagem de erro em português',
      examples: ['Senha atual incorreta'],
    }),
    statusCode: t.Literal(400, {
      description: 'Status HTTP 400 Bad Request',
      examples: [400],
    }),
  }),
  success: t.Literal(false),
})

const usuarioLastUserError = t.Object(
  {
    error: t.Object(
      {
        code: t.Literal('USUARIO_LAST_USER'),
        details: t.Null({ description: 'Sem detalhes adicionais para este tipo de erro' }),
        message: t.Literal('Não é possível excluir o único usuário do sistema'),
        statusCode: t.Literal(409),
      },
      { description: 'Objeto com informações do erro' },
    ),
    success: t.Literal(false, { description: 'Indica falha na requisição' }),
  },
  {
    description: 'Erro 409 retornado quando o usuário alvo é o único do sistema',
    examples: [
      {
        error: {
          code: 'USUARIO_LAST_USER',
          details: null,
          message: 'Não é possível excluir o único usuário do sistema',
          statusCode: 409,
        },
        success: false,
      },
    ],
  },
)

const usuarioSelfDeleteError = t.Object(
  {
    error: t.Object(
      {
        code: t.Literal('USUARIO_SELF_DELETE', {
          description: 'Código de erro indicando tentativa de excluir a própria conta',
          examples: ['USUARIO_SELF_DELETE'],
        }),
        details: t.Null({ description: 'Sem detalhes adicionais para este tipo de erro' }),
        message: t.Literal('Você não pode excluir a própria conta por esta rota', {
          description: 'Mensagem de erro em português',
          examples: ['Você não pode excluir a própria conta por esta rota'],
        }),
        statusCode: t.Literal(400, {
          description: 'Status HTTP 400 Bad Request',
          examples: [400],
        }),
      },
      { description: 'Objeto com informações do erro' },
    ),
    success: t.Literal(false, { description: 'Indica falha na requisição' }),
  },
  {
    description:
      'Erro 400 retornado quando o admin tenta excluir a própria conta via /usuarios/:id',
    examples: [
      {
        error: {
          code: 'USUARIO_SELF_DELETE',
          details: null,
          message: 'Você não pode excluir a própria conta por esta rota',
          statusCode: 400,
        },
        success: false,
      },
    ],
  },
)

const updateUsuario = usuarioUpdateSchema

// A rota DELETE /usuarios/:id responde 400 tanto para autodeleção quanto para
// senha incorreta — a validação de resposta precisa aceitar os dois formatos.
const usuarioDeleteError = t.Union([senhaAtualIncorretaError, usuarioSelfDeleteError])

const successUsuario = t.Object(
  {
    data: usuarioSelectSchema,
    message: t.String({ description: 'Mensagem de sucesso descritiva' }),
    success: t.Literal(true),
  },
  {
    description: 'Resposta de sucesso com um usuário',
    examples: [
      {
        data: {
          createdAt: '2026-04-12T20:48:03.857Z',
          email: 'admin@example.com',
          emailVerified: true,
          id: '019d8373-96d0-7482-9838-a51b00466400',
          image: null,
          name: 'Administrador SAME',
          role: 'admin',
          updatedAt: '2026-04-12T20:48:03.857Z',
        },
        message: 'Usuário encontrado com sucesso.',
        success: true,
      },
    ],
  },
)

const successUsuarioCreated = t.Object(
  {
    data: usuarioSelectSchema,
    message: t.String({ description: 'Mensagem de sucesso da criação' }),
    success: t.Literal(true),
  },
  {
    description: 'Usuário criado com sucesso',
    examples: [
      {
        data: {
          createdAt: '2026-04-12T23:35:48.559Z',
          email: 'novo@example.com',
          emailVerified: true,
          id: '019d840d-29f7-7069-bcb2-e621931e79ba',
          image: null,
          name: 'Novo Usuário',
          role: 'admin',
          updatedAt: '2026-04-12T23:35:48.559Z',
        },
        message: 'Usuário criado com sucesso.',
        success: true,
      },
    ],
  },
)

const successUsuarioUpdated = t.Object(
  {
    data: usuarioSelectSchema,
    message: t.String({ description: 'Mensagem de sucesso da atualização' }),
    success: t.Literal(true),
  },
  {
    description: 'Usuário atualizado com sucesso',
    examples: [
      {
        data: {
          createdAt: '2026-04-12T20:48:03.857Z',
          email: 'admin.novo@example.com',
          emailVerified: true,
          id: '019d8373-96d0-7482-9838-a51b00466400',
          image: null,
          name: 'Administrador',
          role: 'admin',
          updatedAt: '2026-04-12T21:00:00.000Z',
        },
        message: 'Usuário atualizado com sucesso.',
        success: true,
      },
    ],
  },
)

const successUsuarios = t.Object(
  {
    data: t.Array(usuarioSelectSchema),
    message: t.String({ description: 'Mensagem de sucesso descritiva' }),
    success: t.Literal(true),
    total: t.Integer({ description: 'Quantidade total de registros', examples: [1] }),
  },
  {
    description: 'Resposta de sucesso com lista de usuários',
    examples: [
      {
        data: [
          {
            createdAt: '2026-04-12T20:48:03.857Z',
            email: 'admin@example.com',
            emailVerified: true,
            id: '019d8373-96d0-7482-9838-a51b00466400',
            image: null,
            name: 'Administrador SAME',
            role: 'admin',
            updatedAt: '2026-04-12T20:48:03.857Z',
          },
        ],
        message: 'Lista de usuários retornada com sucesso.',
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
 * Use sufixos por módulo (ex.: notFoundUsuario) para evitar colisões
 * e sobrescrita de schemas entre módulos.
 */
export const UsuarioModel = new Elysia({ name: 'UsuarioModel' }).model({
  createUsuario,
  deleteUsuario,
  emailConflictErrorUsuario: emailConflictError,
  notFoundUsuario: notFound,
  senhaAtualIncorretaUsuario: senhaAtualIncorretaError,
  successUsuario,
  successUsuarioCreated,
  successUsuarios,
  successUsuarioUpdated,
  updateUsuario,
  usuarioDeleteErrorUsuario: usuarioDeleteError,
  usuarioLastUserError,
  usuarioSelfDeleteError,
  validationErrorUsuario: validationError,
})
