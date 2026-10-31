/* eslint-disable require-await -- mocks precisam ser async para compatibilidade com interfaces Promise */

import { describe, expect, it } from 'bun:test'

import type { CreateEstagioDTO, EstagioResponseDTO } from '../dtos'

import { EstagioService } from '../service'

const R: EstagioResponseDTO = {
  cargaHoraria: 180,
  codigoExterno: 8112,
  convenio: 'Estágio Interno - Edital nº 010/2023',
  createdAt: '2026-01-01T00:00:00.000Z',
  cursoCodigo: '098',
  cursoNome: 'Técnico em Informática para Internet',
  dataFechamento: '2023-11-27',
  dataInicio: '2023-03-20',
  dataPrevisaoEncerramento: '2023-06-09',
  estudanteNome: 'JOE DOE',
  id: '44444444-4444-4444-a444-444444444444',
  orientador: 'PAULO',
  planoAtividades: true,
  situacao: 'Finalizado',
  tipo: 'Obrigatório',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

const CREATE_DATA: CreateEstagioDTO = {
  cargaHoraria: 180,
  codigoExterno: 8112,
  convenio: 'Estágio Interno - Edital nº 010/2023',
  cursoCodigo: '098',
  cursoNome: 'Técnico em Informática para Internet',
  dataFechamento: '2023-11-27',
  dataInicio: '2023-03-20',
  dataPrevisaoEncerramento: '2023-06-09',
  estudanteNome: 'JOE DOE',
  orientador: 'PAULO',
  planoAtividades: true,
  situacao: 'Finalizado',
  tipo: 'Obrigatório',
}

function mockEstagioRepo(overrides: Record<string, unknown> = {}) {
  return {
    create: async () => R,
    delete: async () => true,
    findAll: async () => [R],
    findByCodigoExterno: async () => null,
    findById: async () => R,
    update: async () => R,
    ...overrides,
  }
}

const REPOS = {
  estagioRepo: mockEstagioRepo(),
}

describe('EstagioService - DI com mock', () => {
  describe('createEstagio', () => {
    it('deve criar', async () => {
      const result = await EstagioService.createEstagio(CREATE_DATA, REPOS)
      expect(result).toEqual(R)
    })

    it('deve aplicar padrão "Iniciado" na situação vazia', async () => {
      const captura: { data: CreateEstagioDTO | null } = { data: null }

      await EstagioService.createEstagio(
        { ...CREATE_DATA, situacao: '' },
        {
          estagioRepo: mockEstagioRepo({
            create: async (data: CreateEstagioDTO) => {
              captura.data = data
              return R
            },
          }),
        },
      )

      expect(captura.data?.situacao).toBe('Iniciado')
    })

    it('deve normalizar datas brasileiras', async () => {
      const captura: { data: CreateEstagioDTO | null } = { data: null }

      await EstagioService.createEstagio(
        { ...CREATE_DATA, dataFechamento: '27/11/2023' },
        {
          estagioRepo: mockEstagioRepo({
            create: async (data: CreateEstagioDTO) => {
              captura.data = data
              return R
            },
          }),
        },
      )

      expect(captura.data?.dataFechamento).toBe('2023-11-27')
    })

    it('deve rejeitar codigoExterno inválido (zero)', async () => {
      await expect(
        EstagioService.createEstagio({ ...CREATE_DATA, codigoExterno: 0 }, REPOS),
      ).rejects.toThrow('Dados inválidos')
    })

    it('deve rejeitar codigoExterno decimal', async () => {
      await expect(
        EstagioService.createEstagio({ ...CREATE_DATA, codigoExterno: 8.5 }, REPOS),
      ).rejects.toThrow('Dados inválidos')
    })

    it('deve rejeitar cargaHoraria negativa', async () => {
      await expect(
        EstagioService.createEstagio({ ...CREATE_DATA, cargaHoraria: -1 }, REPOS),
      ).rejects.toThrow('Dados inválidos')
    })

    it('deve rejeitar estudante vazio', async () => {
      await expect(
        EstagioService.createEstagio({ ...CREATE_DATA, estudanteNome: '' }, REPOS),
      ).rejects.toThrow('Dados inválidos')
    })

    it('deve rejeitar tipo vazio', async () => {
      await expect(
        EstagioService.createEstagio({ ...CREATE_DATA, tipo: '' }, REPOS),
      ).rejects.toThrow('Dados inválidos')
    })

    it('deve rejeitar data de início inválida', async () => {
      await expect(
        EstagioService.createEstagio({ ...CREATE_DATA, dataInicio: '31/99/2026' }, REPOS),
      ).rejects.toThrow('Dados inválidos')
    })

    it('deve rejeitar data de fechamento inválida', async () => {
      await expect(
        EstagioService.createEstagio({ ...CREATE_DATA, dataFechamento: 'invalida' }, REPOS),
      ).rejects.toThrow('Dados inválidos')
    })

    it('deve rejeitar código do curso acima de 10 caracteres', async () => {
      await expect(
        EstagioService.createEstagio({ ...CREATE_DATA, cursoCodigo: '12345678901' }, REPOS),
      ).rejects.toThrow('Dados inválidos')
    })

    it('deve rejeitar ID externo duplicado', async () => {
      await expect(
        EstagioService.createEstagio(CREATE_DATA, {
          estagioRepo: mockEstagioRepo({ findByCodigoExterno: async () => R }),
        }),
      ).rejects.toThrow('Já existe um estágio registrado com este ID externo do relatório')
    })

    it('deve lançar erro se create retorna null', async () => {
      await expect(
        EstagioService.createEstagio(CREATE_DATA, {
          estagioRepo: mockEstagioRepo({ create: async () => null }),
        }),
      ).rejects.toThrow('Falha ao criar estágio')
    })
  })

  describe('getEstagioById', () => {
    it('deve retornar estágio', async () => {
      const result = await EstagioService.getEstagioById(R.id, mockEstagioRepo())
      expect(result).toEqual(R)
    })

    it('deve lançar não encontrado', async () => {
      await expect(
        EstagioService.getEstagioById('x', mockEstagioRepo({ findById: async () => null })),
      ).rejects.toThrow('Estágio não encontrado')
    })
  })

  describe('getAllEstagios', () => {
    it('deve retornar lista', async () => {
      expect(await EstagioService.getAllEstagios(mockEstagioRepo())).toHaveLength(1)
    })
  })

  describe('updateEstagio', () => {
    it('deve atualizar', async () => {
      const result = await EstagioService.updateEstagio(R.id, { cargaHoraria: 240 }, REPOS)
      expect(result).toEqual(R)
    })

    it('deve lançar não encontrado', async () => {
      await expect(
        EstagioService.updateEstagio(
          'x',
          { cargaHoraria: 240 },
          {
            ...REPOS,
            estagioRepo: mockEstagioRepo({ findById: async () => null }),
          },
        ),
      ).rejects.toThrow('Estágio não encontrado')
    })

    it('deve retornar atual se nenhum campo updatable', async () => {
      const result = await EstagioService.updateEstagio(R.id, {}, REPOS)
      expect(result.codigoExterno).toBe(8112)
    })

    it('deve rejeitar ID externo duplicado de outro registro no update', async () => {
      const outroEstagio = { ...R, id: '99999999-9999-4999-a999-999999999999' }

      await expect(
        EstagioService.updateEstagio(
          R.id,
          { codigoExterno: 14276 },
          {
            ...REPOS,
            estagioRepo: mockEstagioRepo({
              findByCodigoExterno: async () => outroEstagio,
            }),
          },
        ),
      ).rejects.toThrow('Já existe um estágio registrado com este ID externo do relatório')
    })

    it('deve aceitar ID externo pertencente ao próprio registro no update', async () => {
      await expect(
        EstagioService.updateEstagio(
          R.id,
          { codigoExterno: 8112 },
          {
            ...REPOS,
            estagioRepo: { ...mockEstagioRepo(), findByCodigoExterno: async () => R },
          },
        ),
      ).resolves.toEqual(R)
    })

    it('deve rejeitar cargaHoraria negativa no update', async () => {
      await expect(EstagioService.updateEstagio(R.id, { cargaHoraria: -5 }, REPOS)).rejects.toThrow(
        'Dados inválidos',
      )
    })

    it('deve rejeitar estudante vazio no update', async () => {
      await expect(
        EstagioService.updateEstagio(R.id, { estudanteNome: '' }, REPOS),
      ).rejects.toThrow('Dados inválidos')
    })

    it('deve rejeitar data de início inválida no update', async () => {
      await expect(
        EstagioService.updateEstagio(R.id, { dataInicio: 'invalida' }, REPOS),
      ).rejects.toThrow('Dados inválidos')
    })

    it('deve aceitar campos opcionais nulos no update', async () => {
      await expect(
        EstagioService.updateEstagio(
          R.id,
          { convenio: null, dataFechamento: null, planoAtividades: null },
          REPOS,
        ),
      ).resolves.toEqual(R)
    })
  })

  describe('deleteEstagio', () => {
    it('deve deletar', async () => {
      await EstagioService.deleteEstagio(R.id, mockEstagioRepo())
    })

    it('deve lançar não encontrado', async () => {
      await expect(
        EstagioService.deleteEstagio('x', mockEstagioRepo({ findById: async () => null })),
      ).rejects.toThrow('Estágio não encontrado')
    })

    it('deve lançar erro se delete retorna false', async () => {
      await expect(
        EstagioService.deleteEstagio(R.id, mockEstagioRepo({ delete: async () => false })),
      ).rejects.toThrow('Falha ao deletar estágio')
    })
  })
})
