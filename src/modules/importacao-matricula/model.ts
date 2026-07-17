import { Elysia, t } from 'elysia'

const importResult = t.Object(
  {
    durationMs: t.Number({
      description: 'Duração total da importação em milissegundos',
      examples: [1234],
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
        durationMs: 1234,
        filename: 'matriculas.xlsx',
        processedRows: 150,
        reportId: '019d8373-96d0-7482-9838-a51b00466400',
        status: 'success',
        successRows: 148,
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

const validationError = t.Object(
  {
    error: t.Object({
      code: t.String({
        description: 'Código de erro',
        examples: ['IMPORTACAO_COLUNAS_INVALIDAS'],
      }),
      details: t.Array(t.String(), {
        description: 'Detalhes dos erros de validação',
      }),
      message: t.String({ description: 'Mensagem de erro em português' }),
      statusCode: t.Integer({ description: 'Status HTTP' }),
    }),
    success: t.Literal(false),
  },
  {
    description: 'Erro de validação do arquivo de importação',
  },
)

const concurrentError = t.Object(
  {
    error: t.Object({
      code: t.Literal('IMPORTACAO_CONCORRENTE'),
      details: t.Null(),
      message: t.Literal('Já existe uma importação em andamento. Aguarde a conclusão.'),
      statusCode: t.Literal(503),
    }),
    success: t.Literal(false),
  },
  {
    description: 'Erro quando já existe uma importação em andamento',
  },
)

/** Model Injection Pattern */
export const ImportacaoMatriculaModel = new Elysia({
  name: 'ImportacaoMatriculaModel',
}).model({
  concurrentError,
  successImport,
  validationError,
})
