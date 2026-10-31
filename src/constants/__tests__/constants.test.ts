import { describe, expect, it } from 'bun:test'

import { ROUTES } from '@/constants/routes'
import { TAGS } from '@/constants/tags'

describe('ROUTES', () => {
  it('deve conter todas as rotas esperadas', () => {
    expect(ROUTES).toEqual({
      calendario: '/calendarios',
      convite: '/convites',
      curso: '/cursos',
      docs: '/docs',
      estagio: '/estagios',
      estudante: '/estudantes',
      frequencia: '/frequencias',
      health: '/health',
      importacaoEstagio: '/importacoes/estagios',
      importacaoFrequencia: '/importacoes/frequencias',
      importacaoMatricula: '/importacoes/matriculas',
      manutencao: '/manutencao',
      matricula: '/matriculas',
      perfil: '/perfil',
      usuario: '/usuarios',
    })
  })

  it('todas as rotas devem começar com /', () => {
    for (const rota of Object.values(ROUTES)) {
      expect(rota.startsWith('/')).toBe(true)
    }
  })

  it('não deve haver rotas duplicadas', () => {
    const valores = Object.values(ROUTES)
    expect(new Set(valores).size).toBe(valores.length)
  })

  it('as rotas de importação compartilham o mesmo prefixo (agrupadas)', () => {
    expect(ROUTES.importacaoFrequencia.startsWith(ROUTES.importacaoMatricula)).toBe(false)
    expect(ROUTES.importacaoEstagio.startsWith('/importacoes/')).toBe(true)
    expect(ROUTES.importacaoMatricula.startsWith('/importacoes/')).toBe(true)
    expect(ROUTES.importacaoFrequencia.startsWith('/importacoes/')).toBe(true)
  })
})

describe('TAGS', () => {
  it('deve conter tags para todos os módulos', () => {
    expect(Object.keys(TAGS)).toEqual([
      'calendario',
      'convite',
      'curso',
      'estagio',
      'estudante',
      'frequencia',
      'importacaoEstagio',
      'importacaoFrequencia',
      'importacaoMatricula',
      'manutencao',
      'matricula',
      'perfil',
      'usuario',
    ])
  })

  it('cada módulo deve ter pelo menos uma tag não vazia', () => {
    for (const [modulo, tags] of Object.entries(TAGS)) {
      expect(tags.length, `módulo ${modulo}`).toBeGreaterThan(0)
      for (const tag of tags) {
        expect(tag.trim().length, `tag de ${modulo}`).toBeGreaterThan(0)
      }
    }
  })
})

describe('ROUTES + TAGS - consistência', () => {
  it('todo módulo com rotas deve ter tags (exceto docs/health)', () => {
    const modulosComRotas = Object.keys(ROUTES).filter((k) => k !== 'docs' && k !== 'health')
    for (const modulo of modulosComRotas) {
      expect(TAGS, `módulo ${modulo}`).toHaveProperty(modulo)
    }
  })
})
