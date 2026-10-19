import { Elysia, t } from 'elysia'

const createConvite = t.Object({
  email: t.String({
    description: 'E-mail do convidado',
    examples: ['fulano@ifms.edu.br'],
    format: 'email',
    maxLength: 255,
  }),
  nome: t.Optional(
    t.String({
      description: 'Nome do convidado (opcional — pode ser definido no aceite)',
      examples: ['Fulano de Tal'],
      maxLength: 255,
      minLength: 1,
    }),
  ),
})

const aceitarConvite = t.Object({
  nome: t.String({
    description: 'Nome do usuário',
    examples: ['Fulano de Tal'],
    maxLength: 255,
    minLength: 1,
  }),
  password: t.String({
    description: 'Senha do usuário (mínimo 8 caracteres)',
    examples: ['senha-segura-123'],
    maxLength: 128,
    minLength: 8,
  }),
  token: t.String({
    description: 'Token do convite (enviado no link)',
    examples: ['abc123...'],
  }),
})

const conviteBase = t.Object({
  createdAt: t.String({
    description: 'Data de criação (ISO 8601)',
    examples: ['2026-04-11T10:30:00.000Z'],
    format: 'date-time',
  }),
  criadoPorId: t.String({
    description: 'ID do admin que criou o convite',
    examples: ['019d8373-96d0-7482-9838-a51b00466400'],
  }),
  email: t.String({ description: 'E-mail do convidado', examples: ['fulano@ifms.edu.br'] }),
  expiresAt: t.String({
    description: 'Data de expiração do convite (ISO 8601)',
    examples: ['2026-04-18T10:30:00.000Z'],
    format: 'date-time',
  }),
  id: t.String({
    description: 'ID único do convite (UUID v7)',
    examples: ['019d8373-96d0-7482-9838-a51b00466400'],
    format: 'uuid',
  }),
  nome: t.Union([
    t.String({ description: 'Nome do convidado', examples: ['Fulano de Tal'] }),
    t.Null(),
  ]),
  updatedAt: t.String({
    description: 'Data da última atualização (ISO 8601)',
    examples: ['2026-04-11T10:30:00.000Z'],
    format: 'date-time',
  }),
  usado: t.Boolean({ description: 'Indica se o convite já foi utilizado' }),
  usadoEm: t.Union([
    t.String({
      description: 'Data de uso do convite (ISO 8601)',
      examples: ['2026-04-12T10:30:00.000Z'],
      format: 'date-time',
    }),
    t.Null(),
  ]),
})

const conviteCriado = t.Composite([
  conviteBase,
  t.Object({
    token: t.String({
      description: 'Token do convite — retornado apenas na criação (copie o link)',
      examples: ['abc123...'],
    }),
  }),
])

const conviteAceito = t.Object({
  data: t.Object({
    email: t.String({ description: 'E-mail do usuário criado' }),
    nome: t.String({ description: 'Nome do usuário criado' }),
  }),
  message: t.String({ description: 'Mensagem de sucesso' }),
  success: t.Literal(true),
})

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

const conviteInvalidError = t.Object({
  error: t.Object({
    code: t.Literal('CONVITE_INVALID', {
      description: 'Convite inválido, expirado ou já utilizado',
    }),
    details: t.Null(),
    message: t.Literal('Convite inválido ou expirado'),
    statusCode: t.Literal(400),
  }),
  success: t.Literal(false),
})

const conviteEmailPendenteError = t.Object({
  error: t.Object({
    code: t.Literal('CONVITE_EMAIL_PENDENTE'),
    details: t.Null(),
    message: t.Literal('Já existe um convite pendente para este e-mail'),
    statusCode: t.Literal(409),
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

/** Conflitos possíveis ao criar um convite (e-mail pendente ou já cadastrado). */
const conviteCreateConflictError = t.Union([conviteEmailPendenteError, emailConflictError])

const notFoundConvite = t.Object({
  error: t.Object({
    code: t.Literal('CONVITE_NOT_FOUND'),
    details: t.Null(),
    message: t.Literal('Convite não encontrado'),
    statusCode: t.Literal(404),
  }),
  success: t.Literal(false),
})

const successConviteCriado = t.Object({
  data: conviteCriado,
  message: t.String(),
  success: t.Literal(true),
})

const convitePendenteResult = t.Object({
  data: t.Union([
    t.Object({
      email: t.String({ description: 'E-mail com convite pendente' }),
    }),
    t.Null(),
  ]),
  message: t.String(),
  success: t.Literal(true),
})

const successConvites = t.Object({
  data: t.Array(conviteBase),
  message: t.String(),
  success: t.Literal(true),
  total: t.Integer(),
})

/**
 * Model Injection Pattern — chaves com sufixo por módulo para evitar
 * colisões no escopo global do Elysia.
 */
export const ConviteModel = new Elysia({ name: 'ConviteModel' }).model({
  aceitarConvite,
  conviteAceito,
  conviteCreateConflictError,
  conviteEmailPendenteError,
  conviteInvalidError,
  convitePendenteResult,
  createConvite,
  emailConflictErrorConvite: emailConflictError,
  notFoundConvite,
  successConviteCriado,
  successConvites,
  validationErrorConvite: validationError,
})
