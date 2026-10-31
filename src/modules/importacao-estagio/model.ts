import { Type } from '@sinclair/typebox'
import { Elysia, t } from 'elysia'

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
      statusCode: Type.Integer({ description: 'Status HTTP' }),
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
        examples: [null, 'data_de_inicio'],
      }),
    ),
    error: t.String({
      description: 'Mensagem descritiva do erro',
      examples: ['Data de início inválida ou vazia: "31/99/2026"'],
    }),
    registration: t.Nullable(
      t.String({
        description: 'ID externo do estágio no relatório de origem',
        examples: ['14276'],
      }),
    ),
    rowNumber: Type.Integer({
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
    durationMs: t.Number({
      description: 'Duração total da importação em milissegundos',
      examples: [1234],
    }),
    errors: t.Array(importErrorEntry, {
      description: 'Lista de erros de linha ocorridos durante a importação',
    }),
    filename: t.String({
      description: 'Nome do arquivo importado',
      examples: ['estagios.xlsx'],
    }),
    processedRows: Type.Integer({
      description: 'Total de linhas processadas',
      examples: [2],
    }),
    status: t.String({
      description: 'Status final da importação (success | failed)',
      examples: ['success'],
    }),
    successRows: Type.Integer({
      description: 'Linhas importadas com sucesso',
      examples: [2],
    }),
    totalRows: Type.Integer({
      description: 'Total de linhas no arquivo',
      examples: [2],
    }),
  },
  {
    description: 'Resultado da importação de estágios',
    examples: [
      {
        durationMs: 1234,
        errors: [
          {
            column: null,
            error: 'Data de início inválida ou vazia: "31/99/2026"',
            registration: '14276',
            rowNumber: 5,
            studentName: 'João Silva',
            value: null,
          },
        ],
        filename: 'estagios.xlsx',
        processedRows: 2,
        status: 'success',
        successRows: 1,
        totalRows: 2,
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
 * Por isso cada módulo precisa usar nomes ÚNICOS (sufixo Estagio), caso
 * contrário um módulo pode sobrescrever o schema de outro e campos
 * retornados (ex.: successRows) são removidos durante a validação da resposta.
 */
export const ImportacaoEstagioModel = new Elysia({
  name: 'ImportacaoEstagioModel',
}).model({
  concurrentErrorEstagio: concurrentError,
  fileTooLargeErrorEstagio: fileTooLargeError,
  successImportEstagio: successImport,
  validationErrorImportacaoEstagio: validationError,
})
