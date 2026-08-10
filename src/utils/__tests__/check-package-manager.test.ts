import { afterAll, beforeEach, describe, expect, it } from 'bun:test'

import { ensureBunPackageManager } from '../check-package-manager'

const originalVersionsBun = process.versions.bun
const originalNpmExecPath = process.env.npm_execpath
const originalExit = process.exit
const originalConsoleError = console.error

let exitCodes: number[] = []
let consoleErrors: string[] = []

function setVersionsBun(value: string | undefined): void {
  Object.defineProperty(process.versions, 'bun', {
    configurable: true,
    enumerable: true,
    value,
    writable: true,
  })
}

beforeEach(() => {
  exitCodes = []
  consoleErrors = []

  process.exit = ((code?: number) => {
    exitCodes.push(code ?? 0)
    return undefined as never
  }) as typeof process.exit

  console.error = (...args: unknown[]) => {
    consoleErrors.push(args.map(String).join(' '))
  }
})

afterAll(() => {
  setVersionsBun(originalVersionsBun)
  if (originalNpmExecPath === undefined) {
    delete process.env.npm_execpath
  } else {
    process.env.npm_execpath = originalNpmExecPath
  }
  process.exit = originalExit
  console.error = originalConsoleError
})

describe('ensureBunPackageManager - rodando no Bun', () => {
  it('deve retornar sem bloquear quando process.versions.bun existe', () => {
    setVersionsBun('1.3.14')
    process.env.npm_execpath = 'C:\\Users\\test\\npm-cli.js'

    expect(() => ensureBunPackageManager()).not.toThrow()
    expect(exitCodes).toHaveLength(0)
    expect(consoleErrors).toHaveLength(0)
  })
})

describe('ensureBunPackageManager - sem Bun no runtime', () => {
  it('deve permitir quando npm_execpath aponta para bun', () => {
    setVersionsBun(undefined)
    process.env.npm_execpath = 'C:\\Users\\test\\bun'

    ensureBunPackageManager()

    expect(exitCodes).toHaveLength(0)
  })

  it('deve permitir quando npm_execpath aponta para bun.exe (Windows)', () => {
    setVersionsBun(undefined)
    process.env.npm_execpath = 'C:\\Users\\test\\bun.exe'

    ensureBunPackageManager()

    expect(exitCodes).toHaveLength(0)
  })

  it('deve bloquear com exit 1 quando usa npm', () => {
    setVersionsBun(undefined)
    process.env.npm_execpath = 'C:\\Users\\test\\node_modules\\npm\\bin\\npm-cli.js'

    ensureBunPackageManager()

    expect(exitCodes).toEqual([1])
    expect(consoleErrors.some((msg) => msg.includes('bun'))).toBe(true)
  })

  it('deve bloquear com exit 1 quando usa yarn', () => {
    setVersionsBun(undefined)
    process.env.npm_execpath = 'C:\\Users\\test\\yarn.js'

    ensureBunPackageManager()

    expect(exitCodes).toEqual([1])
  })

  it('deve bloquear com exit 1 quando npm_execpath está ausente', () => {
    setVersionsBun(undefined)
    delete process.env.npm_execpath

    ensureBunPackageManager()

    expect(exitCodes).toEqual([1])
  })
})
