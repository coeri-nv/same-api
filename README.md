<div align="center">

# 🎓 SAME API

**Sistema de Acompanhamento e Monitoramento Estudantil**

[![Bun](https://img.shields.io/badge/Bun-≥1.3.14-%23F9F9F9?logo=bun&style=for-the-badge)](https://bun.sh)
[![Elysia](https://img.shields.io/badge/Elysia-1.4-%23DF6B3D?style=for-the-badge)](https://elysiajs.com)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-%233178C6?logo=typescript&style=for-the-badge)](https://www.typescriptlang.org)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Drizzle-%234169E1?logo=postgresql&style=for-the-badge)](https://orm.drizzle.team)
[![OpenAPI](https://img.shields.io/badge/OpenAPI-3.1-%236BA539?logo=openapi&style=for-the-badge)](https://www.openapis.org)
[![PM2](https://img.shields.io/badge/PM2-7-%232B037A?logo=pm2&style=for-the-badge)](https://pm2.io)

<hr />

**Uma API REST moderna e performática para gestão acadêmica** — construída com Bun + Elysia, TypeScript strict e PostgreSQL, oferecendo CRUD completo de **estudantes, cursos, matrículas, frequências, estágios** e calendários acadêmicos, com importação em lote via planilhas XLSX.

</div>

---

## ✨ Funcionalidades

<details open>
<summary><strong>📋 Módulos Principais</strong></summary>
<br />

| Módulo                        | Descrição                                                                              | Rotas                                                                                                |
| :---------------------------- | :------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------- |
| **👤 Estudantes**             | Gestão completa de alunos com email único, nome social e celular                       | `GET/POST /estudantes` `GET/PUT/DELETE /estudantes/:id`                                              |
| **📚 Cursos**                 | Cadastro de cursos com matriz curricular e prazos de integralização                    | `GET/POST /cursos` `GET/PUT/DELETE /cursos/:id`                                                      |
| **📝 Matrículas**             | Vínculo estudante-curso com acompanhamento de progresso acadêmico                      | `GET/POST /matriculas` `GET/PUT/DELETE /matriculas/:id`                                              |
| **📊 Frequências**            | Registro de faltas por estudante, UC e período                                         | `GET/POST /frequencias` `GET/PUT/DELETE /frequencias/:id`                                            |
| **🎓 Estágios**               | Relatórios de estágio (snapshot autônomo) com tipo, convênio e prazos                  | `GET/POST /estagios` `GET/PUT/DELETE /estagios/:id`                                                  |
| **📅 Calendário**             | Períodos letivos com data de início/fim por semestre                                   | `GET/POST /calendarios` `GET/PUT/DELETE /calendarios/:id`                                            |
| **📥 Importação Matrículas**  | Importação em lote de matrículas via arquivo `.xlsx`                                   | `POST /importacoes/matriculas`                                                                       |
| **📥 Importação Frequências** | Importação em lote de frequências via arquivo `.xlsx`                                  | `POST /importacoes/frequencias`                                                                      |
| **📥 Importação Estágios**    | Importação em lote de estágios via arquivo `.xlsx`                                     | `POST /importacoes/estagios`                                                                         |
| **👤 Perfil**                 | Dados da sessão logada, troca de senha (revoga outras sessões) e logout                | `GET/PUT /perfil` `POST /perfil/senha`                                                               |
| **👥 Usuários**               | Gestão de usuários do sistema (roles)                                                  | `GET/POST /usuarios` `GET/PUT/DELETE /usuarios/:id`                                                  |
| **✉️ Convites**               | Convites de colaboração: criação, listagem, reenvio, aceite e revogação                | `GET/POST /convites` `GET /convites/pendente` `POST /convites/:id/reenviar` `POST /convites/aceitar` |
| **🔧 Manutenção**             | Utilitários de limpeza: deletar cursos/calendários em massa, reset completo do sistema | `DELETE /manutencao/cursos` `DELETE /manutencao/calendarios` `DELETE /manutencao/sistema`            |
| **🏥 Health Check**           | Monitoramento de saúde da API, banco e processamento                                   | `GET /health`                                                                                        |
| **🔐 Autenticação**           | Login/logout via Better Auth (sessão por cookie) com role `admin`                      | `POST /api/auth/sign-in/email` `POST /api/auth/sign-out` `GET /api/auth/get-session`                 |
| **📖 Documentação**           | Scalar UI interativa gerada automaticamente (desabilitada em produção)                 | `GET /docs`                                                                                          |

</details>

---

## 🚀 Stack Tecnológica

<div align="center">

| Camada                     | Tecnologia                                                                                                        | Propósito                                                               |
| :------------------------- | :---------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------- |
| ⚡ **Runtime**             | [Bun](https://bun.sh) ≥ 1.3.14                                                                                    | Runtime JavaScript ultrarrápido (bundler, test runner, package manager) |
| 🖥️ **Framework**           | [Elysia](https://elysiajs.com) 1.4                                                                                | Framework web performático com tipo seguro para Bun                     |
| 📘 **Linguagem**           | [TypeScript](https://www.typescriptlang.org) — Strict mode                                                        | Tipagem estática rigorosa com `verbatimModuleSyntax`                    |
| 🗄️ **Banco**               | [PostgreSQL](https://www.postgresql.org) + [Drizzle ORM](https://orm.drizzle.team)                                | ORM type-safe com esquemas gerados do banco                             |
| 📐 **Schemas**             | [TypeBox](https://github.com/sinclairzx81/typebox) + [Drizzle-TypeBox](https://github.com/neimad/drizzle-typebox) | Schemas de validação e documentação em um único lugar                   |
| 📊 **Docs**                | [@elysiajs/openapi](https://github.com/elysiajs/elysia-openapi)                                                   | Documentação OpenAPI 3.1 automática com Scalar UI                       |
| 📋 **Planilhas**           | [xlsx](https://github.com/SheetJS/sheetjs)                                                                        | Leitura e processamento de arquivos `.xlsx`                             |
| 🧪 **Seed**                | [@faker-js/faker](https://fakerjs.dev) (pt_BR)                                                                    | Geração de dados realistas brasileiros                                  |
| ✅ **Qualidade**           | [ESLint](https://eslint.org) + [Prettier](https://prettier.io)                                                    | Código consistente e sem erros                                          |
| 🔐 **IDs**                 | [UUID v7](https://github.com/uuidjs/uuid)                                                                         | Identificadores únicos ordenáveis por tempo                             |
| 🔐 **Auth**                | [Better Auth](https://better-auth.com) 1.6                                                                        | Autenticação com sessão em cookie, roles e proteção CSRF                |
| 🔄 **Gestão de Processos** | [PM2](https://pm2.io) 7.0                                                                                         | Gerenciamento de processos em produção com auto-restart e logs          |

</div>

---

## 🔐 Autenticação

A API usa [Better Auth](https://better-auth.com) com sessão em cookie httpOnly. A configuração fica em `src/auth.ts` e o handler é montado em `src/plugins/auth.ts`.

**Endpoints** (base `http://localhost:3001/api/auth`):

| Endpoint                  | Método | Descrição                                             |
| :------------------------ | :----- | :---------------------------------------------------- |
| `/api/auth/sign-in/email` | `POST` | Login com e-mail e senha (`{ email, password }`)      |
| `/api/auth/sign-out`      | `POST` | Logout (invalida a sessão)                            |
| `/api/auth/get-session`   | `GET`  | Retorna a sessão atual (ou `null` se não autenticado) |

**Rotas restritas** — todas as rotas de negócio exigem sessão válida com role `admin` (`src/plugins/auth-guard.ts`). Apenas `/health`, `/docs` e `/api/auth/*` são públicas (`/docs` só existe fora de produção). Usuários sem sessão recebem `401 UNAUTHORIZED`; sessão válida com role diferente recebe `403 FORBIDDEN`.

**Criar o primeiro admin** (o sign-up público é desabilitado):

```bash
bun run auth:criar-admin -- <email> <senha> [nome]
```

**Roles** — hoje existe apenas `admin` (valor padrão do campo `role` na tabela `user`). Novas roles podem ser adicionadas no futuro sem migração: basta ajustar a config em `src/auth.ts` e a lista em `createAuthGuard()` (ex.: `createAuthGuard(['admin', 'coordenador'])`).

**Frontend** — as chamadas de auth devem enviar `credentials: 'include'` e apontar para a API (ex.: `baseURL: 'http://localhost:3001'` no cliente do Better Auth). O CORS já está configurado com `Access-Control-Allow-Credentials`.

**Endpoints nativos bloqueados** — `POST /api/auth/change-password` e `POST /api/auth/update-user` respondem `404` de propósito (`src/plugins/auth.ts`). A troca de senha deve passar por `POST /perfil/senha` (revoga outras sessões) e a edição de perfil por `PUT /perfil` (sanitização + lista fechada de roles).

**Rate limit** (`src/plugins/rate-limiter.ts` + `src/index.ts`): login `POST /api/auth/sign-in/email` e convites `POST /convites/*` (aceitar/reenviar) têm **10/min e 5/min respectivamente**. Como o tráfego chega à API vindo do servidor Next (mesmo host), o bucket é **global** (compartilhado por todos os usuários) — per-IP real só com um reverse proxy (nginx) setando `X-Real-IP`.

---

## 🏗️ Arquitetura do Projeto

```plaintext
same-api/
├── src/
│   ├── auth.ts             # 🔐 Instância do Better Auth (adapter Drizzle, email/senha, roles)
│   ├── constants/          # Rotas e tags da API
│   ├── database/           # Schema Drizzle, cliente PostgreSQL, auth-schema e seed
│   ├── errors/             # Error codes, HTTP status codes e AppError
│   ├── modules/            # Módulos de negócio (DDD-like)
│   │   ├── calendario/             #   📅 CRUD de calendários
│   │   ├── convite/                #   ✉️ Convites de colaboração
│   │   ├── curso/                  #   📚 CRUD de cursos
│   │   ├── estagio/                #   🎓 CRUD de estágios
│   │   ├── estudante/              #   👤 CRUD de estudantes
│   │   ├── frequencia/             #   📊 CRUD de frequências
│   │   ├── health/                 #   🏥 Health check
│   │   ├── importacao-estagio/     #   📥 Importação XLSX de estágios
│   │   ├── importacao-frequencia/  #   📥 Importação XLSX de frequências
│   │   ├── importacao-matricula/   #   📥 Importação XLSX de matrículas
│   │   ├── manutencao/             #   🔧 Utilitários de manutenção
│   │   ├── matricula/              #   📝 CRUD de matrículas
│   │   ├── perfil/                 #   👤 Perfil do usuário logado
│   │   └── usuario/                #   👥 Gestão de usuários
│   ├── plugins/            # Plugins Elysia (auth, auth-guard, rate-limit, DB guard, error handler)
│   ├── test-utils/         # Helpers compartilhados de teste (silêncio de console)
│   ├── validation/         # Schemas Drizzle-TypeBox, sanitize, validadores
│   └── utils/              # Utilitários (batch-insert, check-package-manager)
├── scripts/                # Scripts auxiliares
│   ├── check-package-manager.js  # Verificação do gerenciador de pacotes
│   ├── criar-admin.ts      #   🔐 Cria o primeiro usuário admin do Better Auth
│   ├── pm2-setup.sh        #   Deploy completo: verifica ferramentas, .env, build e start
│   ├── update.sh           #   Atualização: git pull, deps, db:push, build e restart
│   └── uninstall.sh        #   Remove app do PM2 e limpa artefatos de produção
├── ecosystem.config.js     # Configuração do PM2 para produção
├── drizzle.config.ts       # Configuração Drizzle Kit
├── eslint.config.mts       # Configuração ESLint flat
└── tsconfig.json           # TypeScript strict
```

### 📁 Estrutura de um Módulo

Cada módulo de negócio segue um padrão consistente:

```plaintext
modules/estudante/
├── dtos.ts           # Schemas de request/response (TypeBox)
├── errors.ts         # Erros específicos do domínio
├── index.ts          # Definição das rotas Elysia
├── mappers.ts        # Conversão entre camadas
├── model.ts          # Modelos para documentação OpenAPI
├── repository.ts     # Acesso a dados (Drizzle)
├── service.ts        # Lógica de negócio
└── __tests__/        # Testes unitários
    ├── catch.test.ts        # Exceções capturadas (com silêncio de console)
    ├── errors.test.ts
    ├── mappers.test.ts
    ├── service.test.ts
    └── service-di.test.ts   # Injeção de dependência com mocks
```

---

## 🔌 Endpoints da API

### 👤 Estudantes

| Método   | Rota              | Descrição                                           |
| :------- | :---------------- | :-------------------------------------------------- |
| `GET`    | `/estudantes`     | Lista todos os estudantes (com matrículas e cursos) |
| `GET`    | `/estudantes/:id` | Busca estudante por ID                              |
| `POST`   | `/estudantes`     | Cria um novo estudante                              |
| `PUT`    | `/estudantes/:id` | Atualiza dados do estudante                         |
| `DELETE` | `/estudantes/:id` | Remove estudante (cascade em matrículas)            |

### 📚 Cursos

| Método   | Rota          | Descrição                                                |
| :------- | :------------ | :------------------------------------------------------- |
| `GET`    | `/cursos`     | Lista todos os cursos                                    |
| `GET`    | `/cursos/:id` | Busca curso por ID                                       |
| `POST`   | `/cursos`     | Cria um novo curso                                       |
| `PUT`    | `/cursos/:id` | Atualiza dados do curso                                  |
| `DELETE` | `/cursos/:id` | Remove curso (bloqueado se houver matrículas vinculadas) |

### 📝 Matrículas

| Método   | Rota              | Descrição                   |
| :------- | :---------------- | :-------------------------- |
| `GET`    | `/matriculas`     | Lista todas as matrículas   |
| `GET`    | `/matriculas/:id` | Busca matrícula por ID      |
| `POST`   | `/matriculas`     | Cria uma nova matrícula     |
| `PUT`    | `/matriculas/:id` | Atualiza dados da matrícula |
| `DELETE` | `/matriculas/:id` | Remove matrícula            |

### 📊 Frequências

| Método   | Rota               | Descrição                           |
| :------- | :----------------- | :---------------------------------- |
| `GET`    | `/frequencias`     | Lista todas as frequências          |
| `GET`    | `/frequencias/:id` | Busca frequência por ID             |
| `POST`   | `/frequencias`     | Cria um novo registro de frequência |
| `PUT`    | `/frequencias/:id` | Atualiza dados da frequência        |
| `DELETE` | `/frequencias/:id` | Remove frequência                   |

### 🎓 Estágios

| Método   | Rota            | Descrição                        |
| :------- | :-------------- | :------------------------------- |
| `GET`    | `/estagios`     | Lista todos os estágios          |
| `GET`    | `/estagios/:id` | Busca estágio por ID             |
| `POST`   | `/estagios`     | Cria um novo registro de estágio |
| `PUT`    | `/estagios/:id` | Atualiza dados do estágio        |
| `DELETE` | `/estagios/:id` | Remove estágio                   |

### 📅 Calendários

| Método   | Rota               | Descrição                    |
| :------- | :----------------- | :--------------------------- |
| `GET`    | `/calendarios`     | Lista todos os calendários   |
| `GET`    | `/calendarios/:id` | Busca calendário por ID      |
| `POST`   | `/calendarios`     | Cria um novo calendário      |
| `PUT`    | `/calendarios/:id` | Atualiza dados do calendário |
| `DELETE` | `/calendarios/:id` | Remove calendário            |

### 📥 Importação de Matrículas

| Método | Rota                      | Descrição                              |
| :----- | :------------------------ | :------------------------------------- |
| `POST` | `/importacoes/matriculas` | Importa matrículas via arquivo `.xlsx` |

### 📥 Importação de Frequências

| Método | Rota                       | Descrição                               |
| :----- | :------------------------- | :-------------------------------------- |
| `POST` | `/importacoes/frequencias` | Importa frequências via arquivo `.xlsx` |

### 📥 Importação de Estágios

| Método | Rota                    | Descrição                            |
| :----- | :---------------------- | :----------------------------------- |
| `POST` | `/importacoes/estagios` | Importa estágios via arquivo `.xlsx` |

### 🔧 Manutenção

| Método   | Rota                      | Descrição                                                                                                                                                                                                                     |
| :------- | :------------------------ | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DELETE` | `/manutencao/cursos`      | Apaga todos os cursos sem matrículas vinculadas                                                                                                                                                                               |
| `DELETE` | `/manutencao/calendarios` | Apaga todos os calendários                                                                                                                                                                                                    |
| `DELETE` | `/manutencao/sistema`     | Reset TOTAL: apaga frequências, estágios, matrículas, estudantes, cursos e calendários em uma única transação — **exige a senha do admin logado** no corpo (`{ "senha": ... }`); usuários, sessões e convites são preservados |

### 🏥 Health Check

| Método | Rota      | Descrição                              |
| :----- | :-------- | :------------------------------------- |
| `GET`  | `/health` | Status da API, banco de dados e uptime |

### 📖 Documentação

| Método | Rota    | Descrição            |
| :----- | :------ | :------------------- |
| `GET`  | `/docs` | Scalar UI interativa |

---

## 🛡️ Tratamento de Erros

A API retorna respostas padronizadas para todos os erros:

```json
{
  "error": {
    "code": "ESTUDANTE_NOT_FOUND",
    "message": "Estudante não encontrado",
    "statusCode": 404,
    "details": null
  },
  "success": false
}
```

**Códigos de erro disponíveis:**

| Categoria         | Códigos                                                                                                                                                                  | Status HTTP |
| :---------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :---------- |
| ✅ Validação      | `VALIDATION_ERROR`, `IMPORTACAO_ARQUIVO_INVALIDO`, `IMPORTACAO_COLUNAS_INVALIDAS`                                                                                        | `400`       |
| 🔍 Não encontrado | `*_NOT_FOUND`, `NOT_FOUND`                                                                                                                                               | `404`       |
| ⚔️ Conflito       | `EMAIL_ALREADY_EXISTS`, `SEMESTRE_ALREADY_EXISTS`, `MATRICULA_CODIGO_CONFLICT`, `CURSO_NOME_MATRIZ_CONFLICT`, `CURSO_HAS_MATRICULAS`, `FREQUENCIA_MATRICULA_UC_CONFLICT` | `409`       |
| 📦 Arquivo grande | `IMPORTACAO_ARQUIVO_MUITO_GRANDE`                                                                                                                                        | `413`       |
| 🚦 Limite         | `RATE_LIMIT_EXCEEDED`                                                                                                                                                    | `429`       |
| 🔒 Indisponível   | `DATABASE_UNAVAILABLE`, `IMPORTACAO_CONCORRENTE`                                                                                                                         | `503`       |
| 🔧 Manutenção     | `MANUTENCAO_CURSOS_FAILED`, `MANUTENCAO_CALENDARIOS_FAILED`, `MANUTENCAO_RESET_SISTEMA_FAILED`                                                                           | `500`       |
| 💥 Genérico       | `INTERNAL_ERROR`, `*_NOT_CREATED`, `*_NOT_UPDATED`, `*_NOT_DELETED`, `IMPORTACAO_ARQUIVO_CORROMPIDO`                                                                     | `422`/`500` |

> 💡 Mensagens de erro de validação são **traduzidas automaticamente para português** com descrições amigáveis sobre qual campo está incorreto e por quê.

---

## 🏁 Primeiros Passos

### Pré-requisitos

- [Bun](https://bun.sh) ≥ 1.3.14
- [PostgreSQL](https://www.postgresql.org) rodando localmente ou remoto

### 1. Clone e instale

```bash
git clone https://github.com/cerelnv/same-api.git
cd same-api
bun install
```

### 2. Configure as variáveis de ambiente

```bash
cp .env.example .env
```

Edite o arquivo `.env` com suas configurações:

```env
# Segredo do Better Auth (mínimo 32 caracteres) — gere com: openssl rand -base64 32
BETTER_AUTH_SECRET=coloque_um_segredo_aleatorio_com_pelo_menos_32_caracteres

# Origens confiáveis do frontend (proteção CSRF), separadas por vírgula
BETTER_AUTH_TRUSTED_ORIGINS=http://localhost:3000

# URL pública da API (cookies e redirects do Better Auth)
BETTER_AUTH_URL=http://localhost:3001

# String de conexão com o banco de dados PostgreSQL
DATABASE_URL=postgresql://postgres:senha@localhost:5432/same

# Porta da aplicação (opcional, padrão: 3001)
PORT=3001

# Ambiente de execução (development, production, test)
NODE_ENV=development

# Tamanho máximo do arquivo de importação em MB (padrão: 50, máximo: 200)
MAX_FILE_SIZE_MB=50
```

#### 📋 Referência das variáveis

| Variável                      | Obrigatória | Padrão                  | Descrição                                                                                                               |
| ----------------------------- | ----------- | ----------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`                | ✅ Sim      | —                       | String de conexão com o PostgreSQL (`postgresql://usuario:senha@host:porta/banco`). A API **não sobe sem ela**          |
| `NODE_ENV`                    | ✅ Sim      | `development`           | Ambiente de execução: `development`, `production` ou `test`                                                             |
| `BETTER_AUTH_SECRET`          | ✅ Sim      | —                       | Segredo usado para assinar sessões e tokens (mínimo 32 caracteres). Gere com `bun run gerar:secret -- --env`            |
| `PORT`                        | ❌ Não      | `3001`                  | Porta em que a API escuta (validada em `src/env.ts`)                                                                    |
| `EXPOSE_NETWORK`              | ❌ Não      | `false`                 | `true` expõe a API para a rede (`0.0.0.0`); `false` a mantém só nesta máquina (`127.0.0.1`, via localhost ou 127.0.0.1) |
| `MAX_FILE_SIZE_MB`            | ❌ Não      | `50`                    | Limite máximo do arquivo de importação (1–200 MB)                                                                       |
| `BETTER_AUTH_URL`             | ❌ Não      | `http://localhost:3001` | URL pública da API, usada pelo Better Auth para cookies e redirects                                                     |
| `BETTER_AUTH_TRUSTED_ORIGINS` | ❌ Não      | `http://localhost:3000` | Origens do frontend permitidas (CSRF), separadas por vírgula                                                            |

#### 🏭 Comportamento em produção (PM2)

No deploy com PM2 (`ecosystem.config.js`), `PORT` (`8081`) e `NODE_ENV` (`production`) são **injetados pelo PM2** e sobrescrevem os valores do `.env`. As variáveis **manuais** que você precisa configurar à mão no servidor são:

- **`DATABASE_URL`** — obrigatória; ajuste para a string de conexão real do banco de produção;
- **`BETTER_AUTH_SECRET`** — obrigatória; gere um valor único e estável (não reutilize o do desenvolvimento);
- **`BETTER_AUTH_URL`** — URL pública de produção da API (usada nos cookies/redirects de autenticação);
- **`BETTER_AUTH_TRUSTED_ORIGINS`** — origem pública do frontend de produção;
- **`MAX_FILE_SIZE_MB`** — aumente se for importar planilhas grandes (o padrão é 50 MB; o máximo aceito é 200 MB);
- **`EXPOSE_NETWORK`** — `false` (padrão) mantém a API acessível apenas nesta máquina; `true` a expõe na rede.

> ℹ️ O Bun lê o `.env` automaticamente, mas **não sobrescreve** variáveis já definidas no ambiente — por isso a injeção do PM2 vence o `.env`.

### 3. Inicie o banco de dados

> ⚠️ **Escolha UM dos métodos abaixo e mantenha-o.** Não misture `push` com `generate`/`migrate` no mesmo projeto, pois isso pode gerar inconsistências no histórico de migrações.

#### Opção A — Push (recomendado para desenvolvimento rápido)

Envia o schema diretamente para o banco sem criar arquivos de migração:

```bash
bun run db:push
```

#### Opção B — Migrations (recomendado para times e produção)

Gera arquivos de migração versionados e os aplica:

```bash
# Gera os arquivos de migração
bun run db:generate

# Aplica as migrações no banco
bun run db:migrate
```

#### (Opcional) Popule o banco com dados de exemplo

```bash
bun run db:seed
```

> 💡 **Dica:** Se estiver começando o projeto do zero, use `push` para agilizar. Conforme o projeto evolui e você precisa de rastreabilidade, migre para `generate` + `migrate`.

### 4. Inicie o servidor

```bash
# Modo desenvolvimento (com hot reload)
bun run dev

# Modo produção (comando único)
bun run start
```

Acesse: **<http://localhost:3001>**

### 5. Produção com PM2 (gerenciamento de processos)

Para ambientes de produção reais, utilize o **PM2** para manter a aplicação sempre online com restart automático, logs e monitoramento.

#### 🚀 Script automático de deploy (recomendado)

O **`pm2-setup`** é um script interativo que faz tudo em um comando:

```bash
bash scripts/pm2-setup.sh
```

**O que ele verifica:**

| Ferramenta         | Obrigatória | Se faltar                                          |
| :----------------- | :---------- | :------------------------------------------------- |
| **Git**            | ✅          | Mostra link para download e comando brew/apt       |
| **Bun** ≥ 1.3.14   | ✅          | Mostra link para instalação, comando curl          |
| **PM2** 7+         | ✅          | Instala automaticamente via npm                    |
| **PostgreSQL CLI** | ❌          | Avisa que é opcional, mostra comando para instalar |
| **Node.js**        | ❌          | Aviso informativo (npm do PM2 pode precisar)       |

**Validações adicionais:**

- Verifica se o `.env` existe com `DATABASE_URL` válida
- Detecta valores placeholder (`senha`, `CHANGE_ME`)
- Testa conexão com o PostgreSQL via `pg_isready`
- Cria diretório `logs/`
- Executa `bun install`, `bun run db:push` (monta o schema no banco), `bun run build`
- Inicia no PM2 e salva o dump
- Faz health check via HTTP ao final
- Mostra resumo com URLs e comandos úteis

#### Passo a passo manual — setup

```bash
# 1. Instale o PM2 globalmente (se não tiver)
npm install -g pm2

# 2. Faça o build de produção
bun run build

# 3. Inicie no PM2
pm2 start ecosystem.config.js

# 4. Salve a lista de processos para restart automático
pm2 save
```

> 💡 **Dica:** Para restart automático ao ligar o servidor:
>
> - **Linux/Mac:** execute `pm2 startup` e siga as instruções geradas
> - **Windows:** veja o guia completo abaixo

### 🪟 Guia completo — PM2 iniciar junto com o Windows

Após o deploy inicial (`bash scripts/pm2-setup.sh`), siga estes passos para que o PM2 inicie automaticamente ao ligar o computador.

#### 📌 Pré-requisito: verifique o PATH do PM2

Antes de escolher qualquer opção, confirme que o PM2 está acessível pelo terminal:

```bash
where pm2
```

Deve retornar algo como:

```plaintext
C:\Users\SEU_USUARIO\AppData\Roaming\npm\pm2
C:\Users\SEU_USUARIO\AppData\Roaming\npm\pm2.cmd
```

Se não aparecer, reinstale globalmente:

```bash
npm install -g pm2
```

Depois feche e reabra o terminal e teste novamente.

---

#### Opção 1 — Atalho na pasta de Inicialização (recomendada)

Essa é a opção mais simples e confiável — funciona no contexto do **seu usuário**, então encontra o dump do PM2 sem problemas.

**Passo 1 — Salve a lista de processos no PM2**

```bash
pm2 save
```

Isso gera o arquivo `dump.pm2` em `%USERPROFILE%\.pm2\dump.pm2` com a lista de processos que serão restaurados.

**Passo 2 — Abra a pasta de Inicialização**

Pressione `Win + R`, digite `shell:startup` e pressione Enter. A pasta será algo como:

```plaintext
C:\Users\SEU_USUARIO\AppData\Roaming\Microsoft\Windows\Start Menu\Programs\Startup
```

**Passo 3 — Crie o arquivo de inicialização**

Dentro dessa pasta, crie um arquivo chamado `pm2-start.bat` com o seguinte conteúdo:

```batch
@echo off
pm2 resurrect
```

> 💡 **Como criar:** Abra o Bloco de Notas, cole o conteúdo acima, vá em Arquivo → Salvar como, escolha "Todos os arquivos" e salve como `pm2-start.bat` na pasta de Inicialização.

**Passo 4 — Teste**

Faça logoff/logon ou reinicie o Windows. O PM2 deve restaurar automaticamente o processo. Verifique:

```bash
pm2 status
```

---

#### Opção 2 — Tarefa agendada (para servidores)

Essa opção funciona mesmo sem ninguém fazer login no Windows — ideal para servidores dedicados.

> ⚠️ **Atenção:** A tarefa roda como usuário `SYSTEM`, que tem um perfil diferente do seu. O dump do PM2 precisa estar acessível para esse usuário. Siga os passos com cuidado.

**Passo 1 — Salve o dump (já como SYSTEM)**

Abra o **PowerShell como Administrador** e execute:

```powershell
# Salva o dump como SYSTEM para garantir que a tarefa o encontre
psexec -i -s pm2 save
```

> Se não tiver `psexec`, faça manualmente como **Administrador**:
>
> ```cmd
> :: 1. Salve o dump como seu usuário (cmd normal)
> pm2 save
>
> :: 2. Crie o diretório .pm2 no perfil do SYSTEM (cmd como Administrador)
> mkdir "C:\Windows\System32\config\systemprofile\.pm2" 2>nul
>
> :: 3. Copie o dump do seu perfil para o perfil do SYSTEM
> copy "%USERPROFILE%\.pm2\dump.pm2" "C:\Windows\System32\config\systemprofile\.pm2\dump.pm2"
> ```

**Passo 2 — Crie a tarefa**

Ainda no **PowerShell como Administrador**, execute:

```powershell
$action = New-ScheduledTaskAction -Execute "cmd.exe" -Argument "/c pm2 resurrect"
$trigger = New-ScheduledTaskTrigger -AtStartup
$principal = New-ScheduledTaskPrincipal -UserId "SYSTEM" -LogonType ServiceAccount -RunLevel Highest
Register-ScheduledTask -TaskName "PM2-Resurrect" -Action $action -Trigger $trigger -Principal $principal -Description "Restaura processos do PM2 na inicialização do Windows"
```

**Passo 3 — Verifique e teste**

```powershell
Get-ScheduledTask -TaskName "PM2-Resurrect" | Format-List
```

Reinicie o Windows. O PM2 deve restaurar o processo automaticamente.

---

#### Opção 3 — Usar `pm2 startup` (automático)

O PM2 tem um comando nativo que instala um serviço Windows automaticamente:

```bash
pm2 startup
```

> ⚠️ **Requer Administrador.** Esse comando abre um instalador de serviço Windows — pode abrir uma janela MSI ou solicitar permissão do UAC. Siga as instruções exibidas no terminal.

Após concluir, teste com:

```bash
pm2 status
```

---

#### 🔍 Como verificar se funcionou

Após reiniciar o computador (ou fazer logoff/logon):

```bash
# Lista os processos ativos do PM2
pm2 status

# Verifica se a API está respondendo
curl http://localhost:3001/health
# Ou abra http://localhost:3001/health no navegador
```

Se o status mostrar o processo `same-api` como `online` e o health check retornar `OK`, a configuração está funcionando. ✅

---

## 🔄 PM2 — Gerenciamento de Processos

A aplicação inclui configuração pronta para o **PM2 7.0+**, um gerenciador de processos para produção com:

| Recurso              | Configuração                                        |
| :------------------- | :-------------------------------------------------- |
| 🔄 Auto-restart      | Reinicia automaticamente se cair                    |
| 🧠 Limite de memória | Reinicia se exceder **500 MB**                      |
| 📝 Logs rotacionados | `logs/err.log`, `logs/out.log`, `logs/combined.log` |
| ⏱️ Timeout graceful  | Aguarda **10s** para conexão, **5s** para desligar  |
| 🔄 Tentativas        | Até **10 tentativas** com **5s** de intervalo       |

### Comandos PM2

```bash
# Gerenciamento básico
bun run pm2:start        # Build + iniciar no PM2
bun run pm2:stop         # Parar a aplicação
bun run pm2:restart      # Build + reiniciar
bun run pm2:delete       # Remover do PM2
bun run pm2:status       # Status dos processos

# Logs e monitoramento
bun run pm2:logs         # Logs em tempo real
bun run pm2:monit        # Monitoramento via terminal

# Persistência
bun run pm2:save         # Salvar lista de processos
bun run pm2:startup      # Configurar restart no boot

# Setup completo
bash scripts/pm2-setup.sh
```

### Fluxo de atualização em produção

> ⚡ A SAME API utiliza **`drizzle-kit push`** para sincronizar o schema — sem necessidade de gerar ou aplicar arquivos de migração manualmente.

#### 🔄 Script automático de atualização (recomendado)

O **`update`** automatiza o fluxo completo de atualização em produção:

```bash
bash scripts/update.sh

# Ou via npm:
bun run pm2:update
```

**O que ele faz:**

| Etapa                           | Descrição                                                                    |
| :------------------------------ | :--------------------------------------------------------------------------- |
| 1. 🔧 **Verificar ferramentas** | Git, Bun e PM2 — mostra exatamente o que falta e como instalar               |
| 2. 📥 **git pull**              | Verifica mudanças não commitadas antes de prosseguir; mostra últimos commits |
| 3. 📝 **Verificar .env**        | Confirma que `.env` existe com `DATABASE_URL` configurada                    |
| 4. 📦 **bun install**           | Atualiza dependências                                                        |
| 5. 🗄️ **drizzle-kit push**      | Sincroniza schema com o banco                                                |
| 6. 🏗️ **bun run build**         | Compila produção (testes + typecheck + lint)                                 |
| 7. 🔄 **pm2 restart**           | Se estava rodando, reinicia; senão, inicia                                   |
| 8. 🩺 **Health check**          | Aguarda app iniciar e verifica `/health`                                     |

#### Passo a passo manual — atualização

```bash
# 1. Atualizar o código
git pull

# 2. Instalar novas dependências (se houver)
bun install

# 3. Sincronizar schema do banco com Drizzle Push
bun run db:push

# 4. Build + restart
bun run pm2:restart
```

---

## 📖 Documentação Interativa

Com o servidor rodando, acesse:

- **Scalar UI:** [`http://localhost:3001/docs`](http://localhost:3001/docs)
- **Health Check:** [`http://localhost:3001/health`](http://localhost:3001/health)

A rota `/docs` (e `/docs/json`) fica **desabilitada quando `NODE_ENV=production`** — o plugin `@elysiajs/openapi` não é montado e a rota responde `404`, para não expor o mapa da API publicamente.

---

## 🔧 Scripts Disponíveis

| Script                      | Descrição                                                   |
| :-------------------------- | :---------------------------------------------------------- |
| `bun run dev`               | 🚀 Inicia servidor em desenvolvimento com hot reload        |
| `bun run build`             | 📦 Compila para produção (minificado)                       |
| `bun run start`             | 🏁 Build + executa em produção                              |
| `bun run compile`           | 🧩 Compila em binário nativo com Bun                        |
| `bun test`                  | 🧪 Executa todos os testes                                  |
| `bun run coverage`          | 📊 Relatório de cobertura de testes                         |
| `bun run db:push`           | 📤 Push do schema para o banco                              |
| `bun run db:generate`       | 📝 Gera migrações                                           |
| `bun run db:migrate`        | ▶️ Aplica migrações                                         |
| `bun run db:studio`         | 🖥️ Abre Drizzle Studio (GUI do banco)                       |
| `bun run db:seed`           | 🌱 Popula banco com dados de exemplo                        |
| `bun run gerar:matriculas`  | 📋 Gera planilha XLSX para testar importação de matrículas  |
| `bun run gerar:frequencias` | 📊 Gera planilha XLSX para testar importação de frequências |
| `bun run gerar:estagios`    | 🧑‍💼 Gera planilha XLSX para testar importação de estágios    |
| `bun run lint`              | 🔍 Verifica código com ESLint                               |
| `bun run lint:fix`          | 🔧 Corrige problemas automaticamente                        |
| `bun run format`            | ✨ Formata código com Prettier                              |
| `bun run format:check`      | ✅ Verifica formatação                                      |
| `bun run check`             | 🏅 Verificação completa (TS + lint + format + testes)       |
| `bun run fix`               | 🛠️ Formata + corrige lint                                   |
| `bun run clean`             | 🧹 Limpa `dist/`, `logs/`, `temp/` e arquivos XLSX gerados  |
| `bun run pm2:start`         | 📦 Build + inicia no PM2                                    |
| `bun run pm2:stop`          | ⏹️ Para a aplicação no PM2                                  |
| `bun run pm2:restart`       | 🔄 Build + reinicia no PM2                                  |
| `bun run pm2:delete`        | 🗑️ Remove a aplicação do PM2                                |
| `bun run pm2:status`        | 📊 Status dos processos                                     |
| `bun run pm2:logs`          | 📋 Logs em tempo real                                       |
| `bun run pm2:monit`         | 🖥️ Monitoramento interativo                                 |
| `bun run pm2:save`          | 💾 Salva lista de processos                                 |
| `bun run pm2:startup`       | 🚀 Configura restart automático ao ligar o servidor         |
| `bun run pm2:setup`         | 🚀 Deploy: verifica ferramentas, .env, build e start no PM2 |
| `bun run pm2:update`        | 🔄 Atualização: git pull + deps + db:push + build + restart |
| `bun run pm2:uninstall`     | 🗑️ Remove app do PM2, limpa logs, build e artefatos         |

---

## 🗄️ Modelo de Dados

```mermaid
erDiagram
    ESTUDANTE ||--o{ MATRICULA : possui
    CURSO ||--o{ MATRICULA : oferece
    MATRICULA ||--o{ FREQUENCIA : registra
    ESTUDANTE ||--o{ FREQUENCIA : tem
    CURSO ||--o{ FREQUENCIA : contem

    ESTUDANTE {
        uuid id PK
        varchar nome "Nome completo (maiúsculas)"
        varchar nome_social "Nome social (opcional)"
        varchar email "Email único"
        varchar celular "Celular (opcional)"
        timestamp created_at
        timestamp updated_at
    }

    CURSO {
        uuid id PK
        varchar nome "Nome do curso"
        integer matriz_vinculo "Matriz de vínculo"
        smallint prazo_integralizacao_semestres "Prazo normal"
        smallint prazo_limite_integralizacao_semestres "Prazo máximo"
        timestamp created_at
        timestamp updated_at
    }

    CALENDARIO {
        uuid id PK
        varchar semestre "Ex: 2026/1"
        date data_inicio
        date data_fim
        timestamp created_at
        timestamp updated_at
    }

    MATRICULA {
        uuid id PK
        varchar codigo_matricula "Código único"
        uuid estudante_id FK
        uuid curso_id FK
        varchar periodo_entrada "Ex: 2026/1"
        smallint periodo_atual
        varchar situacao "Em curso | Trancado | ..."
        date data_ingresso
        date data_provavel_conclusao
        decimal integralizacao_porcentagem_disciplinas
        varchar estagio "Situação do estágio (texto livre)"
        varchar tcc "Situação do TCC (texto livre)"
        varchar atividade_complementar "Situação das atividades (texto livre)"
        timestamp ultima_modificacao_status
        timestamp created_at
        timestamp updated_at
    }

    FREQUENCIA {
        uuid id PK
        uuid estudante_id FK
        uuid matricula_id FK
        uuid curso_id FK
        varchar unidade_curricular "Disciplina cursada"
        varchar situacao_uc "Em curso | Aprovado por Nota"
        integer faltas "Quantidade de faltas"
        integer aulas_periodo "Total de aulas no período"
        decimal percentual_faltas_no_periodo "% faltas no período (opcional)"
        integer quantidade_aulas "Total de aulas acumulado (opcional)"
        decimal percentual_faltas_total "% faltas total (opcional)"
        varchar classe "Turma (opcional)"
        varchar professor "Nome do professor"
        varchar email_institucional "Email institucional (opcional)"
        timestamp created_at
        timestamp updated_at
    }

    ESTAGIO {
        uuid id PK
        integer codigo_externo "ID externo único do relatório"
        varchar estudante_nome "Snapshot do nome no relatório"
        varchar curso_codigo "Snapshot do código do curso"
        varchar curso_nome "Snapshot do nome do curso"
        varchar orientador "Snapshot do orientador"
        varchar convenio "Convênio (opcional)"
        varchar tipo "Obrigatório | Não Obrigatório"
        date data_inicio
        date data_previsao_encerramento "Opcional"
        date data_fechamento "Opcional"
        boolean plano_atividades "Lançamento do plano (Sim/Não)"
        varchar situacao "Padrão: Iniciado"
        integer carga_horaria "Carga horária (opcional)"
        timestamp created_at
        timestamp updated_at
    }
```

> ℹ️ A tabela `estagio` é um **snapshot autônomo** do relatório de estágios —
> não possui FKs; a regra de unicidade é o `codigo_externo`.

### 🔑 Índices Únicos

- `estudante.email` — Email único por estudante
- `frequencia(matricula_id + unidade_curricular)` — Cada matrícula só pode ter uma frequência por unidade curricular
- `estagio.codigo_externo` — ID externo único do relatório de origem
- `curso(nome + matriz_vinculo)` — Combinação única de nome e matriz
- `calendario.semestre` — Semestre único (ex: "2026/1")
- `matricula.codigo_matricula` — Código único de matrícula
- `matricula(estudante_id + curso_id)` — Cada estudante só pode ter uma matrícula por curso

---

## 📥 Fluxo de Importação

O sistema possui três módulos de importação via XLSX. Os de **matrículas e frequências dependem um do outro**; o de **estágios é autônomo**:

```mermaid
flowchart LR
    subgraph PREPARACAO["Pré-requisitos"]
        A["🔧 bun run db:seed<br>Popula curso + estudante"]
    end

    subgraph MATRICULA["Importação de Matrículas"]
        B["📋 gerar:matriculas<br>Gera XLSX de matrículas"]
        C["📥 POST /importacoes/matriculas<br>Processa o arquivo"]
        D["🗑️ Deleta frequências<br>🗑️ Deleta matrículas<br>🗑️ Deleta estudantes<br>🆕 Cria estudantes + matrículas"]
    end

    subgraph FREQUENCIA["Importação de Frequências"]
        E["📊 gerar:frequencias<br>Gera XLSX de frequências"]
        F["📥 POST /importacoes/frequencias<br>Processa o arquivo"]
        G["🗑️ Deleta frequências anteriores<br>🔍 Busca matrícula pelo código<br>🆕 Cria frequências"]
    end

    subgraph ESTAGIO["Importação de Estágios"]
        H["🧑‍💼 gerar:estagios<br>Gera XLSX de estágios"]
        I["📥 POST /importacoes/estagios<br>Processa o arquivo"]
        J["🗑️ Deleta estágios anteriores<br>🆕 Cria estágios (snapshot autônomo)"]
    end

    A -->|cria cursos e estudantes| B
    B --> C
    C --> D
    D -->|estudantes + matrículas criadas| E
    E --> F
    F --> G

    H --> I
    I --> J
```

### 🔗 Dependência entre os módulos

| Módulo             | Precisa existir no banco            | Cria no banco                   |
| :----------------- | :---------------------------------- | :------------------------------ |
| Importação         | Cursos + Estudantes + Matrículas    | Cursos, Estudantes e Matrículas |
| de Matrículas      | (cria tudo do zero)                 | (apaga e recria tudo)           |
| **Importação**     | **Matrículas existentes** (o código | **Frequências** (adiciona)      |
| **de Frequências** | fornece estudante + curso)          | (apaga frequências anteriores)  |
| **Importação**     | Nenhum — snapshot autônomo          | **Estágios** (apaga e recria)   |
| **de Estágios**    | do relatório                        |                                 |

> ⚠️ **A importação de frequências NÃO cria estudantes, cursos ou matrículas.**
> Ela resolve a **matrícula pelo código** — o código é a fonte da verdade do
> vínculo estudante + curso. Se a matrícula não existir, a linha é registrada
> como erro e a importação continua.

### 🧪 Fluxo de teste completo

```bash
# 1. Popula o banco com dados de exemplo (cursos, estudantes, matrículas)
bun run db:seed

# 2. Gera uma planilha de matrículas e importa (opcional — substitui os dados do seed)
bun run gerar:matriculas -- 500
# (enviar o arquivo via POST /importacoes/matriculas)

# 3. Gera uma planilha de frequências com base nos estudantes existentes
bun run gerar:frequencias -- 500
# (enviar o arquivo via POST /importacoes/frequencias)

# 4. Gera uma planilha de estágios no formato do estagio.xlsx real (opcional)
bun run gerar:estagios -- 500
# (enviar o arquivo via POST /importacoes/estagios)
```

### 🧠 Regras de negócio durante a importação

**Importação de matrículas:**

1. 🔥 Apaga **todos** os registros de frequências, matrículas e estudantes
2. ✅ Preserva cursos e calendários (não são apagados)
3. ➕ Cria novos estudantes e matrículas a partir do XLSX
4. 📋 Resposta da importação inclui resumo (contagens) e erros de linha (se houver)

**Importação de frequências:**

1. 🔥 Apaga **todas** as frequências anteriores (substituição completa)
2. 🔍 Para cada linha, resolve a **matrícula pelo código** — o código é a fonte da verdade do vínculo estudante + curso (os nomes do arquivo não são consultados)
3. ❌ Se a matrícula não for encontrada pelo código → erro de linha (importação continua)
4. ❌ Se a combinação matrícula+UC já existir → erro de duplicata (importação continua)
5. ✅ Se todas as referências forem válidas → cria o registro de frequência
6. 📋 Resposta da importação inclui resumo (contagens) e erros de linha (se houver)

**Importação de estágios:**

1. ✅ Valida que o arquivo contém as **colunas exatas** do modelo `estagios.xlsx` (colunas desconhecidas são rejeitadas)
2. 🔥 Apaga **todos** os estágios anteriores (substituição completa)
3. 🔑 O `id` do relatório é a chave de negócio do estágio e é armazenado como `codigo_externo` (único)
4. ❗ Mesmo `id` repetido dentro da própria planilha → erro de linha (importação continua)
5. 📦 As colunas "Campus", "Situ. Curso" e "Ações" são aceitas, mas **não são persistidas** (artefatos da origem)
6. 📋 Resposta da importação inclui resumo (contagens) e erros de linha (se houver)

### 🔒 Concorrência entre importações

As três importações (**matrículas**, **frequências** e **estágios**) compartilham um **lock global** — apenas **uma importação por vez** em todo o sistema, independentemente do módulo.

- Enquanto uma importação estiver em andamento, uma nova requisição de qualquer um dos três módulos recebe `503 IMPORTACAO_CONCORRENTE`
- Durante o processamento, as rotas de CRUD também respondem `503` (db-guard); `/health` e `/docs` permanecem liberados
- O lock é **em memória (por processo)** — o PM2 roda com instância única, então vale como garantia global; para múltiplas instâncias seria necessário um lock distribuído (ex.: advisory lock do PostgreSQL)

---

## 🐞 Troubleshooting — Erros Comuns da Importação

### 📋 Erros de estrutura do XLSX (abortam a importação)

| Erro                                                                        | Causa                                    | Solução                                                       |
| :-------------------------------------------------------------------------- | :--------------------------------------- | :------------------------------------------------------------ |
| `IMPORTACAO_ARQUIVO_INVALIDO` — "Nenhum arquivo foi enviado"                | Request sem o campo `file` no FormData   | Enviar o campo `file` com o `.xlsx`                           |
| `IMPORTACAO_ARQUIVO_INVALIDO` — "Content-Type deve ser multipart/form-data" | Header `Content-Type` incorreto          | Usar `multipart/form-data` no upload                          |
| `IMPORTACAO_ARQUIVO_INVALIDO` — "Apenas arquivos .xlsx são aceitos"         | Extensão diferente de `.xlsx`            | Salvar/exportar como `.xlsx`                                  |
| `IMPORTACAO_ARQUIVO_INVALIDO` — "Planilha está vazia"                       | XLSX sem dados                           | Verificar se a planilha tem linhas                            |
| `IMPORTACAO_COLUNAS_INVALIDAS` — Estrutura inválida                         | Cabeçalho com colunas faltando ou extras | Conferir se **todas as colunas obrigatórias** estão presentes |
| `IMPORTACAO_ARQUIVO_MUITO_GRANDE` — Excede o tamanho máximo                 | Arquivo > 50MB (padrão)                  | Aumentar `MAX_FILE_SIZE_MB` no `.env` ou reduzir o arquivo    |
| `IMPORTACAO_CONCORRENTE` — Já existe importação em andamento                | Duas requisições simultâneas             | Aguardar a importação atual terminar                          |
| `IMPORTACAO_ARQUIVO_CORROMPIDO` — Erro ao ler/parsear                       | XLSX corrompido ou formato inválido      | Regenerar o arquivo no Excel/Google Sheets                    |

### 📋 Erros de linha (não abortam — retornados na resposta da importação)

#### Na importação de **matrículas**

| Mensagem na resposta                           | Causa provável                      | Solução                                                 |
| :--------------------------------------------- | :---------------------------------- | :------------------------------------------------------ |
| "Nome do estudante é obrigatório"              | Célula `nome_estudante` vazia       | Preencher o nome do estudante                           |
| "Email institucional inválido"                 | Email sem `@` ou vazio              | Corrigir o email na planilha                            |
| "Matrícula (código) é obrigatório"             | Código de matrícula vazio           | Preencher `matricula`                                   |
| "Data de ingresso inválida ou vazia"           | Data sem formato reconhecido        | Usar formato `YYYY-MM-DD` ou `DD/MM/YYYY`               |
| "Período de entrada é obrigatório"             | `periodo_entrada` vazio             | Preencher (ex: `2026/1`)                                |
| "Porcentagem de integralização inválida"       | Valor fora de 0-100 ou não numérico | Usar número entre 0 e 100 (aceita vírgula como decimal) |
| "Período atual inválido"                       | Número < 1 ou não numérico          | Informar o período atual do estudante (≥ 1)             |
| "Nome do curso ou matriz de vínculo inválidos" | Curso vazio ou matriz = 0           | Preencher `curso` e `matriz_de_vinculo`                 |

#### Na importação de **frequências**

| Mensagem na resposta                                       | Causa provável                    | Solução                                      |
| :--------------------------------------------------------- | :-------------------------------- | :------------------------------------------- |
| "Unidade curricular é obrigatória"                         | Célula `unidade_curricular` vazia | Preencher a disciplina                       |
| "Professor é obrigatório"                                  | Célula `professor` vazia          | Preencher o nome do professor                |
| "Faltas deve ser um número inteiro não negativo"           | Faltas negativas ou texto         | Usar número inteiro ≥ 0                      |
| "Aulas do período deve ser > 0"                            | Aulas = 0, vazio ou texto         | Preencher total de aulas do período          |
| "Percentual de faltas no período deve estar entre 0 e 100" | Valor < 0% ou > 100%              | Corrigir o percentual                        |
| "Percentual de faltas total deve estar entre 0 e 100"      | Valor < 0% ou > 100%              | Corrigir o percentual                        |
| "Email institucional inválido"                             | Email sem `@`                     | Corrigir o email                             |
| "Código de matrícula é obrigatório"                        | Célula `matricula` vazia          | Preencher o código de matrícula              |
| "Matrícula não encontrada: \"CODIGO\""                     | Código de matrícula não existe    | Verificar se a matrícula foi importada antes |
| "Frequência já cadastrada para matrícula + UC"             | Duplicata de mat+UC               | A linha será ignorada (importação continua)  |

### 🧪 Como interpretar a resposta da importação

A resposta do `POST /importacoes/matriculas` ou `POST /importacoes/frequencias` inclui o resumo e os erros de linha:

```json
{
  "success": true,
  "message": "Importação de matrículas concluída.",
  "data": {
    "filename": "matriculas.xlsx",
    "status": "success",
    "totalRows": 1000,
    "processedRows": 1000,
    "successRows": 950,
    "durationMs": 12345,
    "errors": [
      {
        "rowNumber": 15,
        "studentName": "ANA CLARA SANTOS",
        "error": "Email institucional inválido: \"email-sem-arroba\"",
        "registration": "2026.1.0015"
      }
    ]
  }
}
```

> 💡 As importações usam a estratégia de **substituição completa** — os dados antigos são apagados e recriados. Por isso, nenhum histórico é persistido: o resultado (contagens e erros de linha) é retornado apenas na resposta da requisição.

---

## 🚦 Rate Limiting

A API implementa rate limiting por IP, método HTTP e rota:

| Método       | Rotas                | Limite    | Janela   |
| :----------- | :------------------- | :-------- | :------- |
| `GET`        | `/health`            | 200 req   | 1 minuto |
| `GET`        | `/calendario*`       | 100 req   | 1 minuto |
| `GET`        | `/curso*`            | 100 req   | 1 minuto |
| `GET`        | `/estagio*`          | 100 req   | 1 minuto |
| `GET`        | `/estudante*`        | 100 req   | 1 minuto |
| `GET`        | `/matricula*`        | 100 req   | 1 minuto |
| `GET`        | Demais rotas         | 100 req   | 1 minuto |
| `POST`       | Criação de registros | 20–30 req | 1 minuto |
| `POST`       | `/importacoes/*`     | 100 req   | 1 minuto |
| `PUT/DELETE` | Atualização/exclusão | 20 req    | 1 minuto |
| `DELETE`     | `/manutencao*`       | 5 req     | 1 minuto |

---

## 🌱 Dados de Seed

O seed gera dados realistas brasileiros usando o locale `pt_BR` do Faker.js, incluindo:

- **Calendários:** 4 anos de períodos letivos (2024–2027)
- **Cursos:** 12 cursos variados (Computação, Direito, Medicina, Pedagogia, etc.)
- **Estudantes:** Nomes brasileiros com curadoria manual + geração automática
- **Matrículas em risco de jubilamento:** Cenários realistas de estudantes que ultrapassaram o prazo de integralização com menos de 50% de disciplinas concluídas
- **Frequências:** Registros de faltas para uma amostra das matrículas, com múltiplas UCs por estudante
- **Emails e telefones:** Formatação brasileira autêntica

```bash
# Execute o seed (apenas em development/test)
bun run db:seed
```

> ⚠️ **Protegido contra produção:** O seed bloqueia automaticamente se `NODE_ENV=production`

---

## 🧪 Testes

```bash
# Executa todos os testes
bun test

# Com cobertura
bun run coverage

# Relatório LCOV (para integração com IDE)
bun run coverage:lcov
```

O projeto utiliza o **test runner nativo do Bun**, com testes organizados por módulo:

```plaintext
src/modules/{modulo}/__tests__/
├── service.test.ts      # Testes do serviço (mock de repositório)
├── service-di.test.ts   # Testes de injeção de dependência
├── mappers.test.ts      # Testes de mapeamento
├── errors.test.ts       # Testes de classes de erro
└── catch.test.ts        # Testes de exceções capturadas
```

**Módulos com testes:** `calendario`, `convite`, `curso`, `estagio`, `estudante`, `frequencia`, `health`, `importacao-estagio`, `importacao-frequencia`, `importacao-matricula`, `manutencao`, `matricula`, `usuario` + `constants`, `plugins`, `utils`, `validation` e `env` (raiz).

---

## ✅ Verificação de Qualidade

```bash
# Verificação completa (recomendado antes de commits)
bun run check

# Ou execute individualmente:
bun run check:ts         # TypeScript type check
bun run lint:ci          # ESLint com zero warnings
bun run format:check     # Prettier check
```

---

## 🔒 Contribuição

Este é um projeto de **acesso restrito** — as contribuições são feitas exclusivamente por convite para colaboradores autorizados.

Se você foi convidado a contribuir:

1. Aceite o convite recebido
2. Clone o repositório: `git clone https://github.com/cerelnv/same-api.git`
3. Faça o checkout para a branch de desenvolvimento: `git checkout development`
4. Commit suas mudanças seguindo [Conventional Commits](https://www.conventionalcommits.org/)
5. Faça push dos commits para a branch de desenvolvimento

> 📝 Caso não tenha recebido um convite, mas tenha interesse no projeto, entre em contato com a equipe mantenedora.

---

<div align="center">

### 💙 Feito para gestão acadêmica

[⬆ Voltar ao topo](#-same-api)

</div>
