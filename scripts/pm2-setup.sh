#!/usr/bin/env bash
#
# ==============================================================================
# 🚀 PM2 Setup — SAME API (Linux / macOS / WSL)
# ==============================================================================
# Uso:    chmod +x scripts/pm2-setup.sh && ./scripts/pm2-setup.sh
# Motor:  Bun + Elysia + Drizzle + PostgreSQL
#
# Este script faz a implantação completa em produção:
#   1. Verifica TODAS as ferramentas necessárias (Git, Bun, PM2, PostgreSQL)
#   2. Valida o .env com checagens detalhadas (conexão com banco)
#   3. Cria diretórios de logs
#   4. Instala dependências
#   5. Sincroniza o schema com o banco (drizzle push)
#   6. Compila build de produção
#   7. Inicia no PM2 e salva dump
#   8. Verifica saúde da aplicação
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
║       🚀  SAME API — Setup de Produção (PM2)      ║
║       ${CYAN}Bun + Elysia + Drizzle + PostgreSQL${NC}${BOLD}           ║
╚═══════════════════════════════════════════════════╝${NC}
"

# ==============================================================================
# FASE 1 — Verificação de Ferramentas
# ==============================================================================
header "FASE 1/8 — Verificando Ferramentas"

ALL_OK=true

#── 1.1 Git ───────────────────────────────────────────────────────────────────
if command -v git &>/dev/null; then
  GIT_VER=$(git --version | head -1)
  success "Git: ${GIT_VER}"
else
  error "Git: NÃO ENCONTRADO"
  hint "Instale: https://git-scm.com/downloads"
  hint "Ubuntu: sudo apt install git"
  hint "macOS:  brew install git"
  ALL_OK=false
fi

#── 1.2 Bun ───────────────────────────────────────────────────────────────────
if command -v bun &>/dev/null; then
  BUN_VER=$(bun --version)
  success "Bun: ${BUN_VER}"

  # Verificar versão mínima (1.3.14)
  MAJOR=$(echo "$BUN_VER" | cut -d. -f1)
  MINOR=$(echo "$BUN_VER" | cut -d. -f2)
  PATCH=$(echo "$BUN_VER" | cut -d. -f3)
  if [ "$MAJOR" -lt 1 ] || { [ "$MAJOR" -eq 1 ] && [ "$MINOR" -lt 3 ]; } || \
     { [ "$MAJOR" -eq 1 ] && [ "$MINOR" -eq 3 ] && [ "$PATCH" -lt 14 ]; }; then
    warn "Versão mínima recomendada: 1.3.14"
    hint "Atualize: bun upgrade"
  fi
else
  error "Bun: NÃO ENCONTRADO"
  hint "Instale: curl -fsSL https://bun.sh/install | bash"
  hint "Site: https://bun.sh"
  ALL_OK=false
fi

#── 1.3 PM2 ───────────────────────────────────────────────────────────────────
if command -v pm2 &>/dev/null; then
  PM2_VER=$(pm2 --version 2>/dev/null | tail -1)
  success "PM2: ${PM2_VER}"
else
  warn "PM2: NÃO ENCONTRADO — instalando globalmente..."
  echo ""
  npm install -g pm2
  if ! command -v pm2 &>/dev/null; then
    error "Falha ao instalar PM2"
    hint "Tente: sudo npm install -g pm2"
    ALL_OK=false
  else
    PM2_VER=$(pm2 --version 2>/dev/null | tail -1)
    success "PM2 instalado: ${PM2_VER}"
  fi
fi

#── 1.4 PostgreSQL ────────────────────────────────────────────────────────────
if command -v psql &>/dev/null || command -v pg_isready &>/dev/null; then
  success "PostgreSQL CLI: encontrado (psql/pg_isready)"
else
  warn "PostgreSQL CLI: não encontrado (opcional)"
  hint "Ubuntu: sudo apt install postgresql-client"
  hint "macOS:  brew install postgresql"
fi

#── 1.5 Node.js (para npm do PM2) ─────────────────────────────────────────────
if command -v node &>/dev/null; then
  NODE_VER=$(node --version)
  success "Node.js: ${NODE_VER} (usado pelo npm do PM2)"
else
  warn "Node.js: não encontrado (opcional se npm estiver disponível)"
fi

echo ""
if [ "$ALL_OK" = false ]; then
  echo -e "${RED}${BOLD}  ✗ Ferramentas essenciais ausentes. Instale-as primeiro.${NC}"
  exit 1
fi
success "Todas as ferramentas essenciais estão instaladas!"

# ==============================================================================
# FASE 2 — Verificação do .env
# ==============================================================================
header "FASE 2/8 — Verificando .env"

ENV_OK=true

if [ ! -f .env ]; then
  if [ -f .env.example ]; then
    warn ".env não encontrado. Criando a partir de .env.example..."
    cp .env.example .env
    echo ""
    echo -e "${YELLOW}${BOLD}╔═══════════════════════════════════════════════════╗${NC}"
    echo -e "${YELLOW}${BOLD}║  EDITE O ARQUIVO .env                            ║${NC}"
    echo -e "${YELLOW}${BOLD}║  Preencha a DATABASE_URL correta                 ║${NC}"
    echo -e "${YELLOW}${BOLD}║  Depois execute este script novamente             ║${NC}"
    echo -e "${YELLOW}${BOLD}╚═══════════════════════════════════════════════════╝${NC}"
    echo ""
    cat .env.example
    echo ""
    exit 1
  else
    error ".env.example NÃO encontrado"
    hint "O projeto pode estar corrompido ou incompleto"
    exit 1
  fi
fi

success "Arquivo .env existe"

# Validar DATABASE_URL
if grep -q "DATABASE_URL" .env 2>/dev/null; then
  success "DATABASE_URL: configurada"

  # Verificar placeholders
  if grep -qi "senha\|your_password\|CHANGE_ME" .env 2>/dev/null; then
    warn "DATABASE_URL parece conter valores placeholder"
    hint "Verifique se a senha e o host estão corretos"
  fi
else
  error "DATABASE_URL: NÃO CONFIGURADA"
  hint "Adicione no .env: DATABASE_URL=postgresql://usuario:senha@localhost:5432/same"
  ENV_OK=false
fi

# PORT é definida pelo PM2 (ecosystem.config.js)
# O .env não deve conter PORT para evitar conflitos
PORT_ENV=$(grep "^PORT=" .env 2>/dev/null | cut -d= -f2 || echo "")
if [ -n "$PORT_ENV" ]; then
  warn "PORT=${PORT_ENV} encontrada no .env — remova esta linha, o PM2 gerencia a porta"
fi

# Interface de escuta (lida do .env pelo bun, consumida em src/index.ts).
# Sem a variável, o padrão é 0.0.0.0 (acessível na rede).
BIND_HOST=$(grep -E '^BIND_HOST=' .env 2>/dev/null | tail -1 | cut -d= -f2- | sed -E "s/^[\"']+//; s/[\"']+$//" | tr -d '\r' | xargs || true)
BIND_HOST="${BIND_HOST:-0.0.0.0}"
if [ "$BIND_HOST" = "127.0.0.1" ] || [ "$BIND_HOST" = "localhost" ]; then
  success "BIND_HOST=${BIND_HOST} (apenas esta máquina)"
  hint "Para liberar na rede: BIND_HOST=0.0.0.0 no .env + pm2 restart ecosystem.config.js"
else
  success "BIND_HOST=${BIND_HOST} (acessível na rede)"
  hint "Para restringir à máquina local: BIND_HOST=127.0.0.1 no .env + pm2 restart ecosystem.config.js"
fi

echo ""

if [ "$ENV_OK" = false ]; then
  error "Corrija o .env e execute novamente"
  exit 1
fi

# Testar conexão PostgreSQL
if command -v pg_isready &>/dev/null; then
  DB_HOST="localhost"
  DB_PORT="5432"
  if grep -q "^DATABASE_URL=" .env 2>/dev/null; then
    DB_URL=$(grep "^DATABASE_URL=" .env | cut -d= -f2-)
    # Extrair host da URL
    DB_HOST=$(echo "$DB_URL" | sed -n 's|.*://[^@]*@\([^:/]*\).*|\1|p' || echo "localhost")
    DB_PORT=$(echo "$DB_URL" | sed -n 's|.*://[^@]*@[^:]*:\([0-9]*\).*|\1|p' || echo "5432")
  fi
  info "Testando conexão com o banco em ${DB_HOST}:${DB_PORT}..."
  if pg_isready -h "$DB_HOST" -p "$DB_PORT" &>/dev/null; then
    success "Banco PostgreSQL respondendo em ${DB_HOST}:${DB_PORT}"
  else
    warn "Banco PostgreSQL não responde em ${DB_HOST}:${DB_PORT}"
    hint "Verifique se o PostgreSQL está rodando: sudo systemctl status postgresql"
  fi
fi
echo ""

# ==============================================================================
# FASE 3 — Diretório de Logs
# ==============================================================================
header "FASE 3/8 — Preparando Diretórios"

mkdir -p logs/pid && success "Diretório logs/ criado" || {
  error "Não foi possível criar logs/"
  exit 1
}

# ==============================================================================
# FASE 4 — Instalar Dependências
# ==============================================================================
header "FASE 4/8 — Instalando Dependências"

info "bun install..."
bun install || {
  error "Falha ao instalar dependências"
  hint "Verifique sua conexão com a internet"
  hint "Tente: rm -rf node_modules && bun install"
  exit 1
}
success "Dependências instaladas"

# ==============================================================================
# FASE 4b — Sincronizar Schema (Drizzle Push)
# ==============================================================================
# Cria/atualiza as tabelas no banco a partir do schema (método preferido:
# push, sem arquivos de migração). Falha claramente se o banco não estiver
# acessível — a aplicação só sobe com o schema montado.
header "FASE 4b/8 — Sincronizando Schema"

info "bun run db:push..."
echo ""
bun run db:push || {
  error "Falha ao sincronizar o schema (db:push)"
  hint "Verifique se o PostgreSQL está no ar e a DATABASE_URL está correta"
  hint "Teste a conexão: pg_isready -h localhost -p 5432"
  exit 1
}
echo ""
success "Schema sincronizado com o banco (drizzle push)"

# ==============================================================================
# FASE 5 — Build de Produção
# ==============================================================================
header "FASE 6/8 — Compilando Build"

info "bun run build (testes + typecheck + lint + build)..."
echo ""
bun run build || {
  error "Falha no build"
  hint "Verifique erros de compilação acima"
  exit 1
}
echo ""
success "Build de produção concluído (dist/index.js)"

# ==============================================================================
# FASE 6 — Iniciar no PM2
# ==============================================================================
header "FASE 7/8 — Iniciando no PM2"

# Para instância anterior, se existir
pm2 delete ecosystem.config.js 2>/dev/null || true

info "pm2 start ecosystem.config.js..."
echo ""
pm2 start ecosystem.config.js || {
  error "Falha ao iniciar no PM2"
  hint "Verifique: pm2 logs same-api"
  exit 1
}
echo ""
success "Aplicação iniciada no PM2!"

# Salvar lista
info "Salvando lista de processos (pm2 save)..."
pm2 save &>/dev/null
success "Processo salvo — restart automático no boot configurado"

info "Para startup automático ao ligar o servidor:"
hint "pm2 startup"
echo ""

# ==============================================================================
# FASE 7 — Verificação de Saúde
# ==============================================================================
header "FASE 8/8 — Verificando Saúde"

info "Aguardando aplicação iniciar..."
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
  echo -e "${GREEN}${BOLD}║    ✅ SETUP CONCLUÍDO COM SUCESSO!                ║${NC}"
  echo -e "${GREEN}${BOLD}╚═══════════════════════════════════════════════════╝${NC}"
  echo ""
  echo -e "  ${CYAN}URL:${NC}      http://localhost:${PORT_PROD}"
  echo -e "  ${CYAN}Docs:${NC}     http://localhost:${PORT_PROD}/docs"
  echo -e "  ${CYAN}Health:${NC}   http://localhost:${PORT_PROD}/health"
  if [ "$BIND_HOST" = "127.0.0.1" ] || [ "$BIND_HOST" = "localhost" ]; then
    echo -e "  ${CYAN}Modo:${NC}     ${YELLOW}${BOLD}APENAS ESTA MÁQUINA${NC} (BIND_HOST=${BIND_HOST})"
    echo -e "  ${CYAN}Rede:${NC}     desligada — outros computadores não acessam a porta ${PORT_PROD}"
  else
    echo -e "  ${CYAN}Modo:${NC}     ${GREEN}${BOLD}ACESSÍVEL NA REDE${NC} (BIND_HOST=${BIND_HOST})"
  fi
  echo -e "  ${YELLOW}${BOLD}  ⚠️  Porta gerenciada pelo PM2 (ecosystem.config.js)${NC}"
  echo ""
  echo -e "  ${BOLD}Comandos:${NC}"
  echo "    pm2 status            → Status"
  echo "    pm2 logs same-api     → Logs"
  echo "    scripts/update.sh     → Atualizar"
  echo ""
else
  echo ""
  error "APLICAÇÃO NÃO INICIOU"
  hint "Verifique os logs: pm2 logs same-api"
  hint "Verifique: pm2 status"
fi

echo ""
