import { afterEach, describe, expect, it } from 'bun:test'

import {
  finishProcessing,
  getProcessingInfo,
  isProcessing,
  tryStartProcessing,
} from '../processing'

// Limpa o estado após cada teste para que a ordem de execução não importe
afterEach(() => {
  finishProcessing()
})

describe('processing - estado inicial', () => {
  it('deve começar sem processamento ativo', () => {
    expect(isProcessing()).toBe(false)
    expect(getProcessingInfo()).toEqual({
      description: null,
      isProcessing: false,
      startedAt: null,
    })
  })
})

describe('processing - tryStartProcessing', () => {
  it('deve adquirir o lock e marcar o servidor como em processamento', () => {
    const acquired = tryStartProcessing('importação de matrículas')

    expect(acquired).toBe(true)
    expect(isProcessing()).toBe(true)

    const info = getProcessingInfo()
    expect(info).toMatchObject({
      description: 'importação de matrículas',
      isProcessing: true,
    })
    expect(info.startedAt).toBeInstanceOf(Date)
  })

  it('deve retornar false quando o lock já está adquirido (mesmo módulo)', () => {
    expect(tryStartProcessing('primeira operação')).toBe(true)

    const secondAcquisition = tryStartProcessing('segunda operação')

    expect(secondAcquisition).toBe(false)
    // Estado original preservado
    expect(getProcessingInfo()).toMatchObject({
      description: 'primeira operação',
      isProcessing: true,
    })
  })

  it('deve retornar false quando o lock já está adquirido (módulo diferente)', () => {
    // Simula uma importação de matrículas em andamento seguida de uma de frequências
    expect(tryStartProcessing('Importação de matrículas: matriculas.xlsx')).toBe(true)

    const frequenciaAcquisition = tryStartProcessing('Importação de frequências: frequencias.xlsx')

    expect(frequenciaAcquisition).toBe(false)
    expect(isProcessing()).toBe(true)
  })
})

describe('processing - finishProcessing', () => {
  it('deve liberar o lock e limpar o estado de processamento', () => {
    tryStartProcessing('importação de matrículas')
    expect(isProcessing()).toBe(true)

    finishProcessing()

    expect(isProcessing()).toBe(false)
    expect(getProcessingInfo()).toEqual({
      description: null,
      isProcessing: false,
      startedAt: null,
    })
  })

  it('deve permitir uma nova aquisição após liberar o lock', () => {
    tryStartProcessing('primeira operação')
    finishProcessing()

    const acquiredAgain = tryStartProcessing('segunda operação')

    expect(acquiredAgain).toBe(true)
    expect(getProcessingInfo()).toMatchObject({
      description: 'segunda operação',
      isProcessing: true,
    })
  })
})
