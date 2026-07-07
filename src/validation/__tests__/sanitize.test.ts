import { describe, expect, it } from 'bun:test'

import { sanitizeString } from '../sanitize'

describe('sanitizeString', () => {
  it('deve trimar espaços nas bordas', () => {
    expect(sanitizeString('  João Silva  ')).toBe('João Silva')
  })

  it('deve colapsar múltiplos espaços internos', () => {
    expect(sanitizeString('João   Silva')).toBe('João Silva')
  })

  it('deve colapsar tabs internos', () => {
    expect(sanitizeString('João\t\tSilva')).toBe('João Silva')
  })

  it('deve normalizar \\r\\n para \\n', () => {
    expect(sanitizeString('linha1\r\nlinha2')).toBe('linha1\nlinha2')
  })

  it('deve colapsar múltiplas quebras de linha em duas', () => {
    expect(sanitizeString('a\n\n\n\nb')).toBe('a\n\nb')
  })

  it('deve preservar \\n simples', () => {
    expect(sanitizeString('a\nb')).toBe('a\nb')
  })

  it('deve preservar \\n\\n', () => {
    expect(sanitizeString('a\n\nb')).toBe('a\n\nb')
  })

  it('deve trimar espaços no início/fim de cada linha', () => {
    expect(sanitizeString('  linha1  \n  linha2  ')).toBe('linha1\nlinha2')
  })

  it('deve remover caracteres de controle (exceto \\n e \\t)', () => {
    const result = sanitizeString('a\x00b\x07c\x1Bd')
    expect(result).toBe('abcd')
  })

  it('deve preservar caracteres especiais como & > <', () => {
    expect(sanitizeString('João & Maria > Filhos')).toBe('João & Maria > Filhos')
    expect(sanitizeString("O'Brien")).toBe("O'Brien")
    expect(sanitizeString('João "Filho"')).toBe('João "Filho"')
  })

  it('deve retornar string vazia para string só com espaços', () => {
    expect(sanitizeString('   ')).toBe('')
  })

  it('deve retornar string vazia para string vazia', () => {
    expect(sanitizeString('')).toBe('')
  })

  it('deve preservar texto sem alterações', () => {
    expect(sanitizeString('Calendário Acadêmico 2026')).toBe('Calendário Acadêmico 2026')
  })

  it('deve normalizar número de celular', () => {
    expect(sanitizeString('  (11) 99999-8888  ')).toBe('(11) 99999-8888')
  })

  it('deve lidar com nome social', () => {
    expect(sanitizeString('  Joana  ')).toBe('Joana')
  })
})
