import { Type } from '@sinclair/typebox'
import { Elysia, t } from 'elysia'

const cursoDeletado = t.Object({
  id: t.String({
    description: 'UUID do curso deletado',
    examples: ['019d8373-96d0-7482-9838-a51b00466400'],
    format: 'uuid',
  }),
  nome: t.String({
    description: 'Nome do curso deletado',
    examples: ['Ciência da Computação'],
  }),
})

const senhaResetSistema = t.Object(
  {
    senha: t.String({
      description: 'Senha atual do admin logado (confirmação do reset)',
      examples: ['senha-antiga-123'],
      maxLength: 128,
      minLength: 1,
    }),
  },
  {
    description: 'Confirmação de intenção do reset do sistema — senha do admin logado',
  },
)

const senhaAtualIncorretaError = t.Object({
  error: t.Object({
    code: t.Literal('SENHA_ATUAL_INCORRETA'),
    details: t.Null(),
    message: t.Literal('Senha atual incorreta'),
    statusCode: t.Literal(400),
  }),
  success: t.Literal(false),
})

const internalError = t.Object(
  {
    error: t.Object(
      {
        code: t.String({ description: 'Código do erro ocorrido' }),
        details: t.Null({ description: 'Sem detalhes adicionais' }),
        message: t.String({ description: 'Mensagem descritiva do erro' }),
        statusCode: t.Literal(500, { description: 'Status HTTP 500' }),
      },
      { description: 'Objeto com informações do erro' },
    ),
    success: t.Literal(false, { description: 'Indica falha na requisição' }),
  },
  {
    description: 'Erro 500 retornado quando a operação de manutenção falha',
  },
)

const successDeletarCursos = t.Object(
  {
    data: t.Object({
      cursosDeletados: t.Array(cursoDeletado, {
        description: 'Lista de cursos que foram deletados',
      }),
      totalCursosComMatriculas: Type.Integer({
        description: 'Quantidade de cursos preservados por possuírem matrículas',
        examples: [0],
      }),
      totalDeletados: Type.Integer({
        description: 'Quantidade total de cursos deletados',
        examples: [5],
      }),
    }),
    message: t.String({ description: 'Mensagem de sucesso descritiva' }),
    success: t.Literal(true),
  },
  {
    description: 'Resposta de sucesso da operação de deletar cursos',
    examples: [
      {
        data: {
          cursosDeletados: [
            {
              id: '019d8373-96d0-7482-9838-a51b00466400',
              nome: 'Curso Sem Matrículas',
            },
          ],
          totalCursosComMatriculas: 0,
          totalDeletados: 1,
        },
        message: 'Cursos sem matrículas deletados com sucesso.',
        success: true,
      },
    ],
  },
)

const successDeletarCalendarios = t.Object(
  {
    data: t.Object({
      totalDeletados: Type.Integer({
        description: 'Quantidade total de calendários deletados',
        examples: [8],
      }),
    }),
    message: t.String({ description: 'Mensagem de sucesso descritiva' }),
    success: t.Literal(true),
  },
  {
    description: 'Resposta de sucesso da operação de deletar calendários',
    examples: [
      {
        data: {
          totalDeletados: 8,
        },
        message: 'Todos os semestres do calendário acadêmico foram deletados.',
        success: true,
      },
    ],
  },
)

/**
 * Erro lançado quando já existe outra operação pesada (importação ou reset
 * do sistema) em andamento — o mesmo lock global das importações.
 */
const concurrentError = t.Object(
  {
    error: t.Object({
      code: t.Literal('IMPORTACAO_CONCORRENTE'),
      details: t.Null({ description: 'Sem detalhes adicionais' }),
      message: t.String({
        description: 'Mensagem indicando operação pesada concorrente',
        examples: [
          'Já existe uma operação pesada em andamento (importação ou reset do sistema). Aguarde a conclusão antes de resetar o sistema.',
        ],
      }),
      statusCode: t.Literal(503, { description: 'Status HTTP 503' }),
    }),
    success: t.Literal(false, { description: 'Indica falha na requisição' }),
  },
  {
    description: 'Erro 503 quando já existe uma operação pesada em andamento',
  },
)

const successResetarSistema = t.Object(
  {
    data: t.Object({
      totalCalendarios: Type.Integer({
        description: 'Quantidade de semestres do calendário acadêmico apagados',
        examples: [8],
      }),
      totalCursos: Type.Integer({
        description: 'Quantidade de cursos apagados',
        examples: [12],
      }),
      totalEstagios: Type.Integer({
        description: 'Quantidade de estágios apagados',
        examples: [200],
      }),
      totalEstudantes: Type.Integer({
        description: 'Quantidade de estudantes apagados',
        examples: [30],
      }),
      totalFrequencias: Type.Integer({
        description: 'Quantidade de frequências apagadas',
        examples: [90],
      }),
      totalMatriculas: Type.Integer({
        description: 'Quantidade de matrículas apagadas',
        examples: [45],
      }),
    }),
    message: t.String({ description: 'Mensagem de sucesso descritiva' }),
    success: t.Literal(true),
  },
  {
    description: 'Resposta de sucesso da operação de reset completo do sistema',
    examples: [
      {
        data: {
          totalCalendarios: 8,
          totalCursos: 12,
          totalEstagios: 200,
          totalEstudantes: 30,
          totalFrequencias: 90,
          totalMatriculas: 45,
        },
        message: 'Reset completo executado. Todos os dados operacionais do sistema foram apagados.',
        success: true,
      },
    ],
  },
)

/** Model Injection Pattern */
export const ManutencaoModel = new Elysia({ name: 'ManutencaoModel' }).model({
  concurrentError,
  internalError,
  senhaAtualIncorretaError,
  senhaResetSistema,
  successDeletarCalendarios,
  successDeletarCursos,
  successResetarSistema,
})
