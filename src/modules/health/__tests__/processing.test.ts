import { afterEach, describe, expect, it } from 'bun:test'

import { clearProcessing, getProcessingInfo, isProcessing, setProcessing } from '../processing'

// Limpa o estado após cada teste para que a ordem de execução não importe
afterEach(() => {
  clearProcessing()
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

describe('processing - setProcessing', () => {
  it('deve marcar o servidor como em processamento', () => {
    setProcessing('seed de dados')

    expect(isProcessing()).toBe(true)

    const info = getProcessingInfo()
    expect(info).toMatchObject({
      description: 'seed de dados',
      isProcessing: true,
    })
    expect(info.startedAt).toBeInstanceOf(Date)
  })
})

describe('processing - clearProcessing', () => {
  it('deve limpar o estado de processamento', () => {
    setProcessing('importação de matrículas')
    expect(isProcessing()).toBe(true)

    clearProcessing()

    expect(isProcessing()).toBe(false)
    expect(getProcessingInfo()).toEqual({
      description: null,
      isProcessing: false,
      startedAt: null,
    })
  })

  it('deve alternar entre estados sequencialmente', () => {
    setProcessing('primeira operação')
    const primeiro = getProcessingInfo()

    clearProcessing()
    setProcessing('segunda operação')
    const segundo = getProcessingInfo()

    expect(primeiro).toMatchObject({ description: 'primeira operação', isProcessing: true })
    expect(segundo).toMatchObject({ description: 'segunda operação', isProcessing: true })
    expect(primeiro.startedAt).toBeInstanceOf(Date)
    expect(segundo.startedAt).toBeInstanceOf(Date)
  })
})
