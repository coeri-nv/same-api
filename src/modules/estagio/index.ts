import { Elysia, t } from 'elysia'

import { ROUTES } from '@/constants/routes'
import { TAGS } from '@/constants/tags'

import { EstagioModel } from './model'
import { EstagioService } from './service'

export const estagioRoutes = new Elysia({
  prefix: ROUTES.estagio,
  tags: TAGS.estagio,
})
  .use(EstagioModel)

  .get(
    '',
    async () => {
      const estagios = await EstagioService.getAllEstagios()
      return {
        data: estagios,
        message: 'Lista de estágios retornada com sucesso.',
        success: true,
        total: estagios.length,
      } as const
    },
    {
      detail: {
        description:
          'Retorna uma lista de todos os estágios importados do relatório (snapshot autônomo).',
        summary: 'Lista todos os estágios',
      },
      response: {
        200: 'successEstagios',
      },
    },
  )

  .post(
    '',
    async ({ body, set }) => {
      const created = await EstagioService.createEstagio(body)
      set.status = 201
      return {
        data: created,
        message: 'Estágio criado com sucesso.',
        success: true,
      }
    },
    {
      body: 'createEstagio',
      detail: {
        description:
          'Cria um novo registro de estágio. O ID externo (COD do relatório de origem) deve ser único.',
        summary: 'Cria um novo registro de estágio',
      },
      response: {
        201: 'successEstagioCreated',
        400: 'validationErrorEstagio',
        409: 'codigoConflictErrorEstagio',
      },
    },
  )

  .get(
    '/:id',
    async ({ params }) => {
      const estagio = await EstagioService.getEstagioById(params.id)
      return {
        data: estagio,
        message: 'Estágio encontrado com sucesso.',
        success: true,
      }
    },
    {
      detail: {
        description: 'Retorna os dados de um estágio específico pelo ID.',
        summary: 'Busca um estágio pelo ID',
      },
      params: t.Object({
        id: t.String({
          description: 'ID único do estágio',
          examples: ['019d840d-29f7-7069-bcb2-e621931e79ba'],
          format: 'uuid',
        }),
      }),
      response: {
        200: 'successEstagio',
        400: 'validationErrorEstagio',
        404: 'notFoundEstagio',
      },
    },
  )

  .put(
    '/:id',
    async ({ body, params }) => {
      const updated = await EstagioService.updateEstagio(params.id, body)
      return {
        data: updated,
        message: 'Estágio atualizado com sucesso.',
        success: true,
      }
    },
    {
      body: 'updateEstagio',
      detail: {
        description: 'Atualiza os dados de um estágio específico. Todos os campos são opcionais.',
        summary: 'Atualiza um estágio',
      },
      params: t.Object({
        id: t.String({
          description: 'ID único do estágio',
          examples: ['019d840d-29f7-7069-bcb2-e621931e79ba'],
          format: 'uuid',
        }),
      }),
      response: {
        200: 'successEstagio',
        400: 'validationErrorEstagio',
        404: 'notFoundEstagio',
        409: 'codigoConflictErrorEstagio',
      },
    },
  )

  .delete(
    '/:id',
    async ({ params, set }) => {
      await EstagioService.deleteEstagio(params.id)
      set.status = 204
      return null
    },
    {
      detail: {
        description: 'Deleta um estágio específico do sistema.',
        summary: 'Deleta um estágio',
      },
      params: t.Object({
        id: t.String({
          description: 'ID único do estágio',
          examples: ['019d840d-29f7-7069-bcb2-e621931e79ba'],
          format: 'uuid',
        }),
      }),
      response: {
        204: t.Null(),
        404: 'notFoundEstagio',
      },
    },
  )
