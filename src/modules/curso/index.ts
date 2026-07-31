import { Elysia, t } from 'elysia'

import { ROUTES } from '@/constants/routes'
import { TAGS } from '@/constants/tags'

import { CursoModel } from './model'
import { CursoService } from './service'

export const cursoRoutes = new Elysia({
  prefix: ROUTES.curso,
  tags: TAGS.curso,
})
  .use(CursoModel)

  .get(
    '',
    async () => {
      const cursos = await CursoService.getAllCursos()
      return {
        data: cursos,
        message: 'Lista de cursos retornada com sucesso.',
        success: true,
        total: cursos.length,
      } as const
    },
    {
      detail: {
        description: 'Retorna uma lista de todos os cursos cadastrados.',
        summary: 'Lista todos os cursos',
      },
      response: {
        200: 'successCursos',
      },
    },
  )

  .post(
    '',
    async ({ body, set }) => {
      const created = await CursoService.createCurso(body)
      set.status = 201
      return {
        data: created,
        message: 'Curso criado com sucesso.',
        success: true,
      }
    },
    {
      body: 'createCurso',
      detail: {
        description: 'Cria um novo curso com nome e prazos de integralização.',
        summary: 'Cria um novo curso',
      },
      response: {
        201: 'successCursoCreated',
        400: 'validationErrorCurso',
        409: 'nomeMatrizConflictError',
      },
    },
  )

  .get(
    '/:id',
    async ({ params }) => {
      const curso = await CursoService.getCursoById(params.id)
      return {
        data: curso,
        message: 'Curso encontrado com sucesso.',
        success: true,
      }
    },
    {
      detail: {
        description: 'Retorna os dados de um curso específico pelo ID.',
        summary: 'Busca um curso pelo ID',
      },
      params: t.Object({
        id: t.String({
          description: 'ID único do curso',
          examples: ['019d8373-96d0-7482-9838-a51b00466400'],
          format: 'uuid',
        }),
      }),
      response: {
        200: 'successCurso',
        400: 'validationErrorCurso',
        404: 'notFoundCurso',
      },
    },
  )

  .put(
    '/:id',
    async ({ body, params }) => {
      const updated = await CursoService.updateCurso(params.id, body)
      return {
        data: updated,
        message: 'Curso atualizado com sucesso.',
        success: true,
      }
    },
    {
      body: 'updateCurso',
      detail: {
        description: 'Atualiza os dados de um curso específico. Todos os campos são opcionais.',
        summary: 'Atualiza um curso',
      },
      params: t.Object({
        id: t.String({
          description: 'ID único do curso',
          examples: ['019d8373-96d0-7482-9838-a51b00466400'],
          format: 'uuid',
        }),
      }),
      response: {
        200: 'successCurso',
        400: 'validationErrorCurso',
        404: 'notFoundCurso',
        409: 'nomeMatrizConflictError',
      },
    },
  )

  .delete(
    '/:id',
    async ({ params, set }) => {
      await CursoService.deleteCurso(params.id)
      set.status = 204
      return null
    },
    {
      detail: {
        description: 'Deleta um curso específico do sistema.',
        summary: 'Deleta um curso',
      },
      params: t.Object({
        id: t.String({
          description: 'ID único do curso',
          examples: ['019d8373-96d0-7482-9838-a51b00466400'],
          format: 'uuid',
        }),
      }),
      response: {
        204: t.Null(),
        404: 'notFoundCurso',
        409: 'cursoHasMatriculas',
      },
    },
  )
