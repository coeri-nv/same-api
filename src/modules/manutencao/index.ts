import { Elysia } from 'elysia'

import { ROUTES } from '@/constants/routes'
import { TAGS } from '@/constants/tags'

import { ManutencaoModel } from './model'
import { ManutencaoService } from './service'

export const manutencaoRoutes = new Elysia({
  prefix: ROUTES.manutencao,
  tags: TAGS.manutencao,
})
  .use(ManutencaoModel)

  .delete(
    '/cursos',
    async () => {
      const result = await ManutencaoService.deleteAllCursos()
      return {
        data: {
          cursosDeletados: result.cursosDeletados,
          totalCursosComMatriculas: result.totalCursosComMatriculas,
          totalDeletados: result.totalDeletados,
        },
        message: 'Cursos sem matrículas deletados com sucesso.',
        success: true as const,
      }
    },
    {
      detail: {
        description:
          'Apaga **apenas** cursos que não possuem matrículas vinculadas. Cursos com matrículas ativas são preservados automaticamente.',
        summary: 'Apagar todos os cursos sem matrículas',
      },
      response: {
        200: 'successDeletarCursos',
        500: 'internalError',
      },
    },
  )

  .delete(
    '/calendarios',
    async () => {
      const result = await ManutencaoService.deleteAllCalendarios()
      return {
        data: {
          totalDeletados: result.totalDeletados,
        },
        message: 'Todos os semestres do calendário acadêmico foram deletados.',
        success: true as const,
      }
    },
    {
      detail: {
        description: 'Apaga **todos** os semestres do calendário acadêmico.',
        summary: 'Apagar todos os calendários',
      },
      response: {
        200: 'successDeletarCalendarios',
        500: 'internalError',
      },
    },
  )

  .delete(
    '/estudantes',
    async () => {
      const result = await ManutencaoService.deleteAllEstudantesEMatriculas()
      return {
        data: {
          totalDeletados: result.totalDeletados,
        },
        message: 'Todos os estudantes e suas matrículas foram deletados.',
        success: true as const,
      }
    },
    {
      detail: {
        description:
          'Apaga **todos** os registros de estudantes e suas matrículas vinculadas (ON DELETE CASCADE).',
        summary: 'Resetar dados de estudantes',
      },
      response: {
        200: 'successDeletarEstudantes',
        500: 'internalError',
      },
    },
  )
