import { Elysia, t } from 'elysia'

import { usuarioSelectSchema, usuarioUpdateSchema } from '@/validation/drizzle-schemas'

// O usuário não pode alterar a própria role — mudança de role é exclusiva das
// rotas de admin (/usuarios/:id). Sem isso, uma futura role não-admin poderia
// se promover via PUT /perfil.
const updatePerfil = t.Omit(usuarioUpdateSchema, ['role'])

const changePassword = t.Object({
  novaSenha: t.String({
    description: 'Nova senha (mínimo 8 caracteres)',
    examples: ['nova-senha-456'],
    maxLength: 128,
    minLength: 8,
  }),
  senhaAtual: t.String({
    description: 'Senha atual (confirmação)',
    examples: ['senha-antiga-123'],
    maxLength: 128,
    minLength: 1,
  }),
})

const deletePerfil = t.Object({
  senha: t.String({
    description: 'Senha atual (confirmação da exclusão)',
    examples: ['senha-antiga-123'],
    maxLength: 128,
    minLength: 1,
  }),
})

const usuarioLastUserPerfilError = t.Object({
  error: t.Object({
    code: t.Literal('USUARIO_LAST_USER'),
    details: t.Null({ description: 'Sem detalhes adicionais para este tipo de erro' }),
    message: t.Literal('Não é possível excluir o único usuário do sistema'),
    statusCode: t.Literal(409),
  }),
  success: t.Literal(false),
})

const successPerfil = t.Object(
  {
    data: usuarioSelectSchema,
    message: t.String({ description: 'Mensagem de sucesso descritiva' }),
    success: t.Literal(true),
  },
  {
    description: 'Perfil do usuário logado',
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
        message: 'Perfil retornado com sucesso.',
        success: true,
      },
    ],
  },
)

const successSenha = t.Object(
  {
    data: t.Null(),
    message: t.Literal('Senha alterada com sucesso.'),
    success: t.Literal(true),
  },
  { description: 'Senha alterada com sucesso' },
)

const validationErrorDetail = t.Object({
  field: t.String({ description: 'Nome do campo com erro' }),
  message: t.String({ description: 'Mensagem técnica de validação' }),
  problem: t.Optional(t.String({ description: 'Descrição humana do problema' })),
  value: t.Optional(t.Unknown({ description: 'Valor inválido enviado' })),
})

const validationError = t.Object({
  error: t.Object({
    code: t.Literal('VALIDATION_ERROR'),
    details: t.Array(validationErrorDetail),
    message: t.Literal('Dados inválidos'),
    statusCode: t.Literal(400),
  }),
  success: t.Literal(false),
})

const senhaAtualIncorretaError = t.Object({
  error: t.Object({
    code: t.Literal('SENHA_ATUAL_INCORRETA'),
    details: t.Null(),
    message: t.Literal('Senha atual incorreta'),
    statusCode: t.Literal(400),
  }),
  success: t.Literal(false),
})

const emailConflictError = t.Object({
  error: t.Object({
    code: t.Literal('EMAIL_ALREADY_EXISTS'),
    details: t.Null(),
    message: t.Literal('Email já cadastrado'),
    statusCode: t.Literal(409),
  }),
  success: t.Literal(false),
})

const notFoundPerfil = t.Object({
  error: t.Object({
    code: t.Literal('USUARIO_NOT_FOUND'),
    details: t.Null(),
    message: t.Literal('Usuário não encontrado'),
    statusCode: t.Literal(404),
  }),
  success: t.Literal(false),
})

/**
 * Model Injection Pattern — chaves com sufixo por módulo para evitar
 * colisões no escopo global do Elysia.
 */
export const PerfilModel = new Elysia({ name: 'PerfilModel' }).model({
  changePassword,
  deletePerfil,
  emailConflictErrorPerfil: emailConflictError,
  notFoundPerfil,
  senhaAtualIncorretaError,
  successPerfil,
  successSenha,
  updatePerfil,
  usuarioLastUserPerfilError,
  validationErrorPerfil: validationError,
})
