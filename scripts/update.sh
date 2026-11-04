#!/usr/bin/env bash
#
# ==============================================================================
# 🔄 Script de Atualização — SAME API (Linux / macOS / WSL)
# ==============================================================================
# Uso:    chmod +x scripts/update.sh && ./scripts/update.sh
# Motor:  Bun + Elysia + Drizzle + PostgreSQL + PM2
#
# Automatiza o fluxo completo de atualização em produção:
#   git pull → bun install → drizzle push → build → PM2 restart
#
# Pré-requisitos: Git, Bun e PM2 instalados (execute pm2-setup primeiro)
# ==============================================================================

set -euo pipefail

# ── Cores ────────────────────────────────────────────────────────────────────
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m'

PASS="${GREEN}[✓]${NC}"
FAIL="${RED}[✗]${NC}"
WARN="${YELLOW}[!]${NC}"
INFO="${CYAN}[i]${NC}"
HINT="${BOLD}[→]${NC}"

# ── Utilitários ──────────────────────────────────────────────────────────────
info()    { echo -e "  ${INFO} $1"; }
success() { echo -e "  ${PASS} $1"; }
warn()    { echo -e "  ${WARN} $1"; }
error()   { echo -e "  ${FAIL} $1"; }
hint()    { echo -e "  ${HINT} $1"; }
header()  { echo -e "\n${BLUE}${BOLD}══ $1 ══${NC}\n"; }

# ── Diretório do projeto ─────────────────────────────────────────────────────
PROJECT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$PROJECT_DIR"

echo -e "${BOLD}
╔═══════════════════════════════════════════════════╗
║    🔄  SAME API — Atualização de Produção         ║
║    ${CYAN}git + deps + db:push + build + restart${NC}${BOLD}         ║
╚═══════════════════════════════════════════════════╝${NC}
"

# ── Verificar se estamos dentro do repositório ───────────────────────────────
if ! git rev-parse --git-dir &>/dev/null; then
  error "Não é um repositório Git"
  hint "Execute este script dentro do diretório same-api"
  exit 1
fi
success "Repositório Git encontrado"

# ==============================================================================
# FASE 1 — Verificação de Ferramentas
# ==============================================================================
header "FASE 1/6 — Verificando Ferramentas"

ALL_OK=true

# Git
if command -v git &>/dev/null; then
  GIT_VER=$(git --version | head -1)
  success "Git: ${GIT_VER}"
else
  error "Git: NÃO ENCONTRADO"
  hint "Instale: https://git-scm.com/downloads"
  ALL_OK=false
fi

# Bun
if command -v bun &>/dev/null; then
  BUN_VER=$(bun --version)
  success "Bun: ${BUN_VER}"
else
  error "Bun: NÃO ENCONTRADO"
  hint "Instale: curl -fsSL https://bun.sh/install | bash"
  ALL_OK=false
fi

# PM2
if command -v pm2 &>/dev/null; then
  PM2_VER=$(pm2 --version 2>/dev/null | tail -1)
  success "PM2: ${PM2_VER}"
else
  error "PM2: NÃO ENCONTRADO"
  hint "Execute primeiro: ./scripts/pm2-setup.sh"
  ALL_OK=false
fi

echo ""

if [ "$ALL_OK" = false ]; then
  error "Ferramentas ausentes. Instale-as primeiro."
  hint "Execute: ./scripts/pm2-setup.sh"
  exit 1
fi

success "Todas as ferramentas estão prontas!"
echo ""

# ==============================================================================
# FASE 2 — Git Pull
# ==============================================================================
header "FASE 2/6 — Atualizando Código"

# Verificar mudanças não commitadas
if ! git diff --quiet 2>/dev/null; then
  warn "Há mudanças não commitadas no repositório"
  warn "Faça commit ou stash antes de continuar"
  echo ""
  hint "git status"
  hint "git add . && git commit -m 'wip'"
  hint "ou: git stash"
  echo ""
  exit 1
fi

BRANCH=$(git rev-parse --abbrev-ref HEAD)
info "Branch atual: ${BOLD}${BRANCH}${NC}"

info "git pull..."
echo ""
git pull || {
  echo ""
  error "Falha ao atualizar código"
  hint "Verifique conflitos de merge: git status"
  exit 1
}
echo ""
success "Código atualizado (branch: ${BRANCH})"

# Mostrar últimas alterações
info "Últimos commits:"
git log --oneline -3 2>/dev/null || true
echo ""

# ==============================================================================
# FASE 3 — Verificação do .env
# ==============================================================================
header "FASE 3/6 — Verificando Ambiente"

if [ ! -f .env ]; then
  error ".env NÃO ENCONTRADO"
  hint "Execute: ./scripts/pm2-setup.sh"
  exit 1
fi
success ".env encontrado"

# Modo de escuta (EXPOSE_NETWORK no .env): true = rede, false = só esta máquina
EXPOSE_NETWORK=$(grep -E '^EXPOSE_NETWORK=' .env 2>/dev/null | tail -1 | cut -d= -f2- | sed -E "s/^[\"']+//; s/[\"']+$//" | tr -d '\r' | xargs || true)
EXPOSE_NETWORK="${EXPOSE_NETWORK:-false}"
if [ "$EXPOSE_NETWORK" = "false" ]; then
  EXPOSE_MODO="apenas esta máquina"
else
  EXPOSE_MODO="acessível na rede"
fi
success "EXPOSE_NETWORK=${EXPOSE_NETWORK} (${EXPOSE_MODO})"

if ! grep -q "DATABASE_URL" .env 2>/dev/null; then
  error "DATABASE_URL não configurada"
  exit 1
fi
success "DATABASE_URL configurada"

# ==============================================================================
# FASE 4 — Dependências + DB Push
# ==============================================================================
header "FASE 4/6 — Instalando Dependências"

info "bun install..."
bun install || {
  error "Falha ao instalar dependências"
  exit 1
}
success "Dependências atualizadas"

echo "---"
header "FASE 4b/6 — Sincronizando Schema"

info "bun run db:push..."
echo ""
bun run db:push || {
  error "Falha ao sincronizar schema"
  hint "Verifique se o banco está rodando: pg_isready"
  exit 1
}
echo ""
success "Schema sincronizado com o banco"

# ==============================================================================
# FASE 5 — Build + Restart PM2
# ==============================================================================
header "FASE 5/6 — Compilando e Reiniciando"

info "bun run build..."
echo ""
bun run build || {
  error "Falha no build de produção"
  exit 1
}
echo ""
success "Build concluído"

# PM2 Restart
info "Reiniciando no PM2..."
echo ""

if pm2 show same-api &>/dev/null; then
  pm2 restart ecosystem.config.js || {
    error "Falha ao reiniciar no PM2"
    exit 1
  }
  success "Aplicação reiniciada no PM2"
else
  warn "Aplicação não estava rodando no PM2"
  info "Iniciando..."
  pm2 start ecosystem.config.js
  pm2 save &>/dev/null
  success "Aplicação iniciada no PM2"
fi

# ==============================================================================
# FASE 6 — Verificação de Saúde
# ==============================================================================
header "FASE 6/6 — Verificando Saúde"

info "Aguardando..."
sleep 3

if pm2 show same-api 2>/dev/null | grep -q "online"; then
  echo ""
  success "${BOLD}APLICAÇÃO ONLINE!${NC}"
  echo ""
  pm2 show same-api 2>/dev/null | grep -E "status|uptime|memory" || true
  echo ""

  # Health check HTTP — produção sempre usa a porta do PM2
  PORT_PROD=8081
  if curl -sf "http://localhost:${PORT_PROD}/health" &>/dev/null; then
    success "Health check: http://localhost:${PORT_PROD}/health (ok)"
  else
    warn "Health check não respondeu em http://localhost:${PORT_PROD}"
    hint "Verifique: pm2 logs same-api"
  fi

  echo ""
  echo -e "${GREEN}${BOLD}╔═══════════════════════════════════════════════════╗${NC}"
  echo -e "${GREEN}${BOLD}║    ✅ ATUALIZAÇÃO CONCLUÍDA!                      ║${NC}"
  echo -e "${GREEN}${BOLD}╚═══════════════════════════════════════════════════╝${NC}"
  echo ""
  echo -e "  ${CYAN}Modo:${NC}     EXPOSE_NETWORK=${EXPOSE_NETWORK} (${EXPOSE_MODO})"
  echo ""
else
  echo ""
  error "APLICAÇÃO NÃO INICIOU"
  hint "Verifique: pm2 logs same-api"
  hint "Verifique: pm2 status"
fi

echo ""
