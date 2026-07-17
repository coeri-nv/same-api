import { Elysia, t } from 'elysia'

import { ROUTES } from '@/constants/routes'
import { TAGS } from '@/constants/tags'

import { ImportacaoMatriculaModel } from './model'
import { ImportacaoMatriculaService } from './service'

export const importacaoMatriculaRoutes = new Elysia({
  prefix: ROUTES.importacaoMatricula,
  tags: TAGS.importacaoMatricula,
})
  .use(ImportacaoMatriculaModel)

  .post(
    '/',
    async ({ body: { file }, set }) => {
      const buffer = await file.arrayBuffer()
      const result = await ImportacaoMatriculaService.importar(buffer, file.name)

      set.status = 201

      return {
        data: result,
        message: 'Importação de matrículas concluída.',
        success: true,
      }
    },
    {
      body: t.Object({
        file: t.File({
          description: 'Arquivo XLSX com dados das matrículas',
          extension: ['xlsx'],
          maxSize: 10 * 1024 * 1024, // 10MB
          minSize: 1,
          type: [
            'application/octet-stream',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          ],
        }),
      }),
      detail: {
        description:
          'Importa matrículas a partir de um arquivo XLSX. Remove todos os estudantes e matrículas existentes, preserva cursos e calendários. Durante a importação, todas as outras rotas ficam indisponíveis.',
        summary: 'Importar matrículas via XLSX',
      },
      response: {
        201: 'successImport',
        400: 'validationError',
        409: 'concurrentError',
        503: 'concurrentError',
      },
    },
  )
