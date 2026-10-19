import { createHash, randomBytes } from 'node:crypto'

/**
 * Token de convite: 256 bits aleatórios (base64url). Apenas o hash SHA-256 é
 * persistido — se o banco vazar, os tokens continuam inutilizáveis.
 */

export function gerarTokenConvite(): string {
  return randomBytes(32).toString('base64url')
}

export function hashTokenConvite(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}
