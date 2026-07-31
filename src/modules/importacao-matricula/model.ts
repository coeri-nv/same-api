import { Elysia, t } from 'elysia'

// ---------------------------------------------------------------------------
// Schemas compartilhados
// ---------------------------------------------------------------------------

const report = t.Object(
  {
    createdAt: t.String({
      description: 'Data de criação do relatório (ISO 8601)',
      examples: ['2026-04-12T20:48:03.857Z'],
      format: 'date-time',
    }),
    durationMs: t.Nullable(
      t.Integer({
        description: 'Duração total da importação em milissegundos',
        examples: [1234],
      }),
    ),
    errorMessage: t.Nullable(
      t.String({
        description: 'Mensagem de erro fatal, se houver',
        examples: [null, 'Arquivo XLSX corrompido'],
      }),
    ),
    failedRows: t.Integer({
      description: 'Quantidade de linhas com erro',
      examples: [2],
    }),
    filename: t.String({
      description: 'Nome do arquivo importado',
      examples: ['matriculas.xlsx'],
    }),
    finishedAt: t.Nullable(
      t.String({
        description: 'Data de conclusão (ISO 8601)',
        examples: ['2026-04-12T20:48:05.857Z'],
        format: 'date-time',
      }),
    ),
    id: t.String({
      description: 'ID único do relatório',
      examples: ['019d8373-96d0-7482-9838-a51b00466400'],
      format: 'uuid',
    }),
    processedRows: t.Integer({
      description: 'Total de linhas processadas',
      examples: [150],
    }),
    startedAt: t.String({
      description: 'Data de início da importação (ISO 8601)',
      examples: ['2026-04-12T20:48:03.857Z'],
      format: 'date-time',
    }),
    status: t.String({
      description: 'Status da importação (processing | success | failed)',
      examples: ['success'],
    }),
    successRows: t.Integer({
      description: 'Linhas importadas com sucesso',
      examples: [148],
    }),
    totalRows: t.Integer({
      description: 'Total de linhas no arquivo',
      examples: [150],
    }),
    updatedAt: t.String({
      description: 'Data da última atualização (ISO 8601)',
      examples: ['2026-04-12T20:48:05.857Z'],
      format: 'date-time',
    }),
  },
  {
    description: 'Relatório de importação de matrículas',
    examples: [
      {
        createdAt: '2026-04-12T20:48:03.857Z',
        durationMs: 1234,
        errorMessage: null,
        failedRows: 2,
        filename: 'matriculas.xlsx',
        finishedAt: '2026-04-12T20:48:05.857Z',
        id: '019d8373-96d0-7482-9838-a51b00466400',
        processedRows: 150,
        startedAt: '2026-04-12T20:48:03.857Z',
        status: 'success',
        successRows: 148,
        totalRows: 150,
        updatedAt: '2026-04-12T20:48:05.857Z',
      },
    ],
  },
)

const reportError = t.Object(
  {
    column: t.Nullable(
      t.String({
        description: 'Nome da coluna que causou o erro',
        examples: [null, 'email_institucional'],
      }),
    ),
    createdAt: t.String({
      description: 'Data de criação do erro (ISO 8601)',
      examples: ['2026-04-12T20:48:05.857Z'],
      format: 'date-time',
    }),
    error: t.String({
      description: 'Mensagem descritiva do erro',
      examples: ['Email institucional inválido: "inválido"'],
    }),
    id: t.String({
      description: 'ID único do erro',
      examples: ['019d8373-96d0-7482-9838-b51b00466501'],
      format: 'uuid',
    }),
    registration: t.Nullable(
      t.String({
        description: 'Código de matrícula do estudante',
        examples: ['202412345'],
      }),
    ),
    reportId: t.String({
      description: 'ID do relatório de importação',
      examples: ['019d8373-96d0-7482-9838-a51b00466400'],
      format: 'uuid',
    }),
    rowNumber: t.Integer({
      description: 'Número da linha no arquivo (1-based, incluindo cabeçalho)',
      examples: [5],
    }),
    studentName: t.Nullable(
      t.String({
        description: 'Nome do estudante',
        examples: ['João Silva'],
      }),
    ),
    value: t.Nullable(
      t.String({
        description: 'Valor que causou o erro',
        examples: [null, 'inválido'],
      }),
    ),
  },
  {
    description: 'Erro de linha na importação de matrículas',
    examples: [
      {
        column: 'email_institucional',
        createdAt: '2026-04-12T20:48:05.857Z',
        error: 'Email institucional inválido: "inválido"',
        id: '019d8373-96d0-7482-9838-b51b00466501',
        registration: '202412345',
        reportId: '019d8373-96d0-7482-9838-a51b00466400',
        rowNumber: 5,
        studentName: 'João Silva',
        value: 'inválido',
      },
    ],
  },
)

// ---------------------------------------------------------------------------
// Respostas de sucesso
// ---------------------------------------------------------------------------

const successReportsList = t.Object(
  {
    data: t.Array(report),
    message: t.String({ description: 'Mensagem de sucesso descritiva' }),
    success: t.Literal(true),
  },
  {
    description: 'Lista de relatórios de importação',
    examples: [
      {
        data: [
          {
            createdAt: '2026-04-12T20:48:03.857Z',
            durationMs: 1234,
            errorMessage: null,
            failedRows: 2,
            filename: 'matriculas.xlsx',
            finishedAt: '2026-04-12T20:48:05.857Z',
            id: '019d8373-96d0-7482-9838-a51b00466400',
            processedRows: 150,
            startedAt: '2026-04-12T20:48:03.857Z',
            status: 'success',
            successRows: 148,
            totalRows: 150,
            updatedAt: '2026-04-12T20:48:05.857Z',
          },
        ],
        message: 'Lista de relatórios retornada com sucesso.',
        success: true,
      },
    ],
  },
)

const successReportDetail = t.Object(
  {
    data: t.Object({
      errors: t.Array(reportError),
      report,
    }),
    message: t.String({ description: 'Mensagem de sucesso descritiva' }),
    success: t.Literal(true),
  },
  {
    description: 'Detalhes de um relatório de importação com seus erros',
    examples: [
      {
        data: {
          errors: [
            {
              column: null,
              createdAt: '2026-04-12T20:48:05.857Z',
              error: 'Email institucional inválido',
              id: '019d8373-96d0-7482-9838-b51b00466501',
              registration: '202412345',
              reportId: '019d8373-96d0-7482-9838-a51b00466400',
              rowNumber: 5,
              studentName: 'João Silva',
              value: null,
            },
          ],
          report: {
            createdAt: '2026-04-12T20:48:03.857Z',
            durationMs: 1234,
            errorMessage: null,
            failedRows: 1,
            filename: 'matriculas.xlsx',
            finishedAt: '2026-04-12T20:48:05.857Z',
            id: '019d8373-96d0-7482-9838-a51b00466400',
            processedRows: 150,
            startedAt: '2026-04-12T20:48:03.857Z',
            status: 'success',
            successRows: 149,
            totalRows: 150,
            updatedAt: '2026-04-12T20:48:05.857Z',
          },
        },
        message: 'Relatório encontrado com sucesso.',
        success: true,
      },
    ],
  },
)

const successReportErrors = t.Object(
  {
    data: t.Array(reportError),
    message: t.String({ description: 'Mensagem de sucesso descritiva' }),
    success: t.Literal(true),
    total: t.Integer({ description: 'Quantidade total de erros', examples: [2] }),
  },
  {
    description: 'Lista de erros de um relatório de importação',
    examples: [
      {
        data: [
          {
            column: null,
            createdAt: '2026-04-12T20:48:05.857Z',
            error: 'Email institucional inválido',
            id: '019d8373-96d0-7482-9838-b51b00466501',
            registration: '202412345',
            reportId: '019d8373-96d0-7482-9838-a51b00466400',
            rowNumber: 5,
            studentName: 'João Silva',
            value: null,
          },
        ],
        message: 'Erros do relatório retornados com sucesso.',
        success: true,
        total: 1,
      },
    ],
  },
)

// ---------------------------------------------------------------------------
// Erros
// ---------------------------------------------------------------------------

const validationError = t.Object(
  {
    error: t.Object({
      code: t.String({
        description: 'Código de erro',
        examples: ['VALIDATION_ERROR'],
      }),
      details: t.Array(t.Unknown(), {
        description: 'Detalhes dos erros de validação',
      }),
      message: t.String({ description: 'Mensagem de erro em português' }),
      statusCode: t.Integer({ description: 'Status HTTP' }),
    }),
    success: t.Literal(false),
  },
  {
    description: 'Erro de validação genérico',
  },
)

const rollbackDetails = t.Object({
  rollback: t.Boolean({
    description:
      'Indica se houve rollback no banco de dados (false = erro antes de qualquer modificação)',
    examples: [false],
  }),
})

const concurrentError = t.Object(
  {
    error: t.Object({
      code: t.Literal('IMPORTACAO_CONCORRENTE'),
      details: rollbackDetails,
      message: t.Literal('Já existe uma importação em andamento. Aguarde a conclusão.'),
      statusCode: t.Literal(503),
    }),
    success: t.Literal(false),
  },
  {
    description: 'Erro quando já existe uma importação em andamento',
    examples: [
      {
        error: {
          code: 'IMPORTACAO_CONCORRENTE',
          details: { rollback: false },
          message: 'Já existe uma importação em andamento. Aguarde a conclusão.',
          statusCode: 503,
        },
        success: false,
      },
    ],
  },
)

const reportNotFoundError = t.Object(
  {
    error: t.Object({
      code: t.Literal('IMPORTACAO_REPORT_NOT_FOUND', {
        description: 'Código de erro indicando que o relatório não foi encontrado',
        examples: ['IMPORTACAO_REPORT_NOT_FOUND'],
      }),
      details: rollbackDetails,
      message: t.Literal('Relatório de importação não encontrado', {
        description: 'Mensagem de erro em português',
        examples: ['Relatório de importação não encontrado'],
      }),
      statusCode: t.Literal(404, {
        description: 'Status HTTP 404 Not Found',
        examples: [404],
      }),
    }),
    success: t.Literal(false),
  },
  {
    description: 'Erro 404 retornado quando o relatório de importação não existe',
    examples: [
      {
        error: {
          code: 'IMPORTACAO_REPORT_NOT_FOUND',
          details: { rollback: false },
          message: 'Relatório de importação não encontrado',
          statusCode: 404,
        },
        success: false,
      },
    ],
  },
)

const fileTooLargeError = t.Object(
  {
    error: t.Object({
      code: t.Literal('IMPORTACAO_ARQUIVO_MUITO_GRANDE', {
        description: 'Código de erro indicando que o arquivo excede o tamanho máximo permitido',
        examples: ['IMPORTACAO_ARQUIVO_MUITO_GRANDE'],
      }),
      details: rollbackDetails,
      message: t.String({
        description: 'Mensagem de erro informando o tamanho máximo e o tamanho atual do arquivo',
        examples: ['Arquivo excede o tamanho máximo de 50MB (tamanho: 65.3MB)'],
      }),
      statusCode: t.Literal(413, {
        description: 'Status HTTP 413 Payload Too Large',
        examples: [413],
      }),
    }),
    success: t.Literal(false),
  },
  {
    description: 'Erro 413 retornado quando o arquivo XLSX excede o tamanho máximo configurado',
    examples: [
      {
        error: {
          code: 'IMPORTACAO_ARQUIVO_MUITO_GRANDE',
          details: { rollback: false },
          message: 'Arquivo excede o tamanho máximo de 50MB (tamanho: 65.3MB)',
          statusCode: 413,
        },
        success: false,
      },
    ],
  },
)

// ---------------------------------------------------------------------------
// Model (POST import)
// ---------------------------------------------------------------------------

const importErrorEntry = t.Object(
  {
    column: t.Nullable(
      t.String({
        description: 'Nome da coluna que causou o erro',
        examples: [null, 'email_institucional'],
      }),
    ),
    error: t.String({
      description: 'Mensagem descritiva do erro',
      examples: ['Email institucional inválido: "inválido"'],
    }),
    registration: t.Nullable(
      t.String({
        description: 'Código de matrícula do estudante',
        examples: ['202412345'],
      }),
    ),
    rowNumber: t.Integer({
      description: 'Número da linha no arquivo (1-based, incluindo cabeçalho)',
      examples: [5],
    }),
    studentName: t.Nullable(
      t.String({
        description: 'Nome do estudante',
        examples: ['João Silva'],
      }),
    ),
    value: t.Nullable(
      t.String({
        description: 'Valor que causou o erro',
        examples: [null, 'inválido'],
      }),
    ),
  },
  {
    description: 'Erro de linha reportado durante a importação',
  },
)

const importResult = t.Object(
  {
    coursesCreated: t.Integer({
      description: 'Quantidade de novos cursos criados durante a importação',
      examples: [3],
    }),
    durationMs: t.Number({
      description: 'Duração total da importação em milissegundos',
      examples: [1234],
    }),
    errors: t.Array(importErrorEntry, {
      description: 'Lista de erros de linha ocorridos durante a importação',
    }),
    filename: t.String({
      description: 'Nome do arquivo importado',
      examples: ['matriculas.xlsx'],
    }),
    processedRows: t.Integer({
      description: 'Total de linhas processadas',
      examples: [150],
    }),
    reportId: t.String({
      description: 'ID do relatório de importação',
      examples: ['019d8373-96d0-7482-9838-a51b00466400'],
      format: 'uuid',
    }),
    status: t.String({
      description: 'Status final da importação (success | failed)',
      examples: ['success'],
    }),
    successRows: t.Integer({
      description: 'Linhas importadas com sucesso',
      examples: [148],
    }),
    totalRows: t.Integer({
      description: 'Total de linhas no arquivo',
      examples: [150],
    }),
  },
  {
    description: 'Resultado da importação de matrículas',
    examples: [
      {
        coursesCreated: 3,
        durationMs: 1234,
        errors: [
          {
            column: null,
            error: 'Email institucional inválido: "inválido"',
            registration: '202412345',
            rowNumber: 5,
            studentName: 'João Silva',
            value: null,
          },
        ],
        filename: 'matriculas.xlsx',
        processedRows: 150,
        reportId: '019d8373-96d0-7482-9838-a51b00466400',
        status: 'success',
        successRows: 149,
        totalRows: 150,
      },
    ],
  },
)

const successImport = t.Object(
  {
    data: importResult,
    message: t.String({ description: 'Mensagem de sucesso' }),
    success: t.Literal(true),
  },
  {
    description: 'Resposta de sucesso da importação',
  },
)

// ---------------------------------------------------------------------------
// Model
// ---------------------------------------------------------------------------

/**
 * Model Injection Pattern
 *
 * ⚠️ As chaves dos modelos são registradas em um escopo GLOBAL do Elysia.
 * Por isso cada módulo precisa usar nomes ÚNICOS (sufixo Matricula/Frequencia),
 * caso contrário um módulo pode sobrescrever o schema de outro e campos
 * retornados (ex.: coursesCreated) são removidos durante a validação da resposta.
 */
export const ImportacaoMatriculaModel = new Elysia({
  name: 'ImportacaoMatriculaModel',
}).model({
  concurrentErrorMatricula: concurrentError,
  fileTooLargeErrorMatricula: fileTooLargeError,
  reportNotFoundErrorMatricula: reportNotFoundError,
  successImportMatricula: successImport,
  successReportDetailMatricula: successReportDetail,
  successReportErrorsMatricula: successReportErrors,
  successReportsListMatricula: successReportsList,
  validationErrorImportacaoMatricula: validationError,
})
