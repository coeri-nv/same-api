import { Elysia, t } from 'elysia'

import { ROUTES } from '@/constants/routes'
import { TAGS } from '@/constants/tags'
import { authContext, exigirUsuario } from '@/plugins/auth-context'

import { ConviteModel } from './model'
import { ConviteService } from './service'

export const conviteRoutes = new Elysia({
  prefix: ROUTES.convite,
  tags: TAGS.convite,
})
  .use(authContext)
  .use(ConviteModel)

  .get(
    '',
    async () => {
      const convites = await ConviteService.listarConvites()
      return {
        data: convites,
        message: 'Lista de convites retornada com sucesso.',
        success: true,
        total: convites.length,
      } as const
    },
    {
      detail: {
        description: 'Lista todos os convites criados (pendentes e utilizados).',
        summary: 'Lista convites',
      },
      response: {
        200: 'successConvites',
      },
    },
  )

  .post(
    '',
    async ({ body, set, user }) => {
      const criadoPor = exigirUsuario(user)
      const created = await ConviteService.criarConvite(body, criadoPor.id)
      set.status = 201
      return {
        data: created,
        message: 'Convite criado com sucesso.',
        success: true,
      }
    },
    {
      body: 'createConvite',
      detail: {
        description:
          'Cria um convite de acesso. O token é retornado apenas nesta resposta — ' +
          'copie o link para enviar ao convidado. O e-mail não pode pertencer a um ' +
          'usuário já cadastrado nem ter um convite pendente.',
        summary: 'Cria um convite',
      },
      response: {
        201: 'successConviteCriado',
        400: 'validationErrorConvite',
        409: 'conviteCreateConflictError',
      },
    },
  )

  .delete(
    '/:id',
    async ({ params, set }) => {
      await ConviteService.revogarConvite(params.id)
      set.status = 204
      return null
    },
    {
      detail: {
        description: 'Revoga um convite (pendente, utilizado ou expirado).',
        summary: 'Revoga um convite',
      },
      params: t.Object({
        id: t.String({
          description: 'ID único do convite',
          examples: ['019d8373-96d0-7482-9838-a51b00466400'],
          format: 'uuid',
        }),
      }),
      response: {
        204: t.Null(),
        404: 'notFoundConvite',
      },
    },
  )

  .get(
    '/pendente' as const,
    async ({ query }) => {
      const resultado = await ConviteService.verificarConvitePendente(query.email)

      // Resposta genérica de propósito: não revela se o e-mail existe no
      // sistema — apenas se há um convite pendente para ele
      return {
        data: resultado,
        message: 'Verificação concluída.',
        success: true,
      }
    },
    {
      detail: {
        description:
          'Rota pública — verifica se há um convite pendente para o e-mail informado. ' +
          'Usada na tela de login para avisar que o acesso depende de um convite.',
        summary: 'Verifica convite pendente por e-mail',
      },
      query: t.Object({
        email: t.String({
          description: 'E-mail do convidado',
          format: 'email',
          maxLength: 255,
        }),
      }),
      response: {
        200: 'convitePendenteResult',
      },
    },
  )

  .post(
    '/:id/reenviar',
    async ({ params }) => {
      // Revogar/reenviar não dependem de qual usuário está logado — o guard
      // global já garante a sessão (quando a autenticação está habilitada).
      const reenviado = await ConviteService.reenviarConvite(params.id)
      return {
        data: reenviado,
        message: 'Convite reenviado. Copie o novo link.',
        success: true,
      }
    },
    {
      detail: {
        description:
          'Rotaciona o token do convite pendente (invalida o link anterior) e retorna o novo link.',
        summary: 'Reenvia um convite',
      },
      params: t.Object({
        id: t.String({
          description: 'ID único do convite',
          format: 'uuid',
        }),
      }),
      response: {
        200: 'successConviteCriado',
        400: 'conviteInvalidError',
        404: 'notFoundConvite',
      },
    },
  )

  .post(
    '/aceitar',
    async ({ body, set }) => {
      const aceito = await ConviteService.aceitarConvite(body)
      set.status = 201
      return {
        data: aceito,
        message: 'Cadastro concluído com sucesso.',
        success: true,
      }
    },
    {
      body: 'aceitarConvite',
      detail: {
        description:
          'Rota pública — finaliza o cadastro do convidado. Valida o token, cria o usuário ' +
          'e marca o convite como utilizado (single-use). O frontend então faz o login ' +
          'automático com as credenciais recém-criadas.',
        summary: 'Aceita um convite (finaliza o cadastro)',
      },
      response: {
        201: 'conviteAceito',
        400: 'conviteInvalidError',
        409: 'emailConflictErrorConvite',
      },
    },
  )
