import { afterAll, beforeAll, describe, expect, it, mock } from 'bun:test'

const originalConsoleError = console.error

beforeAll(() => {
  console.error = () => {}
})

afterAll(() => {
  console.error = originalConsoleError
})

import type { ImportReportErrorResponseDTO, ImportReportResponseDTO } from '../mappers'
import type { ImportReportWithErrorsResult } from '../repository'

import { ImportacaoReportNotFoundError } from '../errors'

// Mock repository
const mockFindReportById = mock<(id: string) => Promise<ImportReportResponseDTO | null>>()
const mockFindErrorsByReportId =
  mock<(reportId: string) => Promise<ImportReportErrorResponseDTO[]>>()
const mockFindReportWithErrors =
  mock<(id: string) => Promise<ImportReportWithErrorsResult | null>>()
const mockFindReports = mock<() => Promise<ImportReportResponseDTO[]>>()

mock.module('@/modules/importacao-frequencia/repository', () => ({
  ImportacaoFrequenciaRepository: {
    findErrorsByReportId: mockFindErrorsByReportId,
    findReportById: mockFindReportById,
    findReports: mockFindReports,
    findReportWithErrors: mockFindReportWithErrors,
  },
}))

const { ImportacaoFrequenciaService } = await import('../service')

const MOCK_REPORT: ImportReportResponseDTO = {
  createdAt: '2026-01-01T00:00:00.000Z',
  durationMs: 1234,
  errorMessage: null,
  failedRows: 2,
  filename: 'teste.xlsx',
  finishedAt: '2026-01-01T00:00:01.000Z',
  id: '11111111-1111-4111-a111-111111111111',
  processedRows: 100,
  startedAt: '2026-01-01T00:00:00.000Z',
  status: 'success',
  successRows: 98,
  totalRows: 100,
  updatedAt: '2026-01-01T00:00:01.000Z',
}

const MOCK_ERRORS: ImportReportErrorResponseDTO[] = [
  {
    column: null,
    createdAt: '2026-01-01T00:00:01.000Z',
    error: 'Faltas negativas',
    id: '22222222-2222-4222-a222-222222222222',
    registration: '2025.1.0001',
    reportId: '11111111-1111-4111-a111-111111111111',
    rowNumber: 3,
    studentName: 'João Silva',
    value: null,
  },
]

const MOCK_REPORT_WITH_ERRORS: ImportReportWithErrorsResult = {
  errors: MOCK_ERRORS,
  report: MOCK_REPORT,
}

describe('ImportacaoFrequenciaService.buscarErrosPorRelatorioId', () => {
  it('deve lançar ImportacaoReportNotFoundError quando relatório não existe', async () => {
    mockFindReportById.mockImplementation(() => Promise.resolve(null))

    await expect(
      ImportacaoFrequenciaService.buscarErrosPorRelatorioId('00000000-0000-4000-a000-000000000000'),
    ).rejects.toThrow(ImportacaoReportNotFoundError)
  })

  it('deve retornar erros quando relatório existe', async () => {
    mockFindReportById.mockImplementation(() => Promise.resolve(MOCK_REPORT))
    mockFindErrorsByReportId.mockImplementation(() => Promise.resolve(MOCK_ERRORS))

    const result = await ImportacaoFrequenciaService.buscarErrosPorRelatorioId(
      '11111111-1111-4111-a111-111111111111',
    )

    expect(result).toEqual(MOCK_ERRORS)
    expect(result.length).toBe(1)
  })
})

describe('ImportacaoFrequenciaService.buscarRelatorioPorId', () => {
  it('deve lançar ImportacaoReportNotFoundError quando relatório não existe', async () => {
    mockFindReportWithErrors.mockImplementation(() => Promise.resolve(null))

    await expect(
      ImportacaoFrequenciaService.buscarRelatorioPorId('00000000-0000-4000-a000-000000000000'),
    ).rejects.toThrow(ImportacaoReportNotFoundError)
  })

  it('deve retornar relatório com erros quando existe', async () => {
    mockFindReportWithErrors.mockImplementation(() => Promise.resolve(MOCK_REPORT_WITH_ERRORS))

    const result = await ImportacaoFrequenciaService.buscarRelatorioPorId(
      '11111111-1111-4111-a111-111111111111',
    )

    expect(result).toEqual(MOCK_REPORT_WITH_ERRORS)
    expect(result.report.id).toBe('11111111-1111-4111-a111-111111111111')
    expect(result.errors.length).toBe(1)
  })
})

describe('ImportacaoFrequenciaService.listarRelatorios', () => {
  it('deve retornar lista de relatórios', async () => {
    mockFindReports.mockImplementation(() => Promise.resolve([MOCK_REPORT]))

    const result = await ImportacaoFrequenciaService.listarRelatorios()

    expect(result).toEqual([MOCK_REPORT])
    expect(result.length).toBe(1)
  })

  it('deve retornar array vazio quando não há relatórios', async () => {
    mockFindReports.mockImplementation(() => Promise.resolve([]))

    const result = await ImportacaoFrequenciaService.listarRelatorios()

    expect(result).toEqual([])
    expect(result.length).toBe(0)
  })
})
