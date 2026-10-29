import type { NetworkInterfaceInfo } from 'node:os'

import { describe, expect, it } from 'bun:test'

import { descreverModoEscuta, listarEnderecosLocais, montarUrlsStartup } from '../network'

type Interfaces = Record<string, NetworkInterfaceInfo[] | undefined>

function criarInterfaces(
  entradas: Record<string, Array<{ address: string; family?: string; internal?: boolean }>>,
): Interfaces {
  return Object.fromEntries(
    Object.entries(entradas).map(([nome, itens]) => [
      nome,
      itens.map((item) => interfaceDe(item.address, item.internal ?? false, item.family ?? 'IPv4')),
    ]),
  )
}

function interfaceDe(address: string, internal = false, family = 'IPv4'): NetworkInterfaceInfo {
  return {
    address,
    cidr: null,
    family: family as NetworkInterfaceInfo['family'],
    internal,
    mac: '00:00:00:00:00:00',
    netmask: '255.255.255.0',
  } as NetworkInterfaceInfo
}

describe('listarEnderecosLocais', () => {
  it('deve ignorar loopback e priorizar redes privadas', () => {
    const interfaces = criarInterfaces({
      eth0: [{ address: '8.8.8.8' }],
      lo: [{ address: '127.0.0.1', internal: true }],
      wlan0: [{ address: '10.0.0.15' }],
      wlan1: [{ address: '192.168.0.42' }],
      wsl: [{ address: '172.20.0.1' }],
    })

    expect(listarEnderecosLocais(interfaces)).toEqual([
      '192.168.0.42',
      '10.0.0.15',
      '172.20.0.1',
      '8.8.8.8',
    ])
  })

  it('deve ignorar IPv6, adaptadores sem endereço e duplicados', () => {
    const interfaces = criarInterfaces({
      eth0: [{ address: '192.168.1.10' }],
      eth1: [{ address: '192.168.1.10' }],
      ipv6: [{ address: 'fe80::1', family: 'IPv6' }],
      semIp: [],
    })

    expect(listarEnderecosLocais(interfaces)).toEqual(['192.168.1.10'])
  })
})

describe('montarUrlsStartup', () => {
  const interfaces = criarInterfaces({
    lo: [{ address: '127.0.0.1', internal: true }],
    wlan0: [{ address: '192.168.0.42' }],
  })

  it('deve mostrar rede e local quando a API está exposta', () => {
    expect(montarUrlsStartup(true, 3001, interfaces)).toEqual({
      local: 'http://localhost:3001',
      principal: 'http://192.168.0.42:3001',
    })
  })

  it('deve mostrar só localhost quando restrita a esta máquina', () => {
    expect(montarUrlsStartup(false, 3001, interfaces)).toEqual({
      principal: 'http://localhost:3001',
    })
  })

  it('não deve repetir localhost quando não há rede disponível', () => {
    const soLoopback = criarInterfaces({
      lo: [{ address: '127.0.0.1', internal: true }],
    })

    expect(montarUrlsStartup(true, 3001, soLoopback)).toEqual({
      principal: 'http://localhost:3001',
    })
  })
})

describe('descreverModoEscuta', () => {
  it('deve indicar acesso pela rede quando exposta', () => {
    expect(descreverModoEscuta(true)).toBe('rede local (0.0.0.0)')
  })

  it('deve indicar acesso só local quando restrita', () => {
    expect(descreverModoEscuta(false)).toBe('apenas esta máquina (127.0.0.1)')
  })
})
