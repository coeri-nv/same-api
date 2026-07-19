#!/usr/bin/env node

const path = require('path')

const execPath = process.env.npm_execpath || ''
const pmName = path.basename(execPath).toLowerCase()

if (pmName !== 'bun' && pmName !== 'bun.exe') {
  console.error('❌ Use apenas bun como gerenciador de pacotes! Execute: bun install')
  process.exit(1)
}
