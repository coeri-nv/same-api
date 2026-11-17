import { Elysia, t } from 'elysia'

import { ROUTES } from '@/constants/routes'
import { TAGS } from '@/constants/tags'
import { authContext, exigirUsuario } from '@/plugins/auth-context'

import { UsuarioSelfDeleteError } from './errors'
import { UsuarioModel } from './model'
import { UsuarioService } from './service'

export const usuarioRoutes = new Elysia({
  prefix: ROUTES.usuario,
  tags: TAGS.usuario,
})
  .use(authContext)
  .use(UsuarioModel)

  .get(
    '',
    async () => {
      const usuarios = await UsuarioService.getAllUsuarios()
      return {
        data: usuarios,
        message: 'Lista de usuários retornada com sucesso.',
        success: true,
        total: usuarios.length,
      } as const
    },
    {
      detail: {
        description: 'Retorna uma lista de todos os usuários cadastrados.',
        summary: 'Lista todos os usuários',
      },
      response: {
        200: 'successUsuarios',
      },
    },
  )

  .post(
    '',
    async ({ body, set }) => {
      const created = await UsuarioService.createUsuario(body)
      set.status = 201
      return {
        data: created,
        message: 'Usuário criado com sucesso.',
        success: true,
      }
    },
    {
      body: 'createUsuario',
      detail: {
        description: 'Cria um novo usuário com email único e senha (provedor credential).',
        summary: 'Cria um novo usuário',
      },
      response: {
        201: 'successUsuarioCreated',
        400: 'validationErrorUsuario',
        409: 'emailConflictErrorUsuario',
      },
    },
  )

  .get(
    '/:id',
    async ({ params }) => {
      const usuario = await UsuarioService.getUsuarioById(params.id)
      return {
        data: usuario,
        message: 'Usuário encontrado com sucesso.',
        success: true,
      }
    },
    {
      detail: {
        description: 'Retorna os dados de um usuário específico pelo ID.',
        summary: 'Busca um usuário pelo ID',
      },
      params: t.Object({
        id: t.String({
          description: 'ID único do usuário',
          examples: ['019d8373-96d0-7482-9838-a51b00466400'],
          format: 'uuid',
        }),
      }),
      response: {
        200: 'successUsuario',
        400: 'validationErrorUsuario',
        404: 'notFoundUsuario',
      },
    },
  )

  .put(
    '/:id',
    async ({ body, params }) => {
      const updated = await UsuarioService.updateUsuario(params.id, body)
      return {
        data: updated,
        message: 'Usuário atualizado com sucesso.',
        success: true,
      }
    },
    {
      body: 'updateUsuario',
      detail: {
        description:
          'Atualiza os dados de um usuário específico. Todos os campos são opcionais (senha não é alterada por esta rota).',
        summary: 'Atualiza um usuário',
      },
      params: t.Object({
        id: t.String({
          description: 'ID único do usuário',
          examples: ['019d8373-96d0-7482-9838-a51b00466400'],
          format: 'uuid',
        }),
      }),
      response: {
        200: 'successUsuarioUpdated',
        400: 'validationErrorUsuario',
        404: 'notFoundUsuario',
        409: 'emailConflictErrorUsuario',
      },
    },
  )

  .delete(
    '/:id',
    async ({ body, params, set, user }) => {
      const usuarioAtual = exigirUsuario(user)

      // A exclusão da própria conta continua exclusiva de DELETE /perfil,
      // que também encerra a sessão e limpa o cookie local no frontend.
      if (params.id === usuarioAtual.id) {
        throw new UsuarioSelfDeleteError()
      }

      await UsuarioService.deleteUsuarioByAdmin(usuarioAtual.id, params.id, body.senha)
      set.status = 204
      return null
    },
    {
      body: 'deleteUsuario',
      detail: {
        description:
          'Deleta um usuário específico do sistema (sessões e contas em cascata). ' +
          'Exige a **senha atual do admin logado** como confirmação e é bloqueado ' +
          'quando há apenas um usuário no sistema. A própria conta não pode ser ' +
          'excluída por esta rota — use DELETE /perfil.',
        summary: 'Deleta um usuário',
      },
      params: t.Object({
        id: t.String({
          description: 'ID único do usuário',
          examples: ['019d8373-96d0-7482-9838-a51b00466400'],
          format: 'uuid',
        }),
      }),
      response: {
        204: t.Null(),
        400: 'usuarioDeleteErrorUsuario',
        404: 'notFoundUsuario',
        409: 'usuarioLastUserError',
      },
    },
  )
