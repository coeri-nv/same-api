#!/usr/bin/env bash
#
# ==============================================================================
# 🗑️ Uninstall — SAME API
# ==============================================================================
# Uso:    bash scripts/uninstall.sh
#
# Remove completamente a aplicação do PM2 e limpa artefatos de produção:
#   1. Para e deleta o processo do PM2
#   2. Remove a lista de processos salvos (pm2 dump)
#   3. Limpa diretórios de logs
#   4. Limpa build de produção (dist/)
#   5. (Opcional) Remove node_modules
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

info()    { echo -e "  ${INFO} $1"; }
success() { echo -e "  ${PASS} $1"; }
warn()    { echo -e "  ${WARN} $1"; }
error()   { echo -e "  ${FAIL} $1"; }
header()  { echo -e "\n${BLUE}${BOLD}══ $1 ══${NC}\n"; }

# ── Diretório do projeto ─────────────────────────────────────────────────────
PROJECT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$PROJECT_DIR"

RM_NM=""

echo -e "${BOLD}
╔═══════════════════════════════════════════════════╗
║       🗑️  SAME API — Uninstall                   ║
║       ${YELLOW}Remove a aplicação do PM2 e limpa artefatos${NC}${BOLD}  ║
╚═══════════════════════════════════════════════════╝${NC}
"

# ⚠️ Confirmação
echo -e "${YELLOW}${BOLD}╔═══════════════════════════════════════════════════╗${NC}"
echo -e "${YELLOW}${BOLD}║  ATENÇÃO: Isso vai remover a aplicação do PM2,   ║${NC}"
echo -e "${YELLOW}${BOLD}║  limpar logs, build e (opcionalmente) node_modules║${NC}"
echo -e "${YELLOW}${BOLD}╚═══════════════════════════════════════════════════╝${NC}"
echo ""
read -rp "  Continuar? (s/N): " CONFIRM
if [[ ! "$CONFIRM" =~ ^[Ss]$ ]]; then
  info "Operação cancelada."
  exit 0
fi
echo ""

# ==============================================================================
# 1. PM2 — Parar e deletar processo
# ==============================================================================
header "1/5 — Parando aplicação no PM2"

if command -v pm2 &>/dev/null; then
  if pm2 show same-api &>/dev/null; then
    info "Parando e deletando processo same-api..."
    pm2 delete same-api 2>/dev/null || true
    success "Processo removido do PM2"
  else
    info "Nenhum processo same-api rodando no PM2"
  fi

  # Limpar dump salvo
  if [ -f "$HOME/.pm2/dump.pm2" ]; then
    info "Removendo dump de processos..."
    rm -f "$HOME/.pm2/dump.pm2" 2>/dev/null || true
    success "Dump removido"
  fi
else
  info "PM2 não está instalado — pulando"
fi

# ==============================================================================
# 2. Logs
# ==============================================================================
header "2/5 — Removendo logs"

if [ -d logs ]; then
  rm -rf logs
  success "Diretório logs/ removido"
else
  info "Nenhum diretório logs/ encontrado"
fi

# ==============================================================================
# 3. Build
# ==============================================================================
header "3/5 — Removendo build de produção"

if [ -d dist ]; then
  rm -rf dist
  success "Diretório dist/ removido"
else
  info "Nenhum diretório dist/ encontrado"
fi

# ==============================================================================
# 4. Temp
# ==============================================================================
header "4/5 — Removendo arquivos temporários"

if [ -d temp ]; then
  rm -rf temp
  success "Diretório temp/ removido"
else
  info "Nenhum diretório temp/ encontrado"
fi

# ==============================================================================
# 5. node_modules (opcional)
# ==============================================================================
header "5/5 — node_modules (opcional)"

if [ -d node_modules ]; then
  echo ""
  read -rp "  Remover node_modules também? (s/N): " RM_NM
  if [[ "$RM_NM" =~ ^[Ss]$ ]]; then
    info "Removendo node_modules..."
    rm -rf node_modules
    success "node_modules removido"
  else
    info "node_modules mantido"
  fi
else
  info "Nenhum diretório node_modules encontrado"
fi

# ==============================================================================
# Resumo final
# ==============================================================================
echo ""
echo -e "${GREEN}${BOLD}╔═══════════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}${BOLD}║    ✅ UNINSTALL CONCLUÍDO                        ║${NC}"
echo -e "${GREEN}${BOLD}╚═══════════════════════════════════════════════════╝${NC}"
echo ""
echo -e "  ${BOLD}O que foi removido:${NC}"
echo "    • Processo PM2 same-api"
echo "    • Dump de processos (.pm2/dump.pm2)"
echo "    • logs/"
echo "    • dist/"
echo "    • temp/"

if [[ "$RM_NM" =~ ^[Ss]$ ]]; then
  echo "    • node_modules/"
fi

echo ""
echo -e "  ${BOLD}Para reinstalar do zero:${NC}"
echo "    bun install && bash scripts/pm2-setup.sh"
echo ""

