import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'

export class ImportacaoArquivoCorrompidoError extends AppError {
  constructor(detalhes = '') {
    const message = detalhes
      ? `Arquivo XLSX corrompido ou com formato inválido: ${detalhes}`
      : 'Arquivo XLSX corrompido ou com formato inválido'

    super(ErrorCode.IMPORTACAO_ARQUIVO_CORROMPIDO, message, HttpStatusCode.UNPROCESSABLE_ENTITY, {
      rollback: false,
    })
    Object.setPrototypeOf(this, ImportacaoArquivoCorrompidoError.prototype)
  }
}

export class ImportacaoArquivoInvalidoError extends AppError {
  constructor(message = 'Arquivo inválido ou vazio') {
    super(ErrorCode.IMPORTACAO_ARQUIVO_INVALIDO, message, HttpStatusCode.BAD_REQUEST, {
      rollback: false,
    })
    Object.setPrototypeOf(this, ImportacaoArquivoInvalidoError.prototype)
  }
}

export class ImportacaoArquivoMuitoGrandeError extends AppError {
  constructor(maxMB: number, tamanhoMB: string) {
    super(
      ErrorCode.IMPORTACAO_ARQUIVO_MUITO_GRANDE,
      `Arquivo excede o tamanho máximo de ${maxMB}MB (tamanho: ${tamanhoMB}MB)`,
      HttpStatusCode.PAYLOAD_TOO_LARGE,
      { rollback: false },
    )
    Object.setPrototypeOf(this, ImportacaoArquivoMuitoGrandeError.prototype)
  }
}

export class ImportacaoColunasInvalidasError extends AppError {
  constructor(colunasFaltantes: string[], colunasExtras: string[]) {
    const details: string[] = []
    if (colunasFaltantes.length > 0) {
      details.push(`Colunas obrigatórias ausentes: ${colunasFaltantes.join(', ')}`)
    }
    if (colunasExtras.length > 0) {
      details.push(`Colunas não reconhecidas: ${colunasExtras.join(', ')}`)
    }

    super(
      ErrorCode.IMPORTACAO_COLUNAS_INVALIDAS,
      'Estrutura do arquivo XLSX inválida',
      HttpStatusCode.BAD_REQUEST,
      { columns: details, rollback: false },
    )
    Object.setPrototypeOf(this, ImportacaoColunasInvalidasError.prototype)
  }
}

export class ImportacaoConcorrenteError extends AppError {
  constructor() {
    super(
      ErrorCode.IMPORTACAO_CONCORRENTE,
      'Já existe uma importação em andamento. Aguarde a conclusão.',
      HttpStatusCode.SERVICE_UNAVAILABLE,
      { rollback: false },
    )
    Object.setPrototypeOf(this, ImportacaoConcorrenteError.prototype)
  }
}

export class ImportacaoReportError extends AppError {
  constructor(message = 'Erro ao criar relatório de importação') {
    super(ErrorCode.INTERNAL_ERROR, message, HttpStatusCode.INTERNAL_SERVER_ERROR, {
      rollback: false,
    })
    Object.setPrototypeOf(this, ImportacaoReportError.prototype)
  }
}

export class ImportacaoReportNotFoundError extends AppError {
  constructor(message = 'Relatório de importação não encontrado') {
    super(ErrorCode.IMPORTACAO_REPORT_NOT_FOUND, message, HttpStatusCode.NOT_FOUND, {
      rollback: false,
    })
    Object.setPrototypeOf(this, ImportacaoReportNotFoundError.prototype)
  }
}
