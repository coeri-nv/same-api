import { hashPassword, verifyPassword } from 'better-auth/crypto'

/**
 * Único ponto de contato do módulo de usuário com a criptografia do Better
 * Auth. O restante do módulo (repository, service, rotas) não importa nada
 * da lib — se o Better Auth mudar o algoritmo ou a lib for trocada, só este
 * arquivo precisa ser ajustado.
 */
export function hashUserPassword(password: string): Promise<string> {
  return hashPassword(password)
}

export async function verifyUserPassword(password: string, hash: string): Promise<boolean> {
  try {
    return await verifyPassword({
      hash,
      password,
    })
  } catch {
    // Hash corrompido ou em formato inesperado → trata como senha incorreta
    // (evita 500 por dados antigos/migração parcial)
    return false
  }
}
