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

// ---------------------------------------------------------------------------
// Import Reports
// ---------------------------------------------------------------------------

export const importReport = pgTable('import_report', {
  createdAt: timestamp('created_at', {
    mode: 'date',
    withTimezone: true,
  })
    .defaultNow()
    .notNull(),

  durationMs: integer('duration_ms'),

  errorMessage: varchar('error_message', { length: 1000 }),

  failedRows: integer('failed_rows').default(0).notNull(),

  filename: varchar('filename', { length: 255 }).notNull(),

  finishedAt: timestamp('finished_at', {
    mode: 'date',
    withTimezone: true,
  }),

  id: uuid('id')
    .$defaultFn(() => uuidv7())
    .primaryKey(),

  processedRows: integer('processed_rows').default(0).notNull(),

  startedAt: timestamp('started_at', {
    mode: 'date',
    withTimezone: true,
  })
    .defaultNow()
    .notNull(),

  status: varchar('status', { length: 20 }).notNull().default('processing'),

  successRows: integer('success_rows').default(0).notNull(),

  totalRows: integer('total_rows').default(0).notNull(),

  updatedAt: timestamp('updated_at', {
    mode: 'date',
    withTimezone: true,
  })
    .defaultNow()
    .notNull(),
})

export const importReportError = pgTable('import_report_error', {
  column: varchar('column', { length: 100 }),

  createdAt: timestamp('created_at', {
    mode: 'date',
    withTimezone: true,
  })
    .defaultNow()
    .notNull(),

  error: varchar('error', { length: 1000 }).notNull(),

  id: uuid('id')
    .$defaultFn(() => uuidv7())
    .primaryKey(),

  registration: varchar('registration', { length: 30 }),

  reportId: uuid('report_id')
    .notNull()
    .references(() => importReport.id, { onDelete: 'cascade' }),

  rowNumber: integer('row_number').notNull(),

  studentName: varchar('student_name', { length: 255 }),

  value: varchar('value', { length: 500 }),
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

export const importReportRelations = relations(importReport, ({ many }) => ({
  errors: many(importReportError),
}))

export const importReportErrorRelations = relations(importReportError, ({ one }) => ({
  report: one(importReport, {
    fields: [importReportError.reportId],
    references: [importReport.id],
  }),
}))

export const table = {
  calendario,
  curso,
  cursoRelations,
  estudante,
  estudanteRelations,
  frequencia,
  frequenciaRelations,
  importReport,
  importReportError,
  importReportErrorRelations,
  importReportRelations,
  matricula,
  matriculaRelations,
} as const

export type Table = typeof table
