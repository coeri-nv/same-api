/**
 * PM2 Ecosystem Configuration — SAME API
 *
 * Uso:
 *   pm2 start ecosystem.config.js          # Iniciar em produção
 *   pm2 start ecosystem.config.js --env development  # Modo dev
 *   pm2 restart ecosystem.config.js        # Reiniciar
 *   pm2 stop ecosystem.config.js           # Parar
 *   pm2 delete ecosystem.config.js         # Remover do PM2
 *   pm2 logs same-api                      # Ver logs
 *   pm2 status                             # Ver status
 */

module.exports = {
  apps: [
    {
      // ── Identificação ──────────────────────────────────────────────
      name: 'same-api',
      script: 'bun',
      args: ['dist/index.js'],
      // Executa o Bun diretamente sem o container interno do PM2,
      // evitando o erro "require() async module" (incompatibilidade PM2 + ESM)
      interpreter: 'none',

      // ── Modo de execução ───────────────────────────────────────────
      exec_mode: 'fork', // Elysia é single-thread; fork é o ideal
      instances: 1,

      // ── Diretório de trabalho ─────────────────────────────────────
      // Garante que o Bun encontre o .env na raiz do projeto,
      // mesmo quando o PM2 reiniciar automaticamente após crash/boot
      cwd: __dirname,

      // ── Ambiente ───────────────────────────────────────────────────
      // Porta FIXA em produção: o PM2 injeta PORT=8081 no processo ANTES do
      // Bun carregar o .env, e o Bun NÃO sobrescreve variáveis já definidas —
      // ou seja, a API SEMPRE roda na 8081, independente do PORT do .env.
      env: {
        NODE_ENV: 'production',
        PORT: '8081',
      },
      env_development: {
        NODE_ENV: 'development',
        PORT: '3001',
      },

      // ── Memory / Restart ───────────────────────────────────────────
      // 2G: base do Bun+Elysia é pequena (~80MB), mas o parsing de XLSX das
      // importações (60-70k linhas, arquivos de até ~200MB) tem picos de
      // memória de centenas de MB — 2G absorve o pico com folga sem reiniciar
      // no meio do processamento. Mínimo viável: 1G.
      max_memory_restart: '2G',
      autorestart: true,
      max_restarts: 10,
      restart_delay: 5000,
      kill_timeout: 5000,
      watch: false,

      // ── Logs ───────────────────────────────────────────────────────
      error_file: 'logs/err.log',
      out_file: 'logs/out.log',
      log_file: 'logs/combined.log',
      pid_file: 'logs/pid/app.pid',
      merge_logs: true,
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',

      // ── Timeouts ───────────────────────────────────────────────────
      listen_timeout: 10000,
      shutdown_with_message: true,

      // ── Metadados ──────────────────────────────────────────────────
      description: 'SAME API - Sistema de Acompanhamento e Monitoramento Estudantil',
    },
  ],
}
