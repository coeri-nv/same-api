import { Type as T } from '@sinclair/typebox'
import { createInsertSchema, createSelectSchema, createUpdateSchema } from 'drizzle-typebox'

import {
  calendario as calendarioTable,
  curso as cursoTable,
  estagio as estagioTable,
  estudante as estudanteTable,
  frequencia as frequenciaTable,
  matricula as matriculaTable,
  user as userTable,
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
    examples: [
      'Curso Superior de Tecnologia em Análise e Desenvolvimento de Sistemas - Tecnologia',
    ],
    maxLength: 255,
    minLength: 1,
  }),
  prazoIntegralizacaoSemestres: T.Integer({
    description: 'Prazo de integralização curricular em semestres',
    examples: [8],
    maximum: 20,
    minimum: 1,
  }),
  prazoLimiteIntegralizacaoSemestres: T.Integer({
    description: 'Prazo limite de integralização em semestres',
    examples: [12],
    maximum: 40,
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
      examples: [
        'Curso Superior de Tecnologia em Análise e Desenvolvimento de Sistemas - Tecnologia',
      ],
      maxLength: 255,
      minLength: 1,
    }),
  ),
  prazoIntegralizacaoSemestres: T.Optional(
    T.Integer({
      description: 'Novo prazo de integralização em semestres',
      examples: [10],
      maximum: 20,
      minimum: 1,
    }),
  ),
  prazoLimiteIntegralizacaoSemestres: T.Optional(
    T.Integer({
      description: 'Novo prazo limite de integralização em semestres',
      examples: [14],
      maximum: 40,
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
    maxLength: 255,
  }),
  nome: T.String({
    description: 'Nome completo do estudante',
    examples: ['João Silva'],
    maxLength: 255,
    minLength: 1,
  }),
  nomeSocial: T.Optional(
    T.Union([
      T.String({ description: 'Nome social', examples: ['Joana'], maxLength: 255 }),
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
      maxLength: 255,
    }),
  ),
  nome: T.Optional(
    T.String({
      description: 'Novo nome completo',
      examples: ['João da Silva'],
      maxLength: 255,
      minLength: 1,
    }),
  ),
  nomeSocial: T.Optional(
    T.Union([
      T.String({ description: 'Novo nome social', examples: ['Joana'], maxLength: 255 }),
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
  atividadeComplementar: T.Union(
    [
      T.String({
        description:
          'Situação da atividade complementar (texto livre, ex.: "Concluído", "Em curso", "Aprovado por Nota")',
        examples: ['Concluído'],
      }),
      T.Null({ description: 'Acompanhamento de atividades complementares não informado' }),
    ],
    { description: 'Situação da atividade complementar da matrícula' },
  ),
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
  dataProvavelConclusao: T.String({
    description: 'Data provável de conclusão (YYYY-MM-DD)',
    examples: ['2030-12-31'],
    format: 'date',
  }),
  estagio: T.Union(
    [
      T.String({
        description:
          'Situação do estágio (texto livre, ex.: "Concluído", "Em curso", "Não iniciado")',
        examples: ['Em curso'],
      }),
      T.Null({ description: 'Acompanhamento de estágio não informado' }),
    ],
    { description: 'Situação do estágio da matrícula' },
  ),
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
  tcc: T.Union(
    [
      T.String({
        description:
          'Situação do TCC (texto livre, ex.: "Aprovado por Nota", "Em curso", "Concluído")',
        examples: ['Aprovado por Nota'],
      }),
      T.Null({ description: 'Acompanhamento de TCC não informado' }),
    ],
    { description: 'Situação do TCC da matrícula' },
  ),
  ultimaModificacaoStatus: T.Union([
    T.String({
      description: 'Data da última modificação de status (ISO 8601)',
      examples: ['2026-04-11T10:30:00.000Z'],
      format: 'date-time',
    }),
    T.Null({ description: 'Status ainda não modificado' }),
  ]),
  ...TIMESTAMPS_SELECT,
})

const _matriculaInsert = createInsertSchema(matriculaTable, {
  atividadeComplementar: T.Optional(
    T.Union([
      T.String({
        description: 'Situação da atividade complementar (texto livre)',
        examples: ['Concluído'],
        maxLength: 255,
      }),
      T.Null(),
    ]),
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
  dataProvavelConclusao: T.String({
    description: 'Data provável de conclusão (YYYY-MM-DD)',
    examples: ['2030-12-31'],
    format: 'date',
  }),
  estagio: T.Optional(
    T.Union([
      T.String({
        description: 'Situação do estágio (texto livre)',
        examples: ['Em curso'],
        maxLength: 255,
      }),
      T.Null(),
    ]),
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
    T.Union([
      T.String({
        description: 'Situação do TCC (texto livre)',
        examples: ['Aprovado por Nota'],
        maxLength: 255,
      }),
      T.Null(),
    ]),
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
    T.Union([
      T.String({
        description: 'Nova situação da atividade complementar (texto livre)',
        examples: ['Concluído'],
        maxLength: 255,
      }),
      T.Null(),
    ]),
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
    T.String({
      description: 'Nova data provável de conclusão (YYYY-MM-DD)',
      examples: ['2030-12-31'],
      format: 'date',
    }),
  ),
  estagio: T.Optional(
    T.Union([
      T.String({
        description: 'Nova situação do estágio (texto livre)',
        examples: ['Em curso'],
        maxLength: 255,
      }),
      T.Null(),
    ]),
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
    T.Union([
      T.String({
        description: 'Nova situação do TCC (texto livre)',
        examples: ['Aprovado por Nota'],
        maxLength: 255,
      }),
      T.Null(),
    ]),
  ),
})

export const matriculaUpdateSchema = T.Omit(_matriculaUpdate, [
  'id',
  'createdAt',
  'updatedAt',
  'ultimaModificacaoStatus',
])

// ---------------------------------------------------------------------------
// Usuário
// ---------------------------------------------------------------------------
// O id da tabela de auth é text (o Better Auth gera ids próprios), mas no SAME
// os usuários são criados com UUID — mantém o formato uuid nas respostas.

export const usuarioSelectSchema = createSelectSchema(userTable, {
  ...ID,
  email: T.String({
    description: 'Email do usuário',
    examples: ['admin@example.com'],
  }),
  emailVerified: T.Boolean({
    description: 'Indica se o email foi verificado',
    examples: [true],
  }),
  image: T.Union([
    T.String({ description: 'URL da imagem de perfil', examples: ['https://...'] }),
    T.Null(),
  ]),
  name: T.String({ description: 'Nome do usuário', examples: ['Administrador SAME'] }),
  role: T.String({ description: 'Role do usuário', examples: ['admin'] }),
  ...TIMESTAMPS_SELECT,
})

const _usuarioInsert = createInsertSchema(userTable, {
  email: T.String({
    description: 'Email único do usuário',
    examples: ['admin@example.com'],
    maxLength: 255,
  }),
  image: T.Optional(
    T.Union([
      T.String({
        description: 'URL da imagem de perfil',
        examples: ['https://...'],
        maxLength: 500,
      }),
      T.Null(),
    ]),
  ),
  name: T.String({
    description: 'Nome do usuário',
    examples: ['Administrador SAME'],
    maxLength: 255,
    minLength: 1,
  }),
  // Lista fechada: hoje existe apenas 'admin'. Novas roles entram aqui (e em
  // src/auth.ts + createAuthGuard) — evita roles arbitrárias via API.
  role: T.Optional(
    T.Union([T.Literal('admin')], {
      description: 'Role do usuário (padrão: admin)',
      examples: ['admin'],
    }),
  ),
})

export const usuarioInsertSchema = T.Composite([
  T.Omit(_usuarioInsert, ['id', 'createdAt', 'emailVerified', 'updatedAt']),
  T.Object({
    password: T.String({
      description: 'Senha do usuário (mínimo 8 caracteres)',
      examples: ['senha-segura-123'],
      maxLength: 128,
      minLength: 8,
    }),
  }),
])

const _usuarioUpdate = createUpdateSchema(userTable, {
  email: T.Optional(
    T.String({
      description: 'Novo email do usuário',
      examples: ['novo@example.com'],
      maxLength: 255,
    }),
  ),
  image: T.Optional(
    T.Union([
      T.String({
        description: 'Nova URL da imagem de perfil',
        examples: ['https://...'],
        maxLength: 500,
      }),
      T.Null(),
    ]),
  ),
  name: T.Optional(
    T.String({
      description: 'Novo nome do usuário',
      examples: ['Administrador'],
      maxLength: 255,
      minLength: 1,
    }),
  ),
  // Lista fechada — mesma regra do insert (ver acima).
  role: T.Optional(
    T.Union([T.Literal('admin')], {
      description: 'Nova role do usuário',
      examples: ['admin'],
    }),
  ),
})

export const usuarioUpdateSchema = T.Omit(_usuarioUpdate, [
  'id',
  'createdAt',
  'emailVerified',
  'updatedAt',
])

// ---------------------------------------------------------------------------
// Frequência
// ---------------------------------------------------------------------------

export const frequenciaSelectSchema = createSelectSchema(frequenciaTable, {
  ...ID,
  aulasPeriodo: T.Integer({
    description: 'Quantidade de aulas do período',
    examples: [60],
  }),
  classe: T.Union([
    T.String({ description: 'Classe/turma do estudante', examples: ['A'] }),
    T.Null(),
  ]),
  cursoId: T.String({
    description: 'ID do curso',
    examples: ['019d8373-96d0-7482-9838-a51b00466400'],
    format: 'uuid',
  }),
  emailInstitucional: T.Union([
    T.String({
      description: 'Email institucional do estudante',
      examples: ['joao@instituicao.edu'],
    }),
    T.Null(),
  ]),
  estudanteId: T.String({
    description: 'ID do estudante',
    examples: ['019d8373-96d0-7482-9838-a51b00466400'],
    format: 'uuid',
  }),
  faltas: T.Integer({
    description: 'Quantidade de faltas',
    examples: [5],
  }),
  matriculaId: T.String({
    description: 'ID da matrícula',
    examples: ['019d8373-96d0-7482-9838-a51b00466400'],
    format: 'uuid',
  }),
  percentualFaltasNoPeriodo: T.Union([
    T.Number({
      description: 'Percentual de faltas no período',
      examples: [8.33],
    }),
    T.Null(),
  ]),
  percentualFaltasTotal: T.Union([
    T.Number({
      description: 'Percentual de faltas total',
      examples: [10.5],
    }),
    T.Null(),
  ]),
  professor: T.String({
    description: 'Nome do professor',
    examples: ['Prof. Carlos'],
  }),
  quantidadeAulas: T.Union([
    T.Integer({
      description: 'Quantidade total de aulas',
      examples: [72],
    }),
    T.Null(),
  ]),
  situacaoUC: T.String({
    description: 'Situação da unidade curricular',
    examples: ['Em curso'],
  }),
  unidadeCurricular: T.String({
    description: 'Nome da unidade curricular',
    examples: ['Cálculo I'],
  }),
  ...TIMESTAMPS_SELECT,
})

const _frequenciaInsert = createInsertSchema(frequenciaTable, {
  aulasPeriodo: T.Integer({
    description: 'Quantidade de aulas do período',
    examples: [60],
    minimum: 1,
  }),
  classe: T.Optional(
    T.Union([T.String({ description: 'Classe/turma', examples: ['A'], maxLength: 255 }), T.Null()]),
  ),
  cursoId: T.String({
    description: 'ID do curso (UUID)',
    examples: ['019d8373-96d0-7482-9838-a51b00466400'],
    format: 'uuid',
  }),
  emailInstitucional: T.Optional(
    T.Union([
      T.String({
        description: 'Email institucional',
        examples: ['joao@instituicao.edu'],
        maxLength: 255,
      }),
      T.Null(),
    ]),
  ),
  estudanteId: T.String({
    description: 'ID do estudante (UUID)',
    examples: ['019d8373-96d0-7482-9838-a51b00466400'],
    format: 'uuid',
  }),
  faltas: T.Optional(
    T.Integer({
      description: 'Quantidade de faltas',
      examples: [5],
      minimum: 0,
    }),
  ),
  matriculaId: T.String({
    description: 'ID da matrícula (UUID)',
    examples: ['019d8373-96d0-7482-9838-a51b00466400'],
    format: 'uuid',
  }),
  percentualFaltasNoPeriodo: T.Optional(
    T.Union([
      T.Number({
        description: 'Percentual de faltas no período (0 a 100)',
        examples: [8.33],
        maximum: 100,
        minimum: 0,
      }),
      T.Null(),
    ]),
  ),
  percentualFaltasTotal: T.Optional(
    T.Union([
      T.Number({
        description: 'Percentual de faltas total (0 a 100)',
        examples: [10.5],
        maximum: 100,
        minimum: 0,
      }),
      T.Null(),
    ]),
  ),
  professor: T.String({
    description: 'Nome do professor',
    examples: ['Prof. Carlos'],
    maxLength: 255,
    minLength: 1,
  }),
  quantidadeAulas: T.Optional(
    T.Union([
      T.Integer({
        description: 'Quantidade total de aulas',
        examples: [72],
      }),
      T.Null(),
    ]),
  ),
  situacaoUC: T.Optional(
    T.String({
      description: 'Situação da unidade curricular',
      examples: ['Em curso'],
      maxLength: 50,
    }),
  ),
  unidadeCurricular: T.String({
    description: 'Nome da unidade curricular',
    examples: ['Prática Profissional Integrada: Desenvolvimento de Sistemas Orientado a Objetos'],
    maxLength: 255,
    minLength: 1,
  }),
})

export const frequenciaInsertSchema = T.Omit(_frequenciaInsert, ['id', 'createdAt', 'updatedAt'])

const _frequenciaUpdate = createUpdateSchema(frequenciaTable, {
  aulasPeriodo: T.Optional(
    T.Integer({
      description: 'Nova quantidade de aulas do período',
      examples: [80],
      minimum: 1,
    }),
  ),
  classe: T.Optional(
    T.Union([
      T.String({ description: 'Nova classe/turma', examples: ['B'], maxLength: 255 }),
      T.Null(),
    ]),
  ),
  cursoId: T.Optional(
    T.String({
      description: 'Novo ID do curso',
      examples: ['019d8373-96d0-7482-9838-a51b00466400'],
      format: 'uuid',
    }),
  ),
  emailInstitucional: T.Optional(
    T.Union([
      T.String({
        description: 'Novo email institucional',
        examples: ['maria@instituicao.edu'],
        maxLength: 255,
      }),
      T.Null(),
    ]),
  ),
  estudanteId: T.Optional(
    T.String({
      description: 'Novo ID do estudante',
      examples: ['019d8373-96d0-7482-9838-a51b00466400'],
      format: 'uuid',
    }),
  ),
  faltas: T.Optional(
    T.Integer({
      description: 'Nova quantidade de faltas',
      examples: [8],
      minimum: 0,
    }),
  ),
  matriculaId: T.Optional(
    T.String({
      description: 'Novo ID da matrícula',
      examples: ['019d8373-96d0-7482-9838-a51b00466400'],
      format: 'uuid',
    }),
  ),
  percentualFaltasNoPeriodo: T.Optional(
    T.Union([
      T.Number({
        description: 'Novo percentual de faltas no período (0 a 100)',
        examples: [12.5],
        maximum: 100,
        minimum: 0,
      }),
      T.Null(),
    ]),
  ),
  percentualFaltasTotal: T.Optional(
    T.Union([
      T.Number({
        description: 'Novo percentual de faltas total (0 a 100)',
        examples: [15.0],
        maximum: 100,
        minimum: 0,
      }),
      T.Null(),
    ]),
  ),
  professor: T.Optional(
    T.String({
      description: 'Novo nome do professor',
      examples: ['Prof. Ana'],
      maxLength: 255,
      minLength: 1,
    }),
  ),
  quantidadeAulas: T.Optional(
    T.Union([
      T.Integer({
        description: 'Nova quantidade total de aulas',
        examples: [90],
      }),
      T.Null(),
    ]),
  ),
  situacaoUC: T.Optional(
    T.String({
      description: 'Nova situação da unidade curricular',
      examples: ['Aprovado por Nota'],
      maxLength: 50,
    }),
  ),
  unidadeCurricular: T.Optional(
    T.String({
      description: 'Novo nome da unidade curricular',
      examples: ['Prática Profissional Integrada: Desenvolvimento de Sistemas Orientado a Objetos'],
      maxLength: 255,
      minLength: 1,
    }),
  ),
})

export const frequenciaUpdateSchema = T.Omit(_frequenciaUpdate, ['id', 'createdAt', 'updatedAt'])

// ---------------------------------------------------------------------------
// Estágio
// ---------------------------------------------------------------------------

export const estagioSelectSchema = createSelectSchema(estagioTable, {
  ...ID,
  cargaHoraria: T.Union([
    T.Integer({
      description: 'Carga horária do estágio (horas)',
      examples: [180],
    }),
    T.Null({ description: 'Carga horária não informada' }),
  ]),
  codigoExterno: T.Integer({
    description: 'ID externo do estágio no relatório de origem (chave de negócio única)',
    examples: [8112],
  }),
  convenio: T.Union([
    T.String({
      description: 'Convênio do estágio',
      examples: ['Estágio Interno - Edital nº 010/2023'],
    }),
    T.Null(),
  ]),
  cursoCodigo: T.Union([
    T.String({ description: 'Código do curso no relatório', examples: ['098'] }),
    T.Null(),
  ]),
  cursoNome: T.Union([
    T.String({
      description: 'Nome do curso no relatório (sem vínculo com a tabela curso)',
      examples: ['Técnico em Informática para Internet'],
    }),
    T.Null(),
  ]),
  dataFechamento: T.Union([
    T.String({ description: 'Data de fechamento (YYYY-MM-DD)', examples: ['2023-11-27'] }),
    T.Null({ description: 'Estágio ainda não fechado' }),
  ]),
  dataInicio: T.String({
    description: 'Data de início (YYYY-MM-DD)',
    examples: ['2023-03-20'],
    format: 'date',
  }),
  dataPrevisaoEncerramento: T.Union([
    T.String({
      description: 'Data de previsão de encerramento (YYYY-MM-DD)',
      examples: ['2023-06-09'],
    }),
    T.Null({ description: 'Previsão de encerramento não informada' }),
  ]),
  estudanteNome: T.Union([
    T.String({
      description: 'Nome do estudante no relatório (sem vínculo com a tabela estudante)',
      examples: ['JOE DOE'],
    }),
    T.Null(),
  ]),
  orientador: T.Union([
    T.String({ description: 'Nome do orientador', examples: ['PAULO'] }),
    T.Null(),
  ]),
  planoAtividades: T.Union([
    T.Boolean({
      description: 'Lançamento do plano de atividades avaliação ("Sim" do relatório)',
      examples: [true],
    }),
    T.Null({ description: 'Não informado no relatório' }),
  ]),
  situacao: T.String({
    description: 'Situação do estágio no relatório',
    examples: ['Finalizado'],
  }),
  tipo: T.String({
    description: 'Tipo do estágio',
    examples: ['Obrigatório'],
  }),
  ...TIMESTAMPS_SELECT,
})

const _estagioInsert = createInsertSchema(estagioTable, {
  cargaHoraria: T.Optional(
    T.Integer({
      description: 'Carga horária do estágio (horas)',
      examples: [180],
      minimum: 0,
    }),
  ),
  codigoExterno: T.Integer({
    description: 'ID externo do estágio no relatório de origem (deve ser único)',
    examples: [8112],
    minimum: 1,
  }),
  convenio: T.Optional(
    T.Union([
      T.String({
        description: 'Convênio do estágio',
        examples: ['Estágio Interno - Edital nº 010/2023'],
        maxLength: 255,
      }),
      T.Null(),
    ]),
  ),
  cursoCodigo: T.Optional(
    T.Union([
      T.String({
        description: 'Código do curso no relatório',
        examples: ['098'],
        maxLength: 10,
      }),
      T.Null(),
    ]),
  ),
  cursoNome: T.Optional(
    T.Union([
      T.String({
        description: 'Nome do curso no relatório',
        examples: ['Técnico em Informática para Internet'],
        maxLength: 255,
      }),
      T.Null(),
    ]),
  ),
  dataFechamento: T.Optional(
    T.Union([
      T.String({
        description: 'Data de fechamento (YYYY-MM-DD)',
        examples: ['2023-11-27'],
        format: 'date',
      }),
      T.Null(),
    ]),
  ),
  dataInicio: T.String({
    description: 'Data de início (YYYY-MM-DD)',
    examples: ['2023-03-20'],
    format: 'date',
  }),
  dataPrevisaoEncerramento: T.Optional(
    T.Union([
      T.String({
        description: 'Data de previsão de encerramento (YYYY-MM-DD)',
        examples: ['2023-06-09'],
        format: 'date',
      }),
      T.Null(),
    ]),
  ),
  estudanteNome: T.String({
    description: 'Nome do estudante no relatório',
    examples: ['JOE DOE'],
    maxLength: 255,
    minLength: 1,
  }),
  orientador: T.Optional(
    T.Union([
      T.String({
        description: 'Nome do orientador',
        examples: ['PAULO'],
        maxLength: 255,
      }),
      T.Null(),
    ]),
  ),
  planoAtividades: T.Optional(
    T.Union([
      T.Boolean({
        description: 'Lançamento do plano de atividades avaliação',
        examples: [true],
      }),
      T.Null(),
    ]),
  ),
  situacao: T.Optional(
    T.String({
      description: 'Situação do estágio no relatório (padrão: Iniciado)',
      examples: ['Finalizado'],
      maxLength: 50,
    }),
  ),
  tipo: T.String({
    description: 'Tipo do estágio (ex.: Obrigatório, Não Obrigatório)',
    examples: ['Obrigatório'],
    maxLength: 50,
    minLength: 1,
  }),
})

export const estagioInsertSchema = T.Omit(_estagioInsert, ['id', 'createdAt', 'updatedAt'])

const _estagioUpdate = createUpdateSchema(estagioTable, {
  cargaHoraria: T.Optional(
    T.Integer({
      description: 'Nova carga horária do estágio (horas)',
      examples: [240],
      minimum: 0,
    }),
  ),
  codigoExterno: T.Optional(
    T.Integer({
      description: 'Novo ID externo do relatório (deve permanecer único)',
      examples: [8113],
      minimum: 1,
    }),
  ),
  convenio: T.Optional(
    T.Union([
      T.String({
        description: 'Novo convênio do estágio',
        examples: ['Estágio Externo - Edital nº 011/2024'],
        maxLength: 255,
      }),
      T.Null(),
    ]),
  ),
  cursoCodigo: T.Optional(
    T.Union([
      T.String({
        description: 'Novo código do curso no relatório',
        examples: ['097'],
        maxLength: 10,
      }),
      T.Null(),
    ]),
  ),
  cursoNome: T.Optional(
    T.Union([
      T.String({
        description: 'Novo nome do curso no relatório',
        examples: ['Técnico em Informática para Internet'],
        maxLength: 255,
      }),
      T.Null(),
    ]),
  ),
  dataFechamento: T.Optional(
    T.Union([
      T.String({
        description: 'Nova data de fechamento (YYYY-MM-DD)',
        examples: ['2023-12-01'],
        format: 'date',
      }),
      T.Null(),
    ]),
  ),
  dataInicio: T.Optional(
    T.String({
      description: 'Nova data de início (YYYY-MM-DD)',
      examples: ['2023-04-01'],
      format: 'date',
    }),
  ),
  dataPrevisaoEncerramento: T.Optional(
    T.Union([
      T.String({
        description: 'Nova data de previsão de encerramento (YYYY-MM-DD)',
        examples: ['2023-07-01'],
        format: 'date',
      }),
      T.Null(),
    ]),
  ),
  estudanteNome: T.Optional(
    T.String({
      description: 'Novo nome do estudante no relatório',
      examples: ['JANE DOE'],
      maxLength: 255,
      minLength: 1,
    }),
  ),
  orientador: T.Optional(
    T.Union([
      T.String({
        description: 'Novo orientador',
        examples: ['MARIA'],
        maxLength: 255,
      }),
      T.Null(),
    ]),
  ),
  planoAtividades: T.Optional(
    T.Union([
      T.Boolean({
        description: 'Novo lançamento do plano de atividades avaliação',
        examples: [false],
      }),
      T.Null(),
    ]),
  ),
  situacao: T.Optional(
    T.String({
      description: 'Nova situação do estágio no relatório',
      examples: ['Iniciado'],
      maxLength: 50,
    }),
  ),
  tipo: T.Optional(
    T.String({
      description: 'Novo tipo do estágio',
      examples: ['Não Obrigatório'],
      maxLength: 50,
      minLength: 1,
    }),
  ),
})

export const estagioUpdateSchema = T.Omit(_estagioUpdate, ['id', 'createdAt', 'updatedAt'])
