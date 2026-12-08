import { Elysia } from 'elysia'

import { ROUTES } from '@/constants/routes'
import { TAGS } from '@/constants/tags'
import { authContext, exigirUsuario } from '@/plugins/auth-context'

import { ManutencaoModel } from './model'
import { ManutencaoService } from './service'

export const manutencaoRoutes = new Elysia({
  prefix: ROUTES.manutencao,
  tags: TAGS.manutencao,
})
  .use(authContext)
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
    '/sistema',
    async ({ user }) => {
      exigirUsuario(user)

      const result = await ManutencaoService.resetSistema()
      return {
        data: {
          totalEstagios: result.totalEstagios,
          totalEstudantes: result.totalEstudantes,
          totalFrequencias: result.totalFrequencias,
          totalMatriculas: result.totalMatriculas,
        },
        message:
          'Reset completo executado. Frequências, estágios, matrículas e estudantes foram apagados; cursos, calendários, usuários, sessões e convites foram preservados.',
        success: true as const,
      }
    },
    {
      detail: {
        description:
          'Reset TOTAL do sistema: apaga **todos** os dados operacionais (frequências, estágios, matrículas e estudantes) em uma única transação — ou apaga tudo, ou nada. Os **cursos são preservados**, assim como os calendários acadêmicos, usuários, sessões e convites. Não exige senha: a confirmação é feita pelo modal do frontend. Bloqueado (503) se houver importação ou outro reset em andamento.',
        summary: 'Resetar o sistema completo (base de dados)',
      },
      response: {
        200: 'successResetarSistema',
        500: 'internalError',
        503: 'concurrentError',
      },
    },
  )
