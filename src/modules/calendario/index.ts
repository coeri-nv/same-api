import { Elysia, t } from 'elysia'

import { ROUTES } from '@/constants/routes'
import { TAGS } from '@/constants/tags'

import { CalendarioModel } from './model'
import { CalendarioService } from './service'

export const calendarioRoutes = new Elysia({
  prefix: ROUTES.calendario,
  tags: TAGS.calendario,
})
  .use(CalendarioModel)

  .get(
    '',
    async () => {
      const calendarios = await CalendarioService.getAllCalendarios()
      return {
        data: calendarios,
        message: 'Lista de calendários retornada com sucesso.',
        success: true,
        total: calendarios.length,
      } as const
    },
    {
      detail: {
        description: 'Retorna uma lista de todos os calendários acadêmicos cadastrados.',
        summary: 'Lista todos os calendários',
      },
      response: {
        200: 'successCalendarios',
      },
    },
  )

  .post(
    '',
    async ({ body, set }) => {
      const created = await CalendarioService.createCalendario(body)
      set.status = 201
      return {
        data: created,
        message: 'Calendário criado com sucesso.',
        success: true,
      }
    },
    {
      body: 'createCalendario',
      detail: {
        description: 'Cria um novo calendário acadêmico com nome, data de início e fim.',
        summary: 'Cria um novo calendário',
      },
      response: {
        201: 'successCalendarioCreated',
        400: 'validationErrorCalendario',
        409: 'semestreConflictError',
      },
    },
  )

  .get(
    '/:id',
    async ({ params }) => {
      const calendario = await CalendarioService.getCalendarioById(params.id)
      return {
        data: calendario,
        message: 'Calendário encontrado com sucesso.',
        success: true,
      }
    },
    {
      detail: {
        description: 'Retorna os dados de um calendário específico pelo ID.',
        summary: 'Busca um calendário pelo ID',
      },
      params: t.Object({
        id: t.String({
          description: 'ID único do calendário',
          examples: ['019d8373-96d0-7482-9838-a51b00466400'],
          format: 'uuid',
        }),
      }),
      response: {
        200: 'successCalendario',
        400: 'validationErrorCalendario',
        404: 'notFoundCalendario',
      },
    },
  )

  .put(
    '/:id',
    async ({ body, params }) => {
      const updated = await CalendarioService.updateCalendario(params.id, body)
      return {
        data: updated,
        message: 'Calendário atualizado com sucesso.',
        success: true,
      }
    },
    {
      body: 'updateCalendario',
      detail: {
        description:
          'Atualiza os dados de um calendário específico. Todos os campos são opcionais.',
        summary: 'Atualiza um calendário',
      },
      params: t.Object({
        id: t.String({
          description: 'ID único do calendário',
          examples: ['019d8373-96d0-7482-9838-a51b00466400'],
          format: 'uuid',
        }),
      }),
      response: {
        200: 'successCalendario',
        400: 'validationErrorCalendario',
        404: 'notFoundCalendario',
        409: 'semestreConflictError',
      },
    },
  )

  .delete(
    '/:id',
    async ({ params, set }) => {
      await CalendarioService.deleteCalendario(params.id)
      set.status = 204
      return null
    },
    {
      detail: {
        description: 'Deleta um calendário específico do sistema.',
        summary: 'Deleta um calendário',
      },
      params: t.Object({
        id: t.String({
          description: 'ID único do calendário',
          examples: ['019d8373-96d0-7482-9838-a51b00466400'],
          format: 'uuid',
        }),
      }),
      response: {
        204: t.Null(),
        404: 'notFoundCalendario',
      },
    },
  )
