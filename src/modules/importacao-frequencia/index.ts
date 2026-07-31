import { Elysia, t } from 'elysia'

import { ROUTES } from '@/constants/routes'
import { TAGS } from '@/constants/tags'
import { env } from '@/env'

import { ImportacaoArquivoInvalidoError, ImportacaoArquivoMuitoGrandeError } from './errors'
import { ImportacaoFrequenciaModel } from './model'
import { ImportacaoFrequenciaService } from './service'

/**
 * Tipos MIME aceitos para o arquivo XLSX.
 */
const MIME_TYPES_ACEITOS = [
  'application/octet-stream',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
]

/**
 * Extrai e valida manualmente o arquivo XLSX do FormData.
 * Usamos request.formData() em vez de t.File() para evitar o bug de memory
 * leak do parser multipart embutido do Elysia com arquivos grandes (>30MB).
 */
async function extrairArquivoDoFormData(request: Request): Promise<File> {
  const contentType = request.headers.get('content-type') ?? ''

  if (!contentType.includes('multipart/form-data')) {
    throw new ImportacaoArquivoInvalidoError(
      'Content-Type deve ser multipart/form-data para upload de arquivo',
    )
  }

  let formData: FormData

  try {
    formData = await request.formData()
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error)
    console.error(`[ImportacaoFrequencia] Erro ao parsear FormData: ${errorMessage}`)
    throw new ImportacaoArquivoInvalidoError(
      `Erro ao processar o formulário. A requisição pode estar corrompida: ${errorMessage}`,
    )
  }

  const file = formData.get('file')

  if (!file || !(file instanceof File)) {
    throw new ImportacaoArquivoInvalidoError('Nenhum arquivo foi enviado no campo "file"')
  }

  if (file.size === 0) {
    throw new ImportacaoArquivoInvalidoError('O arquivo enviado está vazio')
  }

  const maxSizeBytes = env.MAX_FILE_SIZE_MB * 1024 * 1024

  if (file.size > maxSizeBytes) {
    throw new ImportacaoArquivoMuitoGrandeError(
      env.MAX_FILE_SIZE_MB,
      (file.size / (1024 * 1024)).toFixed(1),
    )
  }

  const nomeArquivo = file.name.toLowerCase()

  if (!nomeArquivo.endsWith('.xlsx')) {
    throw new ImportacaoArquivoInvalidoError(
      `Formato de arquivo inválido: "${file.name}". Apenas arquivos .xlsx são aceitos`,
    )
  }

  if (!MIME_TYPES_ACEITOS.includes(file.type) && file.type !== '') {
    throw new ImportacaoArquivoInvalidoError(
      `Tipo de arquivo inválido: "${file.type}". Tipos aceitos: ${MIME_TYPES_ACEITOS.join(', ')}`,
    )
  }

  return file
}

export const importacaoFrequenciaRoutes = new Elysia({
  prefix: ROUTES.importacaoFrequencia,
  tags: TAGS.importacaoFrequencia,
})
  .use(ImportacaoFrequenciaModel)

  // -----------------------------------------------------------------------
  // GET / — Listar relatórios de importação
  // -----------------------------------------------------------------------

  .get(
    '/',
    async () => {
      const result = await ImportacaoFrequenciaService.listarRelatorios()

      return {
        data: result,
        message: 'Lista de relatórios retornada com sucesso.',
        success: true as const,
      }
    },
    {
      detail: {
        description:
          'Retorna todos os relatórios de importação de frequências, ordenados do mais recente para o mais antigo.',
        summary: 'Listar relatórios de importação',
      },
      response: {
        200: 'successReportsListFrequencia',
      },
    },
  )

  // -----------------------------------------------------------------------
  // GET /:id — Buscar relatório por ID com erros
  // -----------------------------------------------------------------------

  .get(
    '/:id',
    async ({ params }) => {
      const result = await ImportacaoFrequenciaService.buscarRelatorioPorId(params.id)

      return {
        data: result,
        message: 'Relatório encontrado com sucesso.',
        success: true as const,
      }
    },
    {
      detail: {
        description:
          'Retorna os detalhes de um relatório de importação específico, incluindo todos os erros de linha associados.',
        summary: 'Buscar relatório de importação por ID',
      },
      params: t.Object({
        id: t.String({
          description: 'ID único do relatório de importação',
          examples: ['019d8373-96d0-7482-9838-a51b00466400'],
          format: 'uuid',
        }),
      }),
      response: {
        200: 'successReportDetailFrequencia',
        400: 'validationErrorImportacaoFrequencia',
        404: 'reportNotFoundErrorFrequencia',
      },
    },
  )

  // -----------------------------------------------------------------------
  // GET /:id/errors — Listar erros de um relatório
  // -----------------------------------------------------------------------

  .get(
    '/:id/errors',
    async ({ params }) => {
      const errors = await ImportacaoFrequenciaService.buscarErrosPorRelatorioId(params.id)

      return {
        data: errors,
        message: 'Erros do relatório retornados com sucesso.',
        success: true as const,
        total: errors.length,
      }
    },
    {
      detail: {
        description:
          'Retorna todos os erros de linha associados a um relatório de importação específico, ordenados por número da linha.',
        summary: 'Listar erros de um relatório',
      },
      params: t.Object({
        id: t.String({
          description: 'ID único do relatório de importação',
          examples: ['019d8373-96d0-7482-9838-a51b00466400'],
          format: 'uuid',
        }),
      }),
      response: {
        200: 'successReportErrorsFrequencia',
        400: 'validationErrorImportacaoFrequencia',
        404: 'reportNotFoundErrorFrequencia',
      },
    },
  )

  // -----------------------------------------------------------------------
  // POST / — Importar frequências via XLSX
  // -----------------------------------------------------------------------

  .post(
    '/',
    async ({ request, set }) => {
      console.log('[ImportacaoFrequencia] Requisição recebida. Extraindo arquivo do FormData...')

      const file = await extrairArquivoDoFormData(request)

      console.log(
        `[ImportacaoFrequencia] Arquivo recebido: "${file.name}" (${file.size} bytes, type: ${file.type})`,
      )

      let buffer: ArrayBuffer

      try {
        buffer = await file.arrayBuffer()
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error)
        console.error(`[ImportacaoFrequencia] Erro ao ler arquivo "${file.name}": ${errorMessage}`)
        throw new ImportacaoArquivoInvalidoError(
          `Erro ao ler o arquivo enviado. O arquivo pode estar corrompido: ${errorMessage}`,
        )
      }

      console.log(
        `[ImportacaoFrequencia] Arquivo lido em memória (${buffer.byteLength} bytes). Iniciando processamento...`,
      )

      const startTime = Date.now()
      const result = await ImportacaoFrequenciaService.importar(buffer, file.name)
      const duration = Date.now() - startTime

      console.log(`[ImportacaoFrequencia] Processamento concluído em ${duration}ms`)

      set.status = 201

      return {
        data: result,
        message: 'Importação de frequências concluída.',
        success: true,
      }
    },
    {
      detail: {
        description:
          'Importa frequências a partir de um arquivo XLSX. Busca referências de estudantes, cursos e matrículas já existentes no sistema. Durante a importação, todas as outras rotas ficam indisponíveis.',
        summary: 'Importar frequências via XLSX',
      },
      response: {
        201: 'successImportFrequencia',
        400: 'validationErrorImportacaoFrequencia',
        413: 'fileTooLargeErrorFrequencia',
        503: 'concurrentErrorFrequencia',
      },
    },
  )
