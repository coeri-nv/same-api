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

const successDeletarEstudantes = t.Object(
  {
    data: t.Object({
      totalDeletados: Type.Integer({
        description: 'Quantidade total de estudantes (e matrículas) deletados',
        examples: [30],
      }),
    }),
    message: t.String({ description: 'Mensagem de sucesso descritiva' }),
    success: t.Literal(true),
  },
  {
    description: 'Resposta de sucesso da operação de resetar estudantes',
    examples: [
      {
        data: {
          totalDeletados: 30,
        },
        message: 'Todos os estudantes e suas matrículas foram deletados.',
        success: true,
      },
    ],
  },
)

/** Model Injection Pattern */
export const ManutencaoModel = new Elysia({ name: 'ManutencaoModel' }).model({
  internalError,
  successDeletarCalendarios,
  successDeletarCursos,
  successDeletarEstudantes,
})
