import { describe, expect, it } from 'bun:test'

import { formatDateISO, parseDateFlexivel } from '../parse-date'

// ---------------------------------------------------------------------------
// parseDateFlexivel
// ---------------------------------------------------------------------------

describe('parseDateFlexivel', () => {
  // -----------------------------------------------------------------------
  // Formato brasileiro (DD/MM/YYYY)
  // -----------------------------------------------------------------------

  it('deve interpretar DD/MM/YYYY como formato brasileiro', () => {
    const result = parseDateFlexivel('11/02/2027')
    expect(result?.getFullYear()).toBe(2027)
    expect(result?.getMonth()).toBe(1) // 0-indexed → Fevereiro
    expect(result?.getDate()).toBe(11)
  })

  it('deve interpretar DD/MM/YYYY com dia e mês de um dígito', () => {
    const result = parseDateFlexivel('1/2/2027')
    expect(result?.getFullYear()).toBe(2027)
    expect(result?.getMonth()).toBe(1) // Fevereiro
    expect(result?.getDate()).toBe(1)
  })

  it('deve interpretar 31/12/2027 como 31 de Dezembro', () => {
    const result = parseDateFlexivel('31/12/2027')
    expect(result?.getFullYear()).toBe(2027)
    expect(result?.getMonth()).toBe(11) // Dezembro
    expect(result?.getDate()).toBe(31)
  })

  it('deve priorizar DD/MM quando ambíguo (02/03/2026 → 2 de Março)', () => {
    const result = parseDateFlexivel('02/03/2026')
    expect(result?.getFullYear()).toBe(2026)
    expect(result?.getMonth()).toBe(2) // Março (0-indexed)
    expect(result?.getDate()).toBe(2)
  })

  // -----------------------------------------------------------------------
  // Formato brasileiro com hífen (DD-MM-YYYY)
  // -----------------------------------------------------------------------

  it('deve interpretar DD-MM-YYYY', () => {
    const result = parseDateFlexivel('11-02-2027')
    expect(result?.getFullYear()).toBe(2027)
    expect(result?.getMonth()).toBe(1)
    expect(result?.getDate()).toBe(11)
  })

  // -----------------------------------------------------------------------
  // Ano com 2 dígitos (DD/MM/YY)
  // -----------------------------------------------------------------------

  it('deve interpretar DD/MM/YY adicionando 2000', () => {
    const result = parseDateFlexivel('11/02/27')
    expect(result?.getFullYear()).toBe(2027)
    expect(result?.getMonth()).toBe(1)
    expect(result?.getDate()).toBe(11)
  })

  // -----------------------------------------------------------------------
  // Com horário (DD/MM/YYYY HH:mm ou DD/MM/YYYY HH:mm:ss)
  // -----------------------------------------------------------------------

  it('deve interpretar DD/MM/YYYY HH:mm', () => {
    const result = parseDateFlexivel('11/02/2027 14:30')
    expect(result?.getFullYear()).toBe(2027)
    expect(result?.getMonth()).toBe(1)
    expect(result?.getDate()).toBe(11)
    expect(result?.getHours()).toBe(14)
    expect(result?.getMinutes()).toBe(30)
  })

  it('deve interpretar DD/MM/YYYY HH:mm:ss', () => {
    const result = parseDateFlexivel('11/02/2027 14:30:45')
    expect(result?.getHours()).toBe(14)
    expect(result?.getMinutes()).toBe(30)
    expect(result?.getSeconds()).toBe(45)
  })

  // -----------------------------------------------------------------------
  // Formato ISO (YYYY-MM-DD)
  // -----------------------------------------------------------------------

  it('deve interpretar YYYY-MM-DD (ISO)', () => {
    const result = parseDateFlexivel('2027-02-11')
    expect(result?.getFullYear()).toBe(2027)
    expect(result?.getMonth()).toBe(1) // Fevereiro
    expect(result?.getDate()).toBe(11)
  })

  it('deve interpretar YYYY/MM/DD', () => {
    const result = parseDateFlexivel('2027/02/11')
    expect(result?.getFullYear()).toBe(2027)
    expect(result?.getMonth()).toBe(1)
    expect(result?.getDate()).toBe(11)
  })

  // -----------------------------------------------------------------------
  // Detecção automática: primeiro número > 31 → YYYY-MM-DD
  // -----------------------------------------------------------------------

  it('deve detectar automaticamente YYYY-MM-DD quando primeiro número > 31', () => {
    const result = parseDateFlexivel('2026/06/15')
    expect(result?.getFullYear()).toBe(2026)
    expect(result?.getMonth()).toBe(5) // Junho
    expect(result?.getDate()).toBe(15)
  })

  // -----------------------------------------------------------------------
  // Detecção automática: dia > 12 no formato DD/MM/YYYY
  // -----------------------------------------------------------------------

  it('deve reconhecer dia > 12 como DD/MM/YYYY', () => {
    // 13 não pode ser mês, então é dia
    const result = parseDateFlexivel('13/02/2027')
    expect(result?.getFullYear()).toBe(2027)
    expect(result?.getMonth()).toBe(1) // Fevereiro
    expect(result?.getDate()).toBe(13)
  })

  it('deve reconhecer MM/DD/YYYY quando segundo número > 12', () => {
    // 13 não pode ser mês, então 02 é mês e 13 é dia (formato US)
    const result = parseDateFlexivel('02/13/2027')
    expect(result?.getFullYear()).toBe(2027)
    expect(result?.getMonth()).toBe(1) // Fevereiro
    expect(result?.getDate()).toBe(13)
  })

  // -----------------------------------------------------------------------
  // Fallback para Date nativo (ISO com T, etc.)
  // -----------------------------------------------------------------------

  it('deve usar fallback para ISO com T (formato nativo)', () => {
    const result = parseDateFlexivel('2026-06-20T14:00:00.000Z')
    expect(result?.getUTCFullYear()).toBe(2026)
    expect(result?.getUTCMonth()).toBe(5) // Junho
    expect(result?.getUTCDate()).toBe(20)
  })

  // -----------------------------------------------------------------------
  // Datas inválidas
  // -----------------------------------------------------------------------

  it('deve retornar null para 31/02/2027 (fevereiro não tem 31 dias)', () => {
    expect(parseDateFlexivel('31/02/2027')).toBeNull()
  })

  it('deve retornar null para 29/02/2023 (2023 não é bissexto)', () => {
    expect(parseDateFlexivel('29/02/2023')).toBeNull()
  })

  it('deve aceitar 29/02/2024 (ano bissexto)', () => {
    const result = parseDateFlexivel('29/02/2024')
    expect(result?.getFullYear()).toBe(2024)
    expect(result?.getMonth()).toBe(1) // Fevereiro
    expect(result?.getDate()).toBe(29)
  })

  it('deve retornar null para string nonsense', () => {
    expect(parseDateFlexivel('não é uma data')).toBeNull()
  })

  it('deve retornar null para string vazia', () => {
    expect(parseDateFlexivel('')).toBeNull()
  })

  it('deve ignorar espaços ao redor da data', () => {
    const result = parseDateFlexivel('  11/02/2027  ')
    expect(result?.getFullYear()).toBe(2027)
    expect(result?.getMonth()).toBe(1)
    expect(result?.getDate()).toBe(11)
  })

  it('deve retornar null para string só com espaços', () => {
    expect(parseDateFlexivel('   ')).toBeNull()
  })
})

// ---------------------------------------------------------------------------
// formatDateISO
// ---------------------------------------------------------------------------

describe('formatDateISO', () => {
  it('deve converter DD/MM/YYYY para YYYY-MM-DD', () => {
    expect(formatDateISO('11/02/2027')).toBe('2027-02-11')
  })

  it('deve converter DD-MM-YYYY para YYYY-MM-DD', () => {
    expect(formatDateISO('11-02-2027')).toBe('2027-02-11')
  })

  it('deve manter YYYY-MM-DD inalterado', () => {
    expect(formatDateISO('2027-02-11')).toBe('2027-02-11')
  })

  it('deve converter DD/MM/YY para YYYY-MM-DD', () => {
    expect(formatDateISO('11/02/27')).toBe('2027-02-11')
  })

  it('deve retornar null para data inválida', () => {
    expect(formatDateISO('31/02/2027')).toBeNull()
  })

  it('deve retornar null para string vazia', () => {
    expect(formatDateISO('')).toBeNull()
  })

  it('deve retornar null para string nonsense', () => {
    expect(formatDateISO('não é uma data')).toBeNull()
  })
})
