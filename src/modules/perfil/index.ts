import { Elysia, t } from 'elysia'

import { ROUTES } from '@/constants/routes'
import { TAGS } from '@/constants/tags'
import { UsuarioService } from '@/modules/usuario/service'
import { authContext, exigirSessao, exigirUsuario } from '@/plugins/auth-context'

import { PerfilModel } from './model'

export const perfilRoutes = new Elysia({
  prefix: ROUTES.perfil,
  tags: TAGS.perfil,
})
  .use(authContext)
  .use(PerfilModel)

  .get(
    '',
    async ({ user }) => {
      const usuario = exigirUsuario(user)
      const perfil = await UsuarioService.getUsuarioById(usuario.id)
      return {
        data: perfil,
        message: 'Perfil retornado com sucesso.',
        success: true,
      }
    },
    {
      detail: {
        description: 'Retorna os dados do usuário logado.',
        summary: 'Busca o próprio perfil',
      },
      response: {
        200: 'successPerfil',
        404: 'notFoundPerfil',
      },
    },
  )

  .put(
    '',
    async ({ body, user }) => {
      const usuario = exigirUsuario(user)
      const updated = await UsuarioService.updateUsuario(usuario.id, body)
      return {
        data: updated,
        message: 'Perfil atualizado com sucesso.',
        success: true,
      }
    },
    {
      body: 'updatePerfil',
      detail: {
        description:
          'Atualiza nome e/ou e-mail do usuário logado. A senha é alterada em /perfil/senha.',
        summary: 'Atualiza o próprio perfil',
      },
      response: {
        200: 'successPerfil',
        400: 'validationErrorPerfil',
        409: 'emailConflictErrorPerfil',
      },
    },
  )

  .post(
    '/senha',
    async ({ body, session, user }) => {
      const usuario = exigirUsuario(user)
      const sessaoAtual = exigirSessao(session)
      await UsuarioService.changePassword(
        usuario.id,
        body.senhaAtual,
        body.novaSenha,
        sessaoAtual.token,
      )
      return {
        data: null,
        message: 'Senha alterada com sucesso.',
        success: true,
      }
    },
    {
      body: 'changePassword',
      detail: {
        description:
          'Altera a senha do usuário logado (exige a senha atual). ' +
          'Outros dispositivos são desconectados.',
        summary: 'Troca a senha',
      },
      response: {
        200: 'successSenha',
        400: 'senhaAtualIncorretaError',
      },
    },
  )

  .delete(
    '',
    async ({ body, set, user }) => {
      const usuario = exigirUsuario(user)
      await UsuarioService.deleteAccount(usuario.id, body.senha)
      set.status = 204
      return null
    },
    {
      body: 'deletePerfil',
      detail: {
        description:
          'Exclui a conta do usuário logado (exige a senha atual como confirmação). ' +
          'Sessões e contas são removidas em cascata. Bloqueado quando é o único ' +
          'usuário do sistema.',
        summary: 'Exclui a própria conta',
      },
      response: {
        204: t.Null(),
        400: 'senhaAtualIncorretaError',
        409: 'usuarioLastUserPerfilError',
      },
    },
  )
