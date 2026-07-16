import { Type as T } from '@sinclair/typebox'
import { createInsertSchema, createSelectSchema, createUpdateSchema } from 'drizzle-typebox'

import {
  calendario as calendarioTable,
  curso as cursoTable,
  estudante as estudanteTable,
  matricula as matriculaTable,
} from '@/database/schema'

// ---------------------------------------------------------------------------
// Overrides helpers — adicionam descrições, exemplos e formatos consistentes
// ---------------------------------------------------------------------------

const ID = {
  id: T.String({
    description: 'ID único (UUID v7)',
    examples: ['019d8373-96d0-7482-9838-a51b00466400'],
    format: 'uuid',
  }),
}

const TIMESTAMPS_SELECT = {
  createdAt: T.String({
    description: 'Data de criação (ISO 8601)',
    examples: ['2026-04-11T10:30:00.000Z'],
    format: 'date-time',
  }),
  updatedAt: T.String({
    description: 'Data da última atualização (ISO 8601)',
    examples: ['2026-04-11T10:30:00.000Z'],
    format: 'date-time',
  }),
} as const

// ---------------------------------------------------------------------------
// Calendário
// ---------------------------------------------------------------------------

export const calendarioSelectSchema = createSelectSchema(calendarioTable, {
  ...ID,
  dataFim: T.String({
    description: 'Data de fim (YYYY-MM-DD)',
    examples: ['2026-12-31'],
    format: 'date',
  }),
  dataInicio: T.String({
    description: 'Data de início (YYYY-MM-DD)',
    examples: ['2026-02-01'],
    format: 'date',
  }),
  semestre: T.String({
    description: 'Período do calendário',
    examples: ['2026/1'],
  }),
  ...TIMESTAMPS_SELECT,
})

const _calendarioInsert = createInsertSchema(calendarioTable, {
  dataFim: T.String({
    description: 'Data de fim (YYYY-MM-DD)',
    examples: ['2026-12-31'],
    format: 'date',
  }),
  dataInicio: T.String({
    description: 'Data de início (YYYY-MM-DD)',
    examples: ['2026-02-01'],
    format: 'date',
  }),
  semestre: T.String({
    description: 'Período do calendário (ex: 2024/1)',
    examples: ['2026/1'],
    maxLength: 7,
    minLength: 4,
    pattern: '^\\d{4}/(1|2)$',
  }),
})

export const calendarioInsertSchema = T.Omit(_calendarioInsert, ['id', 'createdAt', 'updatedAt'])

const _calendarioUpdate = createUpdateSchema(calendarioTable, {
  dataFim: T.Optional(
    T.String({
      description: 'Nova data de fim (YYYY-MM-DD)',
      examples: ['2027-12-31'],
      format: 'date',
    }),
  ),
  dataInicio: T.Optional(
    T.String({
      description: 'Nova data de início (YYYY-MM-DD)',
      examples: ['2027-02-01'],
      format: 'date',
    }),
  ),
  semestre: T.Optional(
    T.String({
      description: 'Novo período do calendário (ex: 2025/2)',
      examples: ['2027/2'],
      maxLength: 7,
      minLength: 4,
      pattern: '^\\d{4}/(1|2)$',
    }),
  ),
})

export const calendarioUpdateSchema = T.Omit(_calendarioUpdate, ['id', 'createdAt', 'updatedAt'])

// ---------------------------------------------------------------------------
// Curso
// ---------------------------------------------------------------------------

export const cursoSelectSchema = createSelectSchema(cursoTable, {
  ...ID,
  matrizVinculo: T.Integer({
    description: 'Matriz de vínculo do curso',
    examples: [1],
  }),
  nome: T.String({ description: 'Nome completo do curso', examples: ['Ciência da Computação'] }),
  prazoIntegralizacaoSemestres: T.Integer({
    description: 'Prazo de integralização em semestres',
    examples: [8],
  }),
  prazoLimiteIntegralizacaoSemestres: T.Integer({
    description: 'Prazo limite de integralização em semestres',
    examples: [12],
  }),
  ...TIMESTAMPS_SELECT,
})

const _cursoInsert = createInsertSchema(cursoTable, {
  matrizVinculo: T.Integer({
    description: 'Matriz de vínculo do curso',
    examples: [1],
    minimum: 1,
  }),
  nome: T.String({
    description: 'Nome completo do curso',
    examples: ['Ciência da Computação'],
    maxLength: 150,
    minLength: 1,
  }),
  prazoIntegralizacaoSemestres: T.Integer({
    description: 'Prazo de integralização curricular em semestres',
    examples: [8],
    maximum: 18,
    minimum: 1,
  }),
  prazoLimiteIntegralizacaoSemestres: T.Integer({
    description: 'Prazo limite de integralização em semestres',
    examples: [12],
    maximum: 18,
    minimum: 1,
  }),
})

export const cursoInsertSchema = T.Omit(_cursoInsert, ['id', 'createdAt', 'updatedAt'])

const _cursoUpdate = createUpdateSchema(cursoTable, {
  matrizVinculo: T.Optional(
    T.Integer({
      description: 'Nova matriz de vínculo',
      examples: [2],
      minimum: 1,
    }),
  ),
  nome: T.Optional(
    T.String({
      description: 'Novo nome do curso',
      examples: ['Engenharia de Software'],
      maxLength: 150,
      minLength: 1,
    }),
  ),
  prazoIntegralizacaoSemestres: T.Optional(
    T.Integer({
      description: 'Novo prazo de integralização em semestres',
      examples: [10],
      maximum: 18,
      minimum: 1,
    }),
  ),
  prazoLimiteIntegralizacaoSemestres: T.Optional(
    T.Integer({
      description: 'Novo prazo limite de integralização em semestres',
      examples: [14],
      maximum: 18,
      minimum: 1,
    }),
  ),
})

export const cursoUpdateSchema = T.Omit(_cursoUpdate, ['id', 'createdAt', 'updatedAt'])

// ---------------------------------------------------------------------------
// Estudante
// ---------------------------------------------------------------------------

export const estudanteSelectSchema = createSelectSchema(estudanteTable, {
  ...ID,
  celular: T.Union([
    T.String({ description: 'Número de celular', examples: ['(11) 99999-8888'] }),
    T.Null(),
  ]),
  email: T.String({ description: 'Email do estudante', examples: ['joao@example.com'] }),
  nome: T.String({ description: 'Nome completo do estudante', examples: ['João Silva'] }),
  nomeSocial: T.Union([T.String({ description: 'Nome social', examples: ['Joana'] }), T.Null()]),
  ...TIMESTAMPS_SELECT,
})

const _estudanteInsert = createInsertSchema(estudanteTable, {
  celular: T.Optional(
    T.Union([
      T.String({ description: 'Número de celular', examples: ['(11) 99999-8888'], maxLength: 20 }),
      T.Null(),
    ]),
  ),
  email: T.String({
    description: 'Email único do estudante',
    examples: ['joao@example.com'],
    maxLength: 150,
  }),
  nome: T.String({
    description: 'Nome completo do estudante',
    examples: ['João Silva'],
    maxLength: 150,
    minLength: 1,
  }),
  nomeSocial: T.Optional(
    T.Union([
      T.String({ description: 'Nome social', examples: ['Joana'], maxLength: 150 }),
      T.Null(),
    ]),
  ),
})

export const estudanteInsertSchema = T.Omit(_estudanteInsert, ['id', 'createdAt', 'updatedAt'])

const _estudanteUpdate = createUpdateSchema(estudanteTable, {
  celular: T.Optional(
    T.Union([
      T.String({
        description: 'Novo número de celular',
        examples: ['(11) 99999-8888'],
        maxLength: 20,
      }),
      T.Null(),
    ]),
  ),
  email: T.Optional(
    T.String({
      description: 'Novo email (será validado contra duplicação)',
      examples: ['novo@example.com'],
      maxLength: 150,
    }),
  ),
  nome: T.Optional(
    T.String({
      description: 'Novo nome completo',
      examples: ['João da Silva'],
      maxLength: 150,
      minLength: 1,
    }),
  ),
  nomeSocial: T.Optional(
    T.Union([
      T.String({ description: 'Novo nome social', examples: ['Joana'], maxLength: 150 }),
      T.Null(),
    ]),
  ),
})

export const estudanteUpdateSchema = T.Omit(_estudanteUpdate, ['id', 'createdAt', 'updatedAt'])

// ---------------------------------------------------------------------------
// Matrícula
// ---------------------------------------------------------------------------

export const matriculaSelectSchema = createSelectSchema(matriculaTable, {
  ...ID,
  atividadeComplementar: T.Boolean({
    description: 'Indica se o estudante já concluiu a atividade complementar',
    examples: [false],
  }),
  codigoMatricula: T.String({
    description: 'Código único da matrícula',
    examples: ['2026.1.0001'],
  }),
  cursoId: T.String({
    description: 'ID do curso',
    examples: ['019d8373-96d0-7482-9838-a51b00466400'],
    format: 'uuid',
  }),
  dataIngresso: T.String({
    description: 'Data de ingresso (YYYY-MM-DD)',
    examples: ['2026-02-01'],
  }),
  dataProvavelConclusao: T.Union([
    T.String({
      description: 'Data provável de conclusão (YYYY-MM-DD)',
      examples: ['2030-12-31'],
      format: 'date',
    }),
    T.Null({ description: 'Data de conclusão não definida' }),
  ]),
  estagio: T.Boolean({
    description: 'Indica se o estudante já concluiu o estágio',
    examples: [false],
  }),
  estudanteId: T.String({
    description: 'ID do estudante',
    examples: ['019d8373-96d0-7482-9838-a51b00466400'],
    format: 'uuid',
  }),
  integralizacaoPorcentagemDisciplinas: T.Number({
    description: 'Porcentagem de integralização das disciplinas',
    examples: [45.5],
  }),
  periodoAtual: T.Integer({ description: 'Período/semestre atual', examples: [1] }),
  periodoEntrada: T.String({
    description: 'Período de entrada (ex: 2026/1)',
    examples: ['2026/1'],
  }),
  situacao: T.String({ description: 'Situação atual da matrícula', examples: ['Em curso'] }),
  tcc: T.Boolean({ description: 'Indica se o estudante já concluiu o TCC', examples: [false] }),
  ultimaModificacaoStatus: T.String({
    description: 'Data da última modificação de status (ISO 8601)',
    examples: ['2026-04-11T10:30:00.000Z'],
    format: 'date-time',
  }),
  ...TIMESTAMPS_SELECT,
})

const _matriculaInsert = createInsertSchema(matriculaTable, {
  atividadeComplementar: T.Optional(
    T.Boolean({
      description: 'Indica se o estudante já concluiu a atividade complementar',
      examples: [false],
    }),
  ),
  codigoMatricula: T.String({
    description: 'Código único da matrícula',
    examples: ['2026.1.0001'],
    maxLength: 30,
    minLength: 1,
  }),
  cursoId: T.String({
    description: 'ID do curso (UUID)',
    examples: ['019d8373-96d0-7482-9838-a51b00466400'],
    format: 'uuid',
  }),
  dataIngresso: T.String({
    description: 'Data de ingresso (YYYY-MM-DD)',
    examples: ['2026-02-01'],
    format: 'date',
  }),
  dataProvavelConclusao: T.Optional(
    T.Union([
      T.String({
        description: 'Data provável de conclusão (YYYY-MM-DD)',
        examples: ['2030-12-31'],
        format: 'date',
      }),
      T.Null({ description: 'Limpar data de conclusão' }),
    ]),
  ),
  estagio: T.Optional(
    T.Boolean({ description: 'Indica se o estudante já concluiu o estágio', examples: [false] }),
  ),
  estudanteId: T.String({
    description: 'ID do estudante (UUID)',
    examples: ['019d8373-96d0-7482-9838-a51b00466400'],
    format: 'uuid',
  }),
  integralizacaoPorcentagemDisciplinas: T.Optional(
    T.Number({
      description: 'Porcentagem de integralização (0 a 100)',
      examples: [0.0],
      maximum: 100,
      minimum: 0,
    }),
  ),
  periodoAtual: T.Integer({
    description: 'Período/semestre atual do estudante',
    examples: [1],
    maximum: 20,
    minimum: 1,
  }),
  periodoEntrada: T.String({
    description: 'Período de entrada (ex: 2026/1)',
    examples: ['2026/1'],
    maxLength: 7,
    minLength: 1,
  }),
  situacao: T.Optional(
    T.String({
      description: 'Situação atual da matrícula',
      examples: ['Em curso'],
      maxLength: 50,
    }),
  ),
  tcc: T.Optional(
    T.Boolean({ description: 'Indica se o estudante já concluiu o TCC', examples: [false] }),
  ),
})

export const matriculaInsertSchema = T.Omit(_matriculaInsert, [
  'id',
  'createdAt',
  'updatedAt',
  'ultimaModificacaoStatus',
])

const _matriculaUpdate = createUpdateSchema(matriculaTable, {
  atividadeComplementar: T.Optional(
    T.Boolean({
      description: 'Indica se o estudante já concluiu a atividade complementar',
      examples: [true],
    }),
  ),
  codigoMatricula: T.Optional(
    T.String({
      description: 'Novo código de matrícula',
      examples: ['2026.1.0002'],
      maxLength: 30,
      minLength: 1,
    }),
  ),
  cursoId: T.Optional(
    T.String({
      description: 'Novo ID do curso',
      examples: ['019d8373-96d0-7482-9838-a51b00466400'],
      format: 'uuid',
    }),
  ),
  dataIngresso: T.Optional(
    T.String({
      description: 'Nova data de ingresso (YYYY-MM-DD)',
      examples: ['2026-02-01'],
      format: 'date',
    }),
  ),
  dataProvavelConclusao: T.Optional(
    T.Union([
      T.String({
        description: 'Nova data provável de conclusão (YYYY-MM-DD)',
        examples: ['2030-12-31'],
        format: 'date',
      }),
      T.Null({ description: 'Limpar data de conclusão' }),
    ]),
  ),
  estagio: T.Optional(
    T.Boolean({ description: 'Indica se o estudante já concluiu o estágio', examples: [true] }),
  ),
  estudanteId: T.Optional(
    T.String({
      description: 'Novo ID do estudante',
      examples: ['019d8373-96d0-7482-9838-a51b00466400'],
      format: 'uuid',
    }),
  ),
  integralizacaoPorcentagemDisciplinas: T.Optional(
    T.Number({
      description: 'Nova porcentagem de integralização (0 a 100)',
      examples: [45.5],
      maximum: 100,
      minimum: 0,
    }),
  ),
  periodoAtual: T.Optional(
    T.Integer({
      description: 'Novo período/semestre atual',
      examples: [3],
      maximum: 20,
      minimum: 1,
    }),
  ),
  periodoEntrada: T.Optional(
    T.String({
      description: 'Novo período de entrada',
      examples: ['2026/1'],
      maxLength: 7,
      minLength: 1,
    }),
  ),
  situacao: T.Optional(
    T.String({ description: 'Nova situação da matrícula', examples: ['Trancado'], maxLength: 50 }),
  ),
  tcc: T.Optional(
    T.Boolean({ description: 'Indica se o estudante já concluiu o TCC', examples: [true] }),
  ),
})

export const matriculaUpdateSchema = T.Omit(_matriculaUpdate, [
  'id',
  'createdAt',
  'updatedAt',
  'ultimaModificacaoStatus',
])
