<div align="center">

# 🎓 SAME API

**Sistema de Acompanhamento e Monitoramento Estudantil**

[![Bun](https://img.shields.io/badge/Bun-≥1.3.14-%23F9F9F9?logo=bun&style=for-the-badge)](https://bun.sh)
[![Elysia](https://img.shields.io/badge/Elysia-1.4-%23DF6B3D?style=for-the-badge)](https://elysiajs.com)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-%233178C6?logo=typescript&style=for-the-badge)](https://www.typescriptlang.org)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Drizzle-%234169E1?logo=postgresql&style=for-the-badge)](https://orm.drizzle.team)
[![OpenAPI](https://img.shields.io/badge/OpenAPI-3.1-%236BA539?logo=openapi&style=for-the-badge)](https://swagger.io)

<hr />

**Uma API REST moderna e performática para gestão acadêmica** — construída com Bun + Elysia, TypeScript strict e PostgreSQL, oferecendo CRUD completo de estudantes, cursos, matrículas e calendários acadêmicos, com importação em lote via planilhas XLSX.

</div>

---

## ✨ Funcionalidades

<details open>
<summary><strong>📋 Módulos Principais</strong></summary>
<br />

| Módulo              | Descrição                                                           | Rotas                                                     |
| :------------------ | :------------------------------------------------------------------ | :-------------------------------------------------------- |
| **👤 Estudantes**   | Gestão completa de alunos com email único, nome social e celular    | `GET/POST /estudantes` `GET/PUT/DELETE /estudantes/:id`   |
| **📚 Cursos**       | Cadastro de cursos com matriz curricular e prazos de integralização | `GET/POST /cursos` `GET/PUT/DELETE /cursos/:id`           |
| **📝 Matrículas**   | Vínculo estudante-curso com acompanhamento de progresso acadêmico   | `GET/POST /matriculas` `GET/PUT/DELETE /matriculas/:id`   |
| **📅 Calendário**   | Períodos letivos com data de início/fim por semestre                | `GET/POST /calendarios` `GET/PUT/DELETE /calendarios/:id` |
| **📥 Importação**   | Importação em lote de matrículas via arquivo `.xlsx`                | `POST /importacoes/matriculas`                            |
| **🏥 Health Check** | Monitoramento de saúde da API, banco e processamento                | `GET /health`                                             |
| **📖 Documentação** | Swagger UI interativa gerada automaticamente                        | `GET /docs`                                               |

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
| 📊 **Docs**                | [@elysiajs/openapi](https://github.com/elysiajs/elysia-openapi)                                                   | Documentação OpenAPI 3.1 automática com Swagger UI                      |
| 📋 **Planilhas**           | [xlsx](https://github.com/SheetJS/sheetjs)                                                                        | Leitura e processamento de arquivos `.xlsx`                             |
| 🧪 **Seed**                | [@faker-js/faker](https://fakerjs.dev) (pt_BR)                                                                    | Geração de dados realistas brasileiros                                  |
| ✅ **Qualidade**           | [ESLint](https://eslint.org) + [Prettier](https://prettier.io)                                                    | Código consistente e sem erros                                          |
| 🔐 **IDs**                 | [UUID v7](https://github.com/uuidjs/uuid)                                                                         | Identificadores únicos ordenáveis por tempo                             |
| 🔄 **Gestão de Processos** | [PM2](https://pm2.io) 7.0                                                                                         | Gerenciamento de processos em produção com auto-restart e logs          |

</div>

---

## 🏗️ Arquitetura do Projeto

```plaintext
same-api/
├── src/
│   ├── constants/          # Rotas e tags da API
│   ├── database/           # Schema Drizzle, cliente PostgreSQL e seed
│   ├── errors/             # Error codes, HTTP status codes e AppError
│   ├── modules/            # Módulos de negócio (DDD-like)
│   │   ├── estudante/      #   👤 CRUD de estudantes
│   │   ├── curso/          #   📚 CRUD de cursos
│   │   ├── matricula/      #   📝 CRUD de matrículas
│   │   ├── calendario/     #   📅 CRUD de calendários
│   │   ├── importacao-matricula/  # 📥 Importação XLSX
│   │   └── health/         #   🏥 Health check
│   ├── plugins/            # Plugins Elysia (rate-limit, DB guard, error handler)
│   ├── validation/         # Schemas Drizzle-TypeBox, sanitize, validadores
│   └── utils/              # Utilitários (check-package-manager)
├── scripts/                # Scripts auxiliares
│   ├── check-package-manager.js  # Verificação do gerenciador de pacotes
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
    ├── service.test.ts
    ├── mappers.test.ts
    └── errors.test.ts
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

### 🏥 Health Check

| Método | Rota      | Descrição                              |
| :----- | :-------- | :------------------------------------- |
| `GET`  | `/health` | Status da API, banco de dados e uptime |

### 📖 Documentação

| Método | Rota    | Descrição             |
| :----- | :------ | :-------------------- |
| `GET`  | `/docs` | Swagger UI interativa |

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

| Categoria         | Códigos                                                                                                                              | Status HTTP |
| :---------------- | :----------------------------------------------------------------------------------------------------------------------------------- | :---------- |
| ✅ Validação      | `VALIDATION_ERROR`                                                                                                                   | `400`       |
| 🔍 Não encontrado | `*_NOT_FOUND`, `NOT_FOUND`                                                                                                           | `404`       |
| ⚔️ Conflito       | `EMAIL_ALREADY_EXISTS`, `SEMESTRE_ALREADY_EXISTS`, `MATRICULA_CODIGO_CONFLICT`, `CURSO_NOME_MATRIZ_CONFLICT`, `CURSO_HAS_MATRICULAS` | `409`       |
| 🚦 Limite         | `RATE_LIMIT_EXCEEDED`                                                                                                                | `429`       |
| 🔒 Indisponível   | `DATABASE_UNAVAILABLE`, `IMPORTACAO_CONCORRENTE`                                                                                     | `503`       |
| 💥 Genérico       | `INTERNAL_ERROR`                                                                                                                     | `500`       |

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
# String de conexão com o banco de dados PostgreSQL
DATABASE_URL=postgresql://postgres:senha@localhost:5432/same

# Porta da aplicação (opcional, padrão: 3001)
PORT=3001

# Ambiente de execução
NODE_ENV=development
```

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
- Executa `bun install`, `bun run build`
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

```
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

```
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

- **Swagger UI:** [`http://localhost:3001/docs`](http://localhost:3001/docs)
- **Health Check:** [`http://localhost:3001/health`](http://localhost:3001/health)

---

## 🔧 Scripts Disponíveis

| Script                  | Descrição                                                   |
| :---------------------- | :---------------------------------------------------------- |
| `bun run dev`           | 🚀 Inicia servidor em desenvolvimento com hot reload        |
| `bun run build`         | 📦 Compila para produção (minificado)                       |
| `bun run start`         | 🏁 Build + executa em produção                              |
| `bun run compile`       | 🧩 Compila em binário nativo com Bun                        |
| `bun test`              | 🧪 Executa todos os testes                                  |
| `bun run coverage`      | 📊 Relatório de cobertura de testes                         |
| `bun run db:push`       | 📤 Push do schema para o banco                              |
| `bun run db:generate`   | 📝 Gera migrações                                           |
| `bun run db:migrate`    | ▶️ Aplica migrações                                         |
| `bun run db:studio`     | 🖥️ Abre Drizzle Studio (GUI do banco)                       |
| `bun run db:seed`       | 🌱 Popula banco com dados de exemplo                        |
| `bun run gerar:xlsx`    | 📋 Gera planilha XLSX para testar importação de matrículas  |
| `bun run lint`          | 🔍 Verifica código com ESLint                               |
| `bun run lint:fix`      | 🔧 Corrige problemas automaticamente                        |
| `bun run format`        | ✨ Formata código com Prettier                              |
| `bun run format:check`  | ✅ Verifica formatação                                      |
| `bun run check`         | 🏅 Verificação completa (TS + lint + format + testes)       |
| `bun run fix`           | 🛠️ Formata + corrige lint                                   |
| `bun run clean`         | 🧹 Limpa diretórios `dist/`, `logs/` e `temp/`              |
| `bun run pm2:start`     | 📦 Build + inicia no PM2                                    |
| `bun run pm2:stop`      | ⏹️ Para a aplicação no PM2                                  |
| `bun run pm2:restart`   | 🔄 Build + reinicia no PM2                                  |
| `bun run pm2:delete`    | 🗑️ Remove a aplicação do PM2                                |
| `bun run pm2:status`    | 📊 Status dos processos                                     |
| `bun run pm2:logs`      | 📋 Logs em tempo real                                       |
| `bun run pm2:monit`     | 🖥️ Monitoramento interativo                                 |
| `bun run pm2:save`      | 💾 Salva lista de processos                                 |
| `bun run pm2:startup`   | 🚀 Configura restart automático ao ligar o servidor         |
| `bun run pm2:setup`     | 🚀 Deploy: verifica ferramentas, .env, build e start no PM2 |
| `bun run pm2:update`    | 🔄 Atualização: git pull + deps + db:push + build + restart |
| `bun run pm2:uninstall` | 🗑️ Remove app do PM2, limpa logs, build e artefatos         |

---

## 🗄️ Modelo de Dados

```mermaid
erDiagram
    ESTUDANTE ||--o{ MATRICULA : possui
    CURSO ||--o{ MATRICULA : oferece
    IMPORT_REPORT ||--o{ IMPORT_REPORT_ERROR : contem

    ESTUDANTE {
        uuid id PK
        varchar nome "Nome completo"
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
        boolean estagio
        boolean tcc
        boolean atividade_complementar
        timestamp ultima_modificacao_status
        timestamp created_at
        timestamp updated_at
    }

    IMPORT_REPORT {
        uuid id PK
        varchar filename
        varchar status "processing | success | failed"
        integer total_rows
        integer processed_rows
        integer success_rows
        integer failed_rows
        integer duration_ms
        varchar error_message
        timestamp started_at
        timestamp finished_at
        timestamp created_at
        timestamp updated_at
    }

    IMPORT_REPORT_ERROR {
        uuid id PK
        uuid report_id FK
        integer row_number
        varchar student_name
        varchar registration
        varchar column
        varchar value
        varchar error
        timestamp created_at
    }
```

### 🔑 Índices Únicos

- `estudante.email` — Email único por estudante
- `curso(nome + matriz_vinculo)` — Combinação única de nome e matriz
- `calendario.semestre` — Semestre único (ex: "2026/1")
- `matricula.codigo_matricula` — Código único de matrícula
- `matricula(estudante_id + curso_id)` — Cada estudante só pode ter uma matrícula por curso

---

## 🚦 Rate Limiting

A API implementa rate limiting por IP, método HTTP e rota:

| Método       | Rotas                | Limite    | Janela   |
| :----------- | :------------------- | :-------- | :------- |
| `GET`        | `/health`            | 200 req   | 1 minuto |
| `GET`        | Demais rotas         | 100 req   | 1 minuto |
| `POST`       | Criação de registros | 20–30 req | 1 minuto |
| `PUT/DELETE` | Atualização/exclusão | 20 req    | 1 minuto |

---

## 🌱 Dados de Seed

O seed gera dados realistas brasileiros usando o locale `pt_BR` do Faker.js, incluindo:

- **Calendários:** 4 anos de períodos letivos (2024–2027)
- **Cursos:** 12 cursos variados (Computação, Direito, Medicina, Pedagogia, etc.)
- **Estudantes:** Nomes brasileiros com curadoria manual + geração automática
- **Matrículas em risco de jubilamento:** Cenários realistas de estudantes que ultrapassaram o prazo de integralização com menos de 50% de disciplinas concluídas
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
src/modules/estudante/__tests__/
├── service.test.ts      # Testes do serviço
├── service-di.test.ts   # Testes de injeção de dependência
├── mappers.test.ts      # Testes de mapeamento
├── errors.test.ts       # Testes de erros
└── catch.test.ts        # Testes de exceções
```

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
3. Crie sua branch a partir de `development`: `git checkout -b feat/nova-feature`
4. Commit suas mudanças seguindo [Conventional Commits](https://www.conventionalcommits.org/)
5. Abra um Pull Request para a branch `development`

> 📝 Caso não tenha recebido um convite, mas tenha interesse no projeto, entre em contato com a equipe mantenedora.

---

<div align="center">

### 💙 Feito para gestão acadêmica

[⬆ Voltar ao topo](#-same-api)

</div>
