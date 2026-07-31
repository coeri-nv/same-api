import { Elysia, t } from 'elysia'

import { ROUTES } from '@/constants/routes'
import { TAGS } from '@/constants/tags'

import { EstudanteModel } from './model'
import { EstudanteService } from './service'

export const estudanteRoutes = new Elysia({
  prefix: ROUTES.estudante,
  tags: TAGS.estudante,
})
  .use(EstudanteModel)

  .get(
    '',
    async () => {
      const estudantes = await EstudanteService.getAllEstudantes()
      return {
        data: estudantes,
        message: 'Lista de estudantes retornada com sucesso.',
        success: true,
        total: estudantes.length,
      } as const
    },
    {
      detail: {
        description: 'Retorna uma lista de todos os estudantes cadastrados.',
        summary: 'Lista todos os estudantes',
      },
      response: {
        200: 'successEstudantes',
      },
    },
  )

  .post(
    '',
    async ({ body, set }) => {
      const created = await EstudanteService.createEstudante(body)
      set.status = 201
      return {
        data: created,
        message: 'Estudante criado com sucesso.',
        success: true,
      }
    },
    {
      body: 'createEstudante',
      detail: {
        description: 'Cria um novo estudante com email único.',
        summary: 'Cria um novo estudante',
      },
      response: {
        201: 'successEstudanteCreated',
        400: 'validationErrorEstudante',
        409: 'emailConflictError',
      },
    },
  )

  .get(
    '/:id',
    async ({ params }) => {
      const estudante = await EstudanteService.getEstudanteById(params.id)
      return {
        data: estudante,
        message: 'Estudante encontrado com sucesso.',
        success: true,
      }
    },
    {
      detail: {
        description: 'Retorna os dados de um estudante específico pelo ID.',
        summary: 'Busca um estudante pelo ID',
      },
      params: t.Object({
        id: t.String({
          description: 'ID único do estudante',
          examples: ['019d8373-96d0-7482-9838-a51b00466400'],
          format: 'uuid',
        }),
      }),
      response: {
        200: 'successEstudante',
        400: 'validationErrorEstudante',
        404: 'notFoundEstudante',
      },
    },
  )

  .put(
    '/:id',
    async ({ body, params }) => {
      const updated = await EstudanteService.updateEstudante(params.id, body)
      return {
        data: updated,
        message: 'Estudante atualizado com sucesso.',
        success: true,
      }
    },
    {
      body: 'updateEstudante',
      detail: {
        description: 'Atualiza os dados de um estudante específico. Todos os campos são opcionais.',
        summary: 'Atualiza um estudante',
      },
      params: t.Object({
        id: t.String({
          description: 'ID único do estudante',
          examples: ['019d8373-96d0-7482-9838-a51b00466400'],
          format: 'uuid',
        }),
      }),
      response: {
        200: 'successEstudanteUpdated',
        400: 'validationErrorEstudante',
        404: 'notFoundEstudante',
        409: 'emailConflictError',
      },
    },
  )

  .delete(
    '/:id',
    async ({ params, set }) => {
      await EstudanteService.deleteEstudante(params.id)
      set.status = 204
      return null
    },
    {
      detail: {
        description: 'Deleta um estudante específico do sistema.',
        summary: 'Deleta um estudante',
      },
      params: t.Object({
        id: t.String({
          description: 'ID único do estudante',
          examples: ['019d8373-96d0-7482-9838-a51b00466400'],
          format: 'uuid',
        }),
      }),
      response: {
        204: t.Null(),
        404: 'notFoundEstudante',
      },
    },
  )
