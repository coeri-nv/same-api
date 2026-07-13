import { relations } from 'drizzle-orm'
import {
  boolean,
  date,
  decimal,
  integer,
  pgTable,
  smallint,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core'
import { v7 as uuidv7 } from 'uuid'

export const estudante = pgTable('estudante', {
  celular: varchar('celular', { length: 20 }),

  createdAt: timestamp('created_at', {
    mode: 'date',
    withTimezone: true,
  })
    .defaultNow()
    .notNull(),

  email: varchar('email', { length: 150 }).notNull().unique(),

  id: uuid('id')
    .$defaultFn(() => uuidv7())
    .primaryKey(),

  nome: varchar('nome', { length: 150 }).notNull(),

  nomeSocial: varchar('nome_social', { length: 150 }),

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

    nome: varchar('nome', { length: 150 }).notNull(),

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
    atividadeComplementar: boolean('atividade_complementar').default(false).notNull(),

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

    estagio: boolean('estagio').default(false).notNull(),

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

    tcc: boolean('tcc').default(false).notNull(),

    ultimaModificacaoStatus: timestamp('ultima_modificacao_status', {
      mode: 'date',
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),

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

export const table = {
  calendario,
  curso,
  cursoRelations,
  estudante,
  estudanteRelations,
  matricula,
  matriculaRelations,
} as const

export type Table = typeof table
