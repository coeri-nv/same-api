import { describe, expect, it } from 'bun:test'

import { hashUserPassword } from '../password'

describe('hashUserPassword', () => {
  it('deve retornar um hash diferente da senha original', async () => {
    const hash = await hashUserPassword('senha-forte-123')
    expect(hash).toBeDefined()
    expect(hash).not.toBe('senha-forte-123')
    expect(hash.length).toBeGreaterThan(0)
  })

  it('deve gerar hashes diferentes para a mesma senha (salt aleatório)', async () => {
    const hash1 = await hashUserPassword('senha-forte-123')
    const hash2 = await hashUserPassword('senha-forte-123')
    expect(hash1).not.toBe(hash2)
  })
})
