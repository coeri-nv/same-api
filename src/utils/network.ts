import { networkInterfaces } from 'node:os'

type Interfaces = ReturnType<typeof networkInterfaces>

/** Interface de escuta derivada do modo: rede inteira ou só loopback. */
export const HOST_REDE = '0.0.0.0'
export const HOST_LOCAL = '127.0.0.1'

export type UrlsStartup = {
  /** Loopback, exibido só quando o bind cobre a rede (0.0.0.0). */
  local?: string
  /** Entrada principal: IP da rede quando a API está exposta, senão localhost. */
  principal: string
}

/** Texto do modo de escuta exibido no log de startup. */
export function descreverModoEscuta(expoeNaRede: boolean): string {
  return expoeNaRede ? `rede local (${HOST_REDE})` : `apenas esta máquina (${HOST_LOCAL})`
}

/**
 * IPv4 reais da máquina na rede (ignora loopback e interfaces virtuais sem
 * endereço), ordenados por preferência de rede privada.
 */
export function listarEnderecosLocais(interfaces: Interfaces = networkInterfaces()): string[] {
  const enderecos: string[] = []

  for (const itens of Object.values(interfaces)) {
    for (const item of itens ?? []) {
      const familia = String(item.family)
      if ((familia === 'IPv4' || familia === '4') && !item.internal) {
        enderecos.push(item.address)
      }
    }
  }

  return [...new Set(enderecos)].sort((a, b) => prioridadeRedePrivada(a) - prioridadeRedePrivada(b))
}

/**
 * URLs da mensagem de startup. Exposto na rede, o bind em 0.0.0.0 também
 * aceita localhost; restrito à máquina, o bind em 127.0.0.1 responde por
 * http://localhost:PORT e http://127.0.0.1:PORT — os dois nomes apontam para o
 * mesmo socket, então só um precisa aparecer.
 */
export function montarUrlsStartup(
  expoeNaRede: boolean,
  port: number,
  interfaces: Interfaces = networkInterfaces(),
): UrlsStartup {
  const url = (host: string) => `http://${host}:${port}`
  const hostRede = expoeNaRede ? listarEnderecosLocais(interfaces)[0] : undefined

  if (!hostRede) {
    return { principal: url('localhost') }
  }

  return { local: url('localhost'), principal: url(hostRede) }
}

/** Rede privada primeiro: 192.168.x → 10.x → 172.16-31.x → pública. */
function prioridadeRedePrivada(endereco: string): number {
  if (endereco.startsWith('192.168.')) return 0
  if (endereco.startsWith('10.')) return 1
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(endereco)) return 2
  return 3
}
