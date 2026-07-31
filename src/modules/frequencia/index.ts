import { Elysia, t } from 'elysia'

import { ROUTES } from '@/constants/routes'
import { TAGS } from '@/constants/tags'

import { FrequenciaModel } from './model'
import { FrequenciaService } from './service'

export const frequenciaRoutes = new Elysia({
  prefix: ROUTES.frequencia,
  tags: TAGS.frequencia,
})
  .use(FrequenciaModel)

  .get(
    '',
    async () => {
      const frequencias = await FrequenciaService.getAllFrequencias()
      return {
        data: frequencias,
        message: 'Lista de frequências retornada com sucesso.',
        success: true,
        total: frequencias.length,
      } as const
    },
    {
      detail: {
        description: 'Retorna uma lista de todas as frequências cadastradas.',
        summary: 'Lista todas as frequências',
      },
      response: {
        200: 'successFrequencias',
      },
    },
  )

  .post(
    '',
    async ({ body, set }) => {
      const created = await FrequenciaService.createFrequencia(body)
      set.status = 201
      return {
        data: created,
        message: 'Frequência criada com sucesso.',
        success: true,
      }
    },
    {
      body: 'createFrequencia',
      detail: {
        description: 'Cria um novo registro de frequência vinculando estudante, curso e matrícula.',
        summary: 'Cria um novo registro de frequência',
      },
      response: {
        201: 'successFrequenciaCreated',
        400: 'validationErrorFrequencia',
        409: 'ucConflictError',
      },
    },
  )

  .get(
    '/:id',
    async ({ params }) => {
      const frequencia = await FrequenciaService.getFrequenciaById(params.id)
      return {
        data: frequencia,
        message: 'Frequência encontrada com sucesso.',
        success: true,
      }
    },
    {
      detail: {
        description: 'Retorna os dados de uma frequência específica pelo ID.',
        summary: 'Busca uma frequência pelo ID',
      },
      params: t.Object({
        id: t.String({
          description: 'ID único da frequência',
          examples: ['019d8373-96d0-7482-9838-a51b00466400'],
          format: 'uuid',
        }),
      }),
      response: {
        200: 'successFrequenciaComEstudante',
        400: 'validationErrorFrequencia',
        404: 'notFoundFrequencia',
      },
    },
  )

  .put(
    '/:id',
    async ({ body, params }) => {
      const updated = await FrequenciaService.updateFrequencia(params.id, body)
      return {
        data: updated,
        message: 'Frequência atualizada com sucesso.',
        success: true,
      }
    },
    {
      body: 'updateFrequencia',
      detail: {
        description:
          'Atualiza os dados de uma frequência específica. Todos os campos são opcionais.',
        summary: 'Atualiza uma frequência',
      },
      params: t.Object({
        id: t.String({
          description: 'ID único da frequência',
          examples: ['019d8373-96d0-7482-9838-a51b00466400'],
          format: 'uuid',
        }),
      }),
      response: {
        200: 'successFrequencia',
        400: 'validationErrorFrequencia',
        404: 'notFoundFrequencia',
        409: 'ucConflictError',
      },
    },
  )

  .delete(
    '/:id',
    async ({ params, set }) => {
      await FrequenciaService.deleteFrequencia(params.id)
      set.status = 204
      return null
    },
    {
      detail: {
        description: 'Deleta uma frequência específica do sistema.',
        summary: 'Deleta uma frequência',
      },
      params: t.Object({
        id: t.String({
          description: 'ID único da frequência',
          examples: ['019d8373-96d0-7482-9838-a51b00466400'],
          format: 'uuid',
        }),
      }),
      response: {
        204: t.Null(),
        404: 'notFoundFrequencia',
      },
    },
  )
