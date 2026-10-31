import { Elysia } from 'elysia'

import { ROUTES } from '@/constants/routes'
import { TAGS } from '@/constants/tags'
import { env } from '@/env'

import { ImportacaoArquivoInvalidoError, ImportacaoArquivoMuitoGrandeError } from './errors'
import { ImportacaoEstagioModel } from './model'
import { ImportacaoEstagioService } from './service'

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
    console.error(`[Importacao] Erro ao parsear FormData: ${errorMessage}`)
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

export const importacaoEstagioRoutes = new Elysia({
  prefix: ROUTES.importacaoEstagio,
  tags: TAGS.importacaoEstagio,
})
  .use(ImportacaoEstagioModel)

  // -----------------------------------------------------------------------
  // POST / — Importar estágios via XLSX
  // -----------------------------------------------------------------------

  .post(
    '',
    async ({ request, set }) => {
      console.log('[Importacao] Requisição recebida. Extraindo arquivo do FormData...')

      const file = await extrairArquivoDoFormData(request)

      console.log(
        `[Importacao] Arquivo recebido: "${file.name}" (${file.size} bytes, type: ${file.type})`,
      )

      let buffer: ArrayBuffer

      try {
        buffer = await file.arrayBuffer()
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error)
        console.error(`[Importacao] Erro ao ler arquivo "${file.name}": ${errorMessage}`)
        throw new ImportacaoArquivoInvalidoError(
          `Erro ao ler o arquivo enviado. O arquivo pode estar corrompido: ${errorMessage}`,
        )
      }

      console.log(
        `[Importacao] Arquivo lido em memória (${buffer.byteLength} bytes). Iniciando processamento...`,
      )

      const startTime = Date.now()
      const result = await ImportacaoEstagioService.importar(buffer, file.name)
      const duration = Date.now() - startTime

      console.log(`[Importacao] Processamento concluído em ${duration}ms`)

      set.status = 201

      return {
        data: result,
        message: 'Importação de estágios concluída.',
        success: true,
      }
    },
    {
      detail: {
        description:
          'Importa estágios a partir de um relatório XLSX. A tabela de estágios é autônoma ' +
          '(snapshot do relatório, sem vínculo com estudantes/cursos/matrículas) e a escrita é ' +
          'feita por upsert no ID externo do relatório — reimportar atualiza, não duplica. ' +
          'Durante a importação, todas as outras rotas ficam indisponíveis.',
        summary: 'Importar estágios via XLSX',
      },
      response: {
        201: 'successImportEstagio',
        400: 'validationErrorImportacaoEstagio',
        413: 'fileTooLargeErrorEstagio',
        503: 'concurrentErrorEstagio',
      },
    },
  )
