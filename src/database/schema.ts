import { relations } from 'drizzle-orm'
import {
  boolean,
  date,
  decimal,
  index,
  integer,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core'
import { v7 as uuidv7 } from 'uuid'

import {
  account,
  accountRelations,
  session,
  sessionRelations,
  user,
  userRelations,
  verification,
} from './auth-schema'

export { account, accountRelations, session, sessionRelations, user, userRelations, verification }

export const convite = pgTable('convite', {
  createdAt: timestamp('created_at', {
    mode: 'date',
    withTimezone: true,
  })
    .defaultNow()
    .notNull(),

  criadoPorId: text('criado_por_id')
    .notNull()
    .references(() => user.id, {
      onDelete: 'cascade',
    }),

  email: varchar('email', { length: 255 }).notNull(),

  expiresAt: timestamp('expires_at', {
    mode: 'date',
    withTimezone: true,
  }).notNull(),

  id: uuid('id')
    .$defaultFn(() => uuidv7())
    .primaryKey(),

  nome: varchar('nome', { length: 255 }),

  // Apenas o hash SHA-256 do token é armazenado — o token cru nunca vai ao banco
  tokenHash: text('token_hash').notNull(),

  updatedAt: timestamp('updated_at', {
    mode: 'date',
    withTimezone: true,
  })
    .defaultNow()
    .notNull(),

  usado: boolean('usado').default(false).notNull(),

  usadoEm: timestamp('usado_em', {
    mode: 'date',
    withTimezone: true,
  }),
})

export const estudante = pgTable('estudante', {
  celular: varchar('celular', { length: 20 }),

  createdAt: timestamp('created_at', {
    mode: 'date',
    withTimezone: true,
  })
    .defaultNow()
    .notNull(),

  email: varchar('email', { length: 255 }).notNull().unique(),

  id: uuid('id')
    .$defaultFn(() => uuidv7())
    .primaryKey(),

  nome: varchar('nome', { length: 255 }).notNull(),

  nomeSocial: varchar('nome_social', { length: 255 }),

  updatedAt: timestamp('updated_at', {
    mode: 'date',
    withTimezone: true,
  })
    .defaultNow()
    .notNull(),
})

export const curso = pgTable(
  'curso',
  {
    createdAt: timestamp('created_at', {
      mode: 'date',
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),

    id: uuid('id')
      .$defaultFn(() => uuidv7())
      .primaryKey(),

    matrizVinculo: integer('matriz_vinculo').notNull(),

    nome: varchar('nome', { length: 255 }).notNull(),

    prazoIntegralizacaoSemestres: smallint('prazo_integralizacao_semestres').notNull(),

    prazoLimiteIntegralizacaoSemestres: smallint('prazo_limite_integralizacao_semestres').notNull(),

    updatedAt: timestamp('updated_at', {
      mode: 'date',
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [uniqueIndex('curso_nome_matriz_idx').on(table.nome, table.matrizVinculo)],
)

export const calendario = pgTable('calendario', {
  createdAt: timestamp('created_at', {
    mode: 'date',
    withTimezone: true,
  })
    .defaultNow()
    .notNull(),

  dataFim: date('data_fim', { mode: 'string' }).notNull(),

  dataInicio: date('data_inicio', { mode: 'string' }).notNull(),

  id: uuid('id')
    .$defaultFn(() => uuidv7())
    .primaryKey(),

  semestre: varchar('semestre', { length: 7 }).notNull().unique(),

  updatedAt: timestamp('updated_at', {
    mode: 'date',
    withTimezone: true,
  })
    .defaultNow()
    .notNull(),
})

export const matricula = pgTable(
  'matricula',
  {
    atividadeComplementar: varchar('atividade_complementar', { length: 255 }),

    codigoMatricula: varchar('codigo_matricula', {
      length: 30,
    })
      .notNull()
      .unique(),

    createdAt: timestamp('created_at', {
      mode: 'date',
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),

    cursoId: uuid('curso_id')
      .notNull()
      .references(() => curso.id),

    dataIngresso: date('data_ingresso', { mode: 'string' }).notNull(),

    dataProvavelConclusao: date('data_provavel_conclusao', { mode: 'string' }).notNull(),

    estagio: varchar('estagio', { length: 255 }),

    estudanteId: uuid('estudante_id')
      .notNull()
      .references(() => estudante.id, {
        onDelete: 'cascade',
      }),

    id: uuid('id')
      .$defaultFn(() => uuidv7())
      .primaryKey(),

    integralizacaoPorcentagemDisciplinas: decimal('integralizacao_porcentagem_disciplinas', {
      mode: 'number',
      precision: 5,
      scale: 2,
    })
      .default(0.0)
      .notNull(),

    periodoAtual: smallint('periodo_atual').notNull(),

    periodoEntrada: varchar('periodo_entrada', {
      length: 7,
    }).notNull(),

    situacao: varchar('situacao', {
      length: 50,
    })
      .default('Em curso')
      .notNull(),

    tcc: varchar('tcc', { length: 255 }),

    ultimaModificacaoStatus: timestamp('ultima_modificacao_status', {
      mode: 'date',
      withTimezone: true,
    }),

    updatedAt: timestamp('updated_at', {
      mode: 'date',
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex('matricula_codigo_matricula_idx').on(table.codigoMatricula),
    uniqueIndex('matricula_estudante_curso_idx').on(table.estudanteId, table.cursoId),
  ],
)

export const conviteRelations = relations(convite, ({ one }) => ({
  criadoPor: one(user, {
    fields: [convite.criadoPorId],
    references: [user.id],
  }),
}))

export const estudanteRelations = relations(estudante, ({ many }) => ({
  matriculas: many(matricula),
}))

export const cursoRelations = relations(curso, ({ many }) => ({
  matriculas: many(matricula),
}))

export const matriculaRelations = relations(matricula, ({ one }) => ({
  curso: one(curso, {
    fields: [matricula.cursoId],
    references: [curso.id],
  }),

  estudante: one(estudante, {
    fields: [matricula.estudanteId],
    references: [estudante.id],
  }),
}))

export const frequencia = pgTable(
  'frequencia',
  {
    aulasPeriodo: integer('aulas_periodo').notNull(),

    classe: varchar('classe', { length: 255 }),

    createdAt: timestamp('created_at', {
      mode: 'date',
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),

    cursoId: uuid('curso_id')
      .notNull()
      .references(() => curso.id),

    emailInstitucional: varchar('email_institucional', { length: 255 }),

    estudanteId: uuid('estudante_id')
      .notNull()
      .references(() => estudante.id, {
        onDelete: 'cascade',
      }),

    faltas: integer('faltas').notNull().default(0),

    id: uuid('id')
      .$defaultFn(() => uuidv7())
      .primaryKey(),

    matriculaId: uuid('matricula_id')
      .notNull()
      .references(() => matricula.id, {
        onDelete: 'cascade',
      }),

    percentualFaltasNoPeriodo: decimal('percentual_faltas_no_periodo', {
      mode: 'number',
      precision: 5,
      scale: 2,
    }),

    percentualFaltasTotal: decimal('percentual_faltas_total', {
      mode: 'number',
      precision: 5,
      scale: 2,
    }),

    professor: varchar('professor', { length: 255 }).notNull(),

    quantidadeAulas: integer('quantidade_aulas'),

    situacaoUC: varchar('situacao_uc', { length: 50 }).notNull().default('Em curso'),

    unidadeCurricular: varchar('unidade_curricular', { length: 255 }).notNull(),

    updatedAt: timestamp('updated_at', {
      mode: 'date',
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex('frequencia_matricula_uc_idx').on(table.matriculaId, table.unidadeCurricular),
  ],
)

export const frequenciaRelations = relations(frequencia, ({ one }) => ({
  curso: one(curso, {
    fields: [frequencia.cursoId],
    references: [curso.id],
  }),

  estudante: one(estudante, {
    fields: [frequencia.estudanteId],
    references: [estudante.id],
  }),

  matricula: one(matricula, {
    fields: [frequencia.matriculaId],
    references: [matricula.id],
  }),
}))

// ---------------------------------------------------------------------------
// Estágios
// ---------------------------------------------------------------------------

/**
 * Registro de estágio importado do relatório XLSX do sistema de origem.
 *
 * Tabela AUTÔNOMA: a planilha de origem não fornece identificadores únicos
 * (e-mail, código de matrícula) para vincular com estudante/curso/matricula,
 * então os dados do relatório são preservados como snapshot textual, sem FK.
 * A unicidade fica por `codigoExterno` (ID do relatório), que também é a
 * chave de idempotência da importação (reimportar atualiza, não duplica).
 */
export const estagio = pgTable(
  'estagio',
  {
    cargaHoraria: smallint('carga_horaria'),

    /** ID externo do relatório — chave de idempotência da importação. */
    codigoExterno: integer('codigo_externo').notNull(),

    convenio: varchar('convenio', { length: 255 }),

    createdAt: timestamp('created_at', {
      mode: 'date',
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),

    /** Snapshot: código do curso no relatório (ex.: "098"). */
    cursoCodigo: varchar('curso_codigo', { length: 10 }),

    /** Snapshot: nome do curso no relatório. */
    cursoNome: varchar('curso_nome', { length: 255 }),

    dataFechamento: date('data_fechamento', { mode: 'string' }),

    dataInicio: date('data_inicio', { mode: 'string' }).notNull(),

    dataPrevisaoEncerramento: date('data_previsao_encerramento', { mode: 'string' }),

    /** Snapshot: nome do estudante no relatório (sem e-mail na origem). */
    estudanteNome: varchar('estudante_nome', { length: 255 }),

    id: uuid('id')
      .$defaultFn(() => uuidv7())
      .primaryKey(),

    orientador: varchar('orientador', { length: 255 }),

    /** "Sim" do relatório (célula vazia = null). */
    planoAtividades: boolean('plano_atividades'),

    situacao: varchar('situacao', { length: 50 }).notNull().default('Iniciado'),

    tipo: varchar('tipo', { length: 50 }).notNull(),

    updatedAt: timestamp('updated_at', {
      mode: 'date',
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex('estagio_codigo_externo_idx').on(table.codigoExterno),
    index('estagio_curso_codigo_idx').on(table.cursoCodigo),
    index('estagio_estudante_nome_idx').on(table.estudanteNome),
  ],
)

export const table = {
  account,
  accountRelations,
  calendario,
  convite,
  conviteRelations,
  curso,
  cursoRelations,
  estagio,
  estudante,
  estudanteRelations,
  frequencia,
  frequenciaRelations,
  matricula,
  matriculaRelations,
  session,
  sessionRelations,
  user,
  userRelations,
  verification,
} as const

export type Table = typeof table
