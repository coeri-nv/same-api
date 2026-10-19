import { relations } from 'drizzle-orm'
import { boolean, pgTable, text, timestamp, varchar } from 'drizzle-orm/pg-core'

/**
 * Tabelas do Better Auth (user, session, account, verification).
 *
 * Os nomes das propriedades (camelCase) precisam bater exatamente com os
 * campos esperados pelo adapter do Better Auth — o mapeamento de colunas
 * (snake_case) é livre, mas os campos obrigatórios não podem ser renomeados
 * ou removidos.
 *
 * ── user ────────────────────────────────────────────────────────────────────
 * A tabela `user` é dividida em duas seções:
 *
 * 1. CAMPOS EXIGIDOS PELO BETTER AUTH — não renomear/remover; o adapter usa
 *    estes nomes para ler e gravar o usuário (id, name, email, emailVerified,
 *    image, createdAt, updatedAt).
 *
 * 2. CAMPOS DE NEGÓCIO — campos próprios do SAME, declarados também em
 *    `additionalFields` na config do Better Auth (src/auth.ts) para aparecerem
 *    na sessão. Para adicionar um campo novo no futuro:
 *      1. adicione a coluna nesta seção;
 *      2. declare em `additionalFields` no src/auth.ts;
 *      3. inclua no DTO/model do módulo src/modules/usuario.
 *    O módulo de usuário não importa o Better Auth — só o schema e a config
 *    precisam ser tocados quando o campo deve aparecer na sessão.
 */
export const user = pgTable('user', {
  // ── Campos exigidos pelo Better Auth ──────────────────────────────────────
  createdAt: timestamp('created_at', {
    mode: 'date',
    withTimezone: true,
  })
    .defaultNow()
    .notNull(),

  email: varchar('email', { length: 255 }).notNull().unique(),

  emailVerified: boolean('email_verified').default(false).notNull(),

  // id em text: o Better Auth gera ids próprios (e o script de admin usa UUID)
  id: text('id').primaryKey(),

  image: varchar('image', { length: 500 }),

  name: varchar('name', { length: 255 }).notNull(),

  // ── Campos de negócio (SAME) ──────────────────────────────────────────────
  // Role do usuário: hoje existe apenas 'admin' (padrão), mas o modelo já
  // aceita outras roles no futuro (ex.: 'coordenador') sem migração.
  role: varchar('role', { length: 50 }).default('admin').notNull(),

  updatedAt: timestamp('updated_at', {
    mode: 'date',
    withTimezone: true,
  })
    .defaultNow()
    .notNull(),
})

export const session = pgTable('session', {
  createdAt: timestamp('created_at', {
    mode: 'date',
    withTimezone: true,
  })
    .defaultNow()
    .notNull(),

  expiresAt: timestamp('expires_at', {
    mode: 'date',
    withTimezone: true,
  }).notNull(),

  id: text('id').primaryKey(),

  ipAddress: text('ip_address'),

  token: text('token').notNull().unique(),

  updatedAt: timestamp('updated_at', {
    mode: 'date',
    withTimezone: true,
  })
    .defaultNow()
    .notNull(),

  userAgent: text('user_agent'),

  userId: text('user_id')
    .notNull()
    .references(() => user.id, {
      onDelete: 'cascade',
    }),
})

export const account = pgTable('account', {
  accessToken: text('access_token'),

  accessTokenExpiresAt: timestamp('access_token_expires_at', {
    mode: 'date',
    withTimezone: true,
  }),

  accountId: text('account_id').notNull(),

  createdAt: timestamp('created_at', {
    mode: 'date',
    withTimezone: true,
  })
    .defaultNow()
    .notNull(),

  id: text('id').primaryKey(),

  idToken: text('id_token'),

  password: text('password'),

  providerId: text('provider_id').notNull(),

  refreshToken: text('refresh_token'),

  refreshTokenExpiresAt: timestamp('refresh_token_expires_at', {
    mode: 'date',
    withTimezone: true,
  }),

  scope: text('scope'),

  updatedAt: timestamp('updated_at', {
    mode: 'date',
    withTimezone: true,
  })
    .defaultNow()
    .notNull(),

  userId: text('user_id')
    .notNull()
    .references(() => user.id, {
      onDelete: 'cascade',
    }),
})

export const verification = pgTable('verification', {
  createdAt: timestamp('created_at', {
    mode: 'date',
    withTimezone: true,
  })
    .defaultNow()
    .notNull(),

  expiresAt: timestamp('expires_at', {
    mode: 'date',
    withTimezone: true,
  }).notNull(),

  id: text('id').primaryKey(),

  identifier: text('identifier').notNull(),

  updatedAt: timestamp('updated_at', {
    mode: 'date',
    withTimezone: true,
  })
    .defaultNow()
    .notNull(),

  value: text('value').notNull(),
})

export const userRelations = relations(user, ({ many }) => ({
  accounts: many(account),

  sessions: many(session),
}))

export const sessionRelations = relations(session, ({ one }) => ({
  user: one(user, {
    fields: [session.userId],
    references: [user.id],
  }),
}))

export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, {
    fields: [account.userId],
    references: [user.id],
  }),
}))
