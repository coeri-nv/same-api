import { Elysia, t } from 'elysia'

import { ROUTES } from '@/constants/routes'
import { TAGS } from '@/constants/tags'

import { MatriculaModel } from './model'
import { MatriculaService } from './service'

export const matriculaRoutes = new Elysia({
  prefix: ROUTES.matricula,
  tags: TAGS.matricula,
})
  .use(MatriculaModel)

  .get(
    '',
    async () => {
      const matriculas = await MatriculaService.getAllMatriculas()
      return {
        data: matriculas,
        message: 'Lista de matrículas retornada com sucesso.',
        success: true,
        total: matriculas.length,
      } as const
    },
    {
      detail: {
        description: 'Retorna uma lista de todas as matrículas cadastradas.',
        summary: 'Lista todas as matrículas',
      },
      response: {
        200: 'successMatriculas',
      },
    },
  )

  .post(
    '',
    async ({ body, set }) => {
      const created = await MatriculaService.createMatricula(body)
      set.status = 201
      return {
        data: created,
        message: 'Matrícula criada com sucesso.',
        success: true,
      }
    },
    {
      body: 'createMatricula',
      detail: {
        description: 'Cria uma nova matrícula vinculando estudante a um curso com código único.',
        summary: 'Cria uma nova matrícula',
      },
      response: {
        201: 'successMatriculaCreated',
        400: 'validationErrorMatricula',
        409: 'codigoConflictError',
      },
    },
  )

  .get(
    '/:id',
    async ({ params }) => {
      const matricula = await MatriculaService.getMatriculaById(params.id)
      return {
        data: matricula,
        message: 'Matrícula encontrada com sucesso.',
        success: true,
      }
    },
    {
      detail: {
        description: 'Retorna os dados de uma matrícula específica pelo ID.',
        summary: 'Busca uma matrícula pelo ID',
      },
      params: t.Object({
        id: t.String({
          description: 'ID único da matrícula',
          examples: ['019d8373-96d0-7482-9838-a51b00466400'],
          format: 'uuid',
        }),
      }),
      response: {
        200: 'successMatricula',
        400: 'validationErrorMatricula',
        404: 'notFoundMatricula',
      },
    },
  )

  .put(
    '/:id',
    async ({ body, params }) => {
      const updated = await MatriculaService.updateMatricula(params.id, body)
      return {
        data: updated,
        message: 'Matrícula atualizada com sucesso.',
        success: true,
      }
    },
    {
      body: 'updateMatricula',
      detail: {
        description:
          'Atualiza os dados de uma matrícula específica. Todos os campos são opcionais.',
        summary: 'Atualiza uma matrícula',
      },
      params: t.Object({
        id: t.String({
          description: 'ID único da matrícula',
          examples: ['019d8373-96d0-7482-9838-a51b00466400'],
          format: 'uuid',
        }),
      }),
      response: {
        200: 'successMatricula',
        400: 'validationErrorMatricula',
        404: 'notFoundMatricula',
        409: 'codigoConflictError',
      },
    },
  )

  .delete(
    '/:id',
    async ({ params, set }) => {
      await MatriculaService.deleteMatricula(params.id)
      set.status = 204
      return null
    },
    {
      detail: {
        description: 'Deleta uma matrícula específica do sistema.',
        summary: 'Deleta uma matrícula',
      },
      params: t.Object({
        id: t.String({
          description: 'ID único da matrícula',
          examples: ['019d8373-96d0-7482-9838-a51b00466400'],
          format: 'uuid',
        }),
      }),
      response: {
        204: t.Null(),
        404: 'notFoundMatricula',
      },
    },
  )
