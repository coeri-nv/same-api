/**
 * Gera um arquivo XLSX com dados de matrículas para teste da importação.
 *
 * Uso:
 *   bun run scripts/gerar-xlsx-matriculas.ts [quantidade] [flags]
 *   bun run gerar:matriculas -- [quantidade] [flags]    # via script do package.json
 *
 * Exemplos:
 *   bun run gerar:matriculas                             # 10.000 linhas (padrão)
 *   bun run gerar:matriculas -- 500                      # 500 linhas
 *   bun run gerar:matriculas -- 500 --erro-email 5       # 5% com email inválido
 *   bun run gerar:matriculas -- --erro-nome 3 --erro-matricula 10
 *
 * Flags de erro (percentual 0-100):
 *   --erro-email           Email inválido (sem @)
 *   --erro-nome            Nome do estudante vazio
 *   --erro-matricula       Matrícula (código) vazia
 *   --erro-ingresso        Data de ingresso inválida
 *   --erro-periodo-entrada Período de entrada vazio
 *   --erro-conclusao       Data provável conclusão inválida
 *   --erro-integralizacao  Integralização > 100%
 *   --erro-periodo-atual   Período atual inválido (zero)
 *   --erro-curso           Curso/matriz de vínculo inválidos
 *
 * O arquivo gerado segue exatamente o formato de colunas esperado pelo
 * sistema (COLUNAS_OBRIGATORIAS em src/modules/importacao-matricula/dtos.ts),
 * podendo ser enviado diretamente no endpoint de importação.
 *
 * Para personalizar a geração, ajuste as variáveis globais na seção
 * "CONFIGURAÇÃO" abaixo.
 */

import { faker } from '@faker-js/faker/locale/pt_BR'
import * as XLSX from 'xlsx'

// ============================================================================
// CONFIGURAÇÃO — Altere estas variáveis para personalizar a geração
// ============================================================================

/** Caminho do arquivo de saída (pode incluir {{timestamp}} para inserir data/hora) */
const ARQUIVO_SAIDA_TEMPLATE = 'matriculas_para_importar_{{timestamp}}.xlsx'

const ARQUIVO_SAIDA = ARQUIVO_SAIDA_TEMPLATE.replace(
  '{{timestamp}}',
  new Date()
    .toISOString()
    .replace(/[:-]/g, '')
    .replace(/\.\d{3}Z/, ''),
)

/** Usar formato brasileiro DD/MM/YYYY nas datas (true) ou ISO YYYY-MM-DD (false) */
const USAR_DATAS_BR = true

/** Percentual de matrículas em risco de jubilamento (0 a 100) */
const PERCENTUAL_RISCO = 15

// ============================================================================
// CONFIGURAÇÃO DE ERROS — argumentos via CLI
// ============================================================================

/**
 * Tipos de erro que o sistema tolera (registra e continua).
 * Cada entrada define:
 *   - flag: nome do argumento CLI (ex: --erro-email)
 *   - label: descrição para o log
 *   - inject: função que corrompe a linha para provocar o erro
 */
interface ErrorInjector {
  flag: string
  inject: (linha: LinhaMatricula) => void
  label: string
}

const ERROR_INJECTORS: ErrorInjector[] = [
  {
    flag: 'erro-email',
    inject: (linha) => {
      linha.email_institucional = 'invalido'
    },
    label: 'Email inválido (sem @)',
  },
  {
    flag: 'erro-nome',
    inject: (linha) => {
      linha.nome_estudante = ''
    },
    label: 'Nome do estudante vazio',
  },
  {
    flag: 'erro-matricula',
    inject: (linha) => {
      linha.matricula = ''
    },
    label: 'Matrícula (código) vazia',
  },
  {
    flag: 'erro-ingresso',
    inject: (linha) => {
      linha.data_de_ingresso = 'data_invalida'
    },
    label: 'Data de ingresso inválida',
  },
  {
    flag: 'erro-periodo-entrada',
    inject: (linha) => {
      linha.periodo_entrada = ''
    },
    label: 'Período de entrada vazio',
  },
  {
    flag: 'erro-conclusao',
    inject: (linha) => {
      linha.data_provavel_conclusao = ''
    },
    label: 'Data provável conclusão inválida',
  },
  {
    flag: 'erro-integralizacao',
    inject: (linha) => {
      linha.integralizacao_porcentagem_disciplinas = '150.00%'
    },
    label: 'Integralização > 100%',
  },
  {
    flag: 'erro-periodo-atual',
    inject: (linha) => {
      linha.periodo_atual = '0'
    },
    label: 'Período atual inválido (zero)',
  },
  {
    flag: 'erro-curso',
    inject: (linha) => {
      linha.curso = ''
      linha.matriz_de_vinculo = '0'
    },
    label: 'Curso/matriz de vínculo inválidos',
  },
]

interface ErrosConfig {
  [flag: string]: number // percentual 0-100
}

function parseArgs(): { erros: ErrosConfig; quantidade: number } {
  const args = process.argv.slice(2)
  const erros: ErrosConfig = {}
  let quantidade = 10_000

  for (let i = 0; i < args.length; i++) {
    const arg = args[i]

    if (arg === '--help' || arg === '-h') {
      showHelp()
    }

    if (arg.startsWith('--')) {
      const flag = arg.slice(2)
      const value = args[++i]

      if (value === undefined) {
        console.error(`❌ Flag "${arg}" requer um valor. Ex: ${arg} 5`)
        process.exit(1)
      }

      const parsed = Number.parseInt(value, 10)

      if (!Number.isFinite(parsed) || parsed < 0) {
        console.error(`❌ Valor inválido para ${arg}: "${value}". Use um número entre 0 e 100.`)
        process.exit(1)
      }

      erros[flag] = Math.min(parsed, 100)
    } else {
      // Primeiro argumento posicional = quantidade
      const parsed = Number.parseInt(arg, 10)

      if (!Number.isFinite(parsed) || parsed < 1) {
        console.error(`
\x1b[31m❌ Quantidade inválida: "${arg}"\x1b[0m
\x1b[33mUso: bun run scripts/gerar-xlsx-matriculas.ts [quantidade] [flags]\x1b[0m
\x1b[33m       bun run scripts/gerar-xlsx-matriculas.ts --help\x1b[0m
`)
        process.exit(1)
      }

      quantidade = parsed
    }
  }

  return { erros, quantidade }
}

/**
 * Parseia argumentos da linha de comando.
 * Suporta:
 *   bun run scripts/gerar-xlsx-matriculas.ts [quantidade] [flags]
 *
 * Flags:
 *   --erro-email <pct>
 *   --erro-nome <pct>
 *   --erro-matricula <pct>
 *   --erro-ingresso <pct>
 *   --erro-periodo-entrada <pct>
 *   --erro-conclusao <pct>
 *   --erro-integralizacao <pct>
 *   --erro-periodo-atual <pct>
 *   --erro-curso <pct>
 *
 * Exemplos:
 *   bun run scripts/gerar-xlsx-matriculas.ts 500 --erro-email 5 --erro-nome 3
 *   bun run scripts/gerar-xlsx-matriculas.ts --erro-matricula 10
 */
function showHelp(): never {
  const erroFlags = ERROR_INJECTORS.map(
    (e) => `  \x1b[36m--${e.flag}\x1b[0m <pct>\t${e.label}`,
  ).join('\n')

  console.log(`
\x1b[1mGERADOR DE PLANILHA XLSX PARA IMPORTAÇÃO DE MATRÍCULAS\x1b[0m

\x1b[33mUso:\x1b[0m
  bun run scripts/gerar-xlsx-matriculas.ts [quantidade] [flags]
  bun run gerar:matriculas -- [quantidade] [flags]

\x1b[33mArgumentos:\x1b[0m
  \x1b[36mquantidade\x1b[0m          Número de linhas a gerar (padrão: 10.000)

\x1b[33mFlags de erro (percentual 0-100):\x1b[0m
${erroFlags}

\x1b[33mExemplos:\x1b[0m
  bun run gerar:matriculas                            ${'# 10.000 linhas (padrão)'}
  bun run gerar:matriculas -- 500                     ${'# 500 linhas'}
  bun run gerar:matriculas -- 500 --erro-email 5      ${'# 5% com email inválido'}
  bun run gerar:matriculas -- --erro-nome 3 --erro-matricula 10
`)
  process.exit(0)
}

const { erros: CLI_ERRORS, quantidade: QUANTIDADE } = parseArgs()

// ============================================================================
// CONSTANTES
// ============================================================================

/** Colunas obrigatórias do sistema — 1:1 com COLUNAS_OBRIGATORIAS */
const CABECALHOS = [
  'campus',
  'polo',
  'coordenacao',
  'curso',
  'nome_estudante',
  'nome_social',
  'situacao',
  'celular',
  'email_institucional',
  'data_de_ingresso',
  'periodo_entrada',
  'data_provavel_conclusao',
  'matricula',
  'matriz_de_vinculo',
  'integralizacao_porcentagem_disciplinas',
  'tcc',
  'estagio',
  'atividade_complementar',
  'periodo_atual',
  'ultima_modificacao_status',
] as const

const SITUACOES = [
  'Em curso',
  'Trancado',
  'Integralizado em fase escolar',
  'Regime domiciliar',
  'Aluno especial',
  'Ouvinte',
] as const

const COORDENACOES = ['COTAD', 'CEC', 'CEUA', 'CEPE', 'CEAC']

const EMAIL_PROVEDORES = [
  'gmail.com',
  'hotmail.com',
  'outlook.com',
  'yahoo.com.br',
  'icloud.com',
  'academico.ufms.br',
]

interface CursoGeracao {
  matrizVinculo: number
  nome: string
  prazoIntegralizacaoSemestres: number
  prazoLimiteIntegralizacaoSemestres: number
}

const CURSOS: CursoGeracao[] = [
  {
    matrizVinculo: 12424,
    nome: 'Ciência da Computação',
    prazoIntegralizacaoSemestres: 8,
    prazoLimiteIntegralizacaoSemestres: 12,
  },
  {
    matrizVinculo: 12424,
    nome: 'Engenharia de Software',
    prazoIntegralizacaoSemestres: 8,
    prazoLimiteIntegralizacaoSemestres: 12,
  },
  {
    matrizVinculo: 12424,
    nome: 'Sistemas de Informação',
    prazoIntegralizacaoSemestres: 8,
    prazoLimiteIntegralizacaoSemestres: 12,
  },
  {
    matrizVinculo: 12424,
    nome: 'Análise e Desenvolvimento de Sistemas',
    prazoIntegralizacaoSemestres: 4,
    prazoLimiteIntegralizacaoSemestres: 8,
  },
  {
    matrizVinculo: 243,
    nome: 'Administração',
    prazoIntegralizacaoSemestres: 8,
    prazoLimiteIntegralizacaoSemestres: 12,
  },
  {
    matrizVinculo: 243,
    nome: 'Direito',
    prazoIntegralizacaoSemestres: 10,
    prazoLimiteIntegralizacaoSemestres: 14,
  },
  {
    matrizVinculo: 243,
    nome: 'Psicologia',
    prazoIntegralizacaoSemestres: 10,
    prazoLimiteIntegralizacaoSemestres: 14,
  },
  {
    matrizVinculo: 368,
    nome: 'Pedagogia',
    prazoIntegralizacaoSemestres: 8,
    prazoLimiteIntegralizacaoSemestres: 12,
  },
  {
    matrizVinculo: 368,
    nome: 'Enfermagem',
    prazoIntegralizacaoSemestres: 8,
    prazoLimiteIntegralizacaoSemestres: 12,
  },
  {
    matrizVinculo: 421,
    nome: 'Arquitetura e Urbanismo',
    prazoIntegralizacaoSemestres: 10,
    prazoLimiteIntegralizacaoSemestres: 14,
  },
  {
    matrizVinculo: 589,
    nome: 'Medicina',
    prazoIntegralizacaoSemestres: 12,
    prazoLimiteIntegralizacaoSemestres: 18,
  },
  {
    matrizVinculo: 243,
    nome: 'Engenharia Civil',
    prazoIntegralizacaoSemestres: 10,
    prazoLimiteIntegralizacaoSemestres: 14,
  },
]

const NOMES_CURADORIA = [
  'Ana Clara Santos',
  'Bruno Oliveira Lima',
  'Carla Souza Silva',
  'Daniel Pereira Costa',
  'Eduarda Almeida Martins',
  'Felipe Barbosa Rocha',
  'Gabriela Carvalho Dias',
  'Henrique Castro Moreira',
  'Isabela Costa Ribeiro',
  'João Pedro Fernandes',
  'Karina Gomes Teixeira',
  'Leonardo Lima Azevedo',
  'Mariana Martins Correia',
  'Nathan Nunes Barros',
  'Patrícia Oliveira Campos',
  'Rafael Pereira Macedo',
  'Sofia Queiroz Andrade',
  'Thiago Rocha Nascimento',
  'Valentina Santos Araújo',
  'William Teixeira Melo',
  'Amanda Vieira Duarte',
  'Caio Almeida Farias',
  'Débora Barbosa Muniz',
  'Eduardo Cardoso Peixoto',
  'Fernanda Dias Oliveira',
  'Gabriel Esteves Caldeira',
  'Heloísa Fonseca Bastos',
  'Igor Freitas Pires',
  'Júlia Goulart Siqueira',
  'Kauê Henriques Lopes',
]

// ============================================================================
// HELPERS
// ============================================================================

let emailSet = new Set<string>()

interface LinhaMatricula {
  [key: string]: string
}

function formatarData(data: Date): string {
  return USAR_DATAS_BR ? formatarDataBR(data) : formatarDataISO(data)
}

function formatarDataBR(data: Date): string {
  const dia = String(data.getDate()).padStart(2, '0')
  const mes = String(data.getMonth() + 1).padStart(2, '0')
  const ano = data.getFullYear()
  return `${dia}/${mes}/${ano}`
}

function formatarDataISO(data: Date): string {
  return data.toISOString().split('T')[0]
}

function formatCelular(): string {
  const ddd = randomInt(11, 99)
  const parte1 = randomInt(10000, 99999)
  const parte2 = randomInt(1000, 9999)
  return `(${ddd}) 9${parte1}-${parte2}`
}

function gerarEmail(nome: string): string {
  const partes = nome.toLowerCase().split(' ')
  const primeiro = partes[0] ?? nome.toLowerCase()
  const ultimo = partes[partes.length - 1] ?? primeiro
  const provedor = faker.helpers.arrayElement(EMAIL_PROVEDORES)

  const formatos = [
    () => `${normalizar(primeiro)}.${normalizar(ultimo)}@${provedor}`,
    () => `${normalizar(primeiro)}${normalizar(ultimo)}@${provedor}`,
    () => `${normalizar(primeiro)}@${provedor}`,
    () => `${normalizar(primeiro)}_${normalizar(ultimo)}@${provedor}`,
    () => `${normalizar(primeiro)}${randomInt(1, 999)}@${provedor}`,
  ]

  return faker.helpers.arrayElement(formatos)()
}

function gerarEmailUnico(nome: string): string {
  for (let tentativa = 0; tentativa < 20; tentativa++) {
    const email = gerarEmail(nome)
    if (!emailSet.has(email)) {
      emailSet.add(email)
      return email
    }
  }
  const [primeiro] = nome.toLowerCase().split(' ')
  return `${normalizar(primeiro)}.${faker.string.alphanumeric(8)}@${faker.helpers.arrayElement(EMAIL_PROVEDORES)}`
}

/**
 * Gera as linhas da planilha seguindo o formato COLUNAS_OBRIGATORIAS.
 * Gera dados diversificados com faker pt_BR, incluindo cenários de
 * risco de jubilamento e erros de validação configuráveis.
 */
function gerarLinhas(quantidade: number, errosConfig: ErrosConfig): LinhaMatricula[] {
  resetEmailSet()
  const linhas: LinhaMatricula[] = []
  let codigoIndex = 1

  process.stdout.write('👤 Gerando estudantes...\n')

  // Pré-calcula quais linhas serão afetadas por cada tipo de erro
  // Usamos um Set para cada flag, contendo os índices das linhas corrompidas
  const linhasComErro = new Map<string, Set<number>>()

  for (const injector of ERROR_INJECTORS) {
    const pct = errosConfig[injector.flag] ?? 0

    if (pct <= 0) continue

    const quantidadeErros = Math.floor((quantidade * pct) / 100)
    const indices = new Set<number>()

    // Distribui os erros aleatoriamente pelas linhas
    while (indices.size < quantidadeErros) {
      indices.add(randomInt(0, quantidade - 1))
    }

    linhasComErro.set(injector.flag, indices)
  }

  const nomes = gerarNomes(quantidade)
  const quantidadeRisco = Math.floor((quantidade * PERCENTUAL_RISCO) / 100)
  const currentYear = new Date().getFullYear()

  for (let i = 0; i < quantidade; i++) {
    const nome = nomes[i]
    const curso = faker.helpers.arrayElement(CURSOS)

    // Define se é matrícula em risco de jubilamento
    const isRisco = i < quantidadeRisco

    let entryYear: number
    let entrySemester: number
    let situacao: string
    let integralizacao: number

    if (isRisco) {
      // Entrada antiga, baixa integralização — risco de jubilamento
      entryYear = currentYear - curso.prazoIntegralizacaoSemestres / 2 - randomInt(1, 3)
      entrySemester = randomInt(1, 2)
      situacao = 'Em curso'
      integralizacao = randomInt(10, 45)
    } else {
      // Matrícula normal
      entryYear = currentYear - randomInt(0, 5)
      entrySemester = randomInt(1, 2)
      const situacaoWeights = [0.65, 0.1, 0.1, 0.05, 0.05, 0.05]
      situacao = faker.helpers.weightedArrayElement(
        SITUACOES.map((s, idx) => ({ value: s, weight: situacaoWeights[idx] })),
      )

      const anosCursados = currentYear - entryYear + (entrySemester === 1 ? 0 : 0.5)
      const periodoAtualCalc = Math.min(Math.max(Math.floor(anosCursados * 2) + 1, 1), 14)
      integralizacao = Math.min(Math.max(periodoAtualCalc * randomInt(8, 15), 0), 100)
    }

    const dataIngresso = new Date(entryYear, entrySemester === 1 ? 1 : 7, randomInt(1, 28))
    const dataConclusao = new Date(dataIngresso)
    dataConclusao.setFullYear(dataConclusao.getFullYear() + 4)

    const semestresDecorridos = (currentYear - entryYear) * 2 + (1 - entrySemester)
    const periodoAtual = Math.min(Math.max(semestresDecorridos + 1, 1), 14)

    const temModificacao = situacao !== 'Em curso' || faker.datatype.boolean({ probability: 0.05 })

    const linha: LinhaMatricula = {
      atividade_complementar: statusAcompanhamento(0.3, [
        'Concluído',
        'Aprovado por Nota',
        'Cumprida',
      ]),
      campus: 'Campus Naviraí',
      celular: formatCelular(),
      coordenacao: faker.helpers.arrayElement(COORDENACOES),
      curso: `Curso Superior de ${curso.nome}`,
      data_de_ingresso: formatarData(dataIngresso),
      data_provavel_conclusao: formatarData(dataConclusao),
      email_institucional: gerarEmailUnico(nome),
      estagio: statusAcompanhamento(0.15, ['Concluído', 'Dispensado']),
      integralizacao_porcentagem_disciplinas: `${integralizacao}.${String(integralizacao >= 100 ? 0 : randomInt(0, 99)).padStart(2, '0')}%`,
      matricula: `${currentYear}.${entrySemester}.${String(codigoIndex).padStart(4, '0')}`,
      matriz_de_vinculo: String(curso.matrizVinculo),
      nome_estudante: nome.toUpperCase(),
      nome_social: faker.helpers.maybe(() => faker.person.firstName(), { probability: 0.08 }) ?? '',
      periodo_atual: String(periodoAtual),
      periodo_entrada: `${entryYear}/${entrySemester}`,
      polo: '',
      situacao,
      tcc: statusAcompanhamento(0.1, ['Aprovado por Nota', 'Concluído']),
      ultima_modificacao_status: temModificacao
        ? formatarData(faker.date.recent({ days: 90 }))
        : '',
    }

    // Aplica erros configurados nesta linha
    for (const injector of ERROR_INJECTORS) {
      const indices = linhasComErro.get(injector.flag)

      if (indices?.has(i)) {
        injector.inject(linha)
      }
    }

    linhas.push(linha)

    codigoIndex++
    process.stdout.write(`\r   🔄 ${i + 1}/${quantidade}`)
  }

  process.stdout.write('\n\n')
  return linhas
}

/**
 * Gera nomes de estudante para a planilha.
 *
 * Para grandes quantidades, gera um pool fixo de nomes únicos
 * (curadoria + faker) e depois recicla o pool em ciclo,
 * permitindo qualquer quantidade sem travamentos.
 */
function gerarNomes(quantidade: number): string[] {
  const poolMax = Math.min(500, Math.max(NOMES_CURADORIA.length, quantidade))
  const pool: string[] = []
  const poolSet = new Set<string>()

  // Preenche o pool com nomes curados
  for (const nome of NOMES_CURADORIA) {
    if (pool.length >= poolMax) break
    poolSet.add(nome)
    pool.push(nome)
  }

  // Completa o pool com faker até poolMax
  const maxAttempts = poolMax * 10
  let attempts = 0

  while (pool.length < poolMax) {
    if (++attempts > maxAttempts) break

    const nome = `${faker.person.firstName()} ${faker.person.lastName()}`

    if (!poolSet.has(nome)) {
      poolSet.add(nome)
      pool.push(nome)
    }
  }

  // Se quantidade <= pool, retorna os primeiros; senão, recicla em ciclo
  const resultado: string[] = new Array(quantidade)

  for (let i = 0; i < quantidade; i++) {
    resultado[i] = pool[i % pool.length]
  }

  return resultado
}

function gerarXLSX(linhas: LinhaMatricula[]): void {
  process.stdout.write('📝 Montando planilha...\n')

  // Converte os dados para array de arrays (cabeçalho + linhas)
  const wsData: string[][] = [[...CABECALHOS]]

  for (const linha of linhas) {
    const row = CABECALHOS.map((col) => linha[col] ?? '')
    wsData.push(row)
  }

  // Cria a planilha e configura as colunas
  const ws = XLSX.utils.aoa_to_sheet(wsData)

  // Ajusta largura das colunas baseado no cabeçalho
  ws['!cols'] = CABECALHOS.map((header) => ({
    wch: Math.max(header.length + 2, 12),
  }))

  // Cria a pasta de trabalho e adiciona a planilha
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Matrículas')

  // Escreve o arquivo
  process.stdout.write(`💾 Escrevendo ${ARQUIVO_SAIDA}...\n`)
  XLSX.writeFile(wb, ARQUIVO_SAIDA)

  process.stdout.write('✅ Planilha salva!\n')
}

// ============================================================================
// GERADORES DE DADOS
// ============================================================================

function main() {
  console.log('')
  console.log('╔═══════════════════════════════════════════════════════════════╗')
  console.log('║     GERADOR DE PLANILHA XLSX PARA IMPORTAÇÃO DE MATRÍCULAS  ║')
  console.log('╚═══════════════════════════════════════════════════════════════╝')
  console.log('')
  console.log('📋 Configuração:')
  console.log(`   Quantidade:         ${QUANTIDADE} linhas`)
  console.log(`   Saída:              ${ARQUIVO_SAIDA}`)
  console.log(
    `   Datas BR:           ${USAR_DATAS_BR ? '✅ Sim (DD/MM/YYYY)' : '❌ Não (ISO YYYY-MM-DD)'}`,
  )
  console.log(`   Risco jubilamento:  ${PERCENTUAL_RISCO}% das matrículas`)
  console.log(`   Colunas:            ${CABECALHOS.length} (formato do sistema)`)

  // Erros configurados
  const errosAtivos = ERROR_INJECTORS.filter((e) => (CLI_ERRORS[e.flag] ?? 0) > 0)

  if (errosAtivos.length > 0) {
    console.log('')
    console.log('⚠️  Erros injetados (para testar tolerância do sistema):')
    for (const err of errosAtivos) {
      console.log(
        `      --${err.flag}: ${CLI_ERRORS[err.flag]}% → ~${Math.floor((QUANTIDADE * CLI_ERRORS[err.flag]) / 100)} linhas`,
      )
    }
  }

  console.log('')

  const startTime = Date.now()

  // Gera as linhas
  process.stdout.write('🔨 Gerando dados...\n\n')
  const linhas = gerarLinhas(QUANTIDADE, CLI_ERRORS)

  // Gera o arquivo
  gerarXLSX(linhas)

  const duration = Date.now() - startTime

  // Resumo
  console.log('')
  console.log('📊 Resumo:')
  console.log(`   Linhas geradas:     ${linhas.length}`)
  console.log(`   Arquivo:            ${ARQUIVO_SAIDA}`)
  console.log(
    `   Tamanho:            ${(new TextEncoder().encode(JSON.stringify(linhas)).length / 1024).toFixed(1)} KB (estimado)`,
  )

  // Contagem por situação
  const contagemSituacao = new Map<string, number>()
  for (const linha of linhas) {
    const sit = linha.situacao ?? 'N/A'
    contagemSituacao.set(sit, (contagemSituacao.get(sit) ?? 0) + 1)
  }

  console.log(`   Por situação:`)
  for (const [situacao, count] of [...contagemSituacao.entries()].sort((a, b) => b[1] - a[1])) {
    const pct = ((count / linhas.length) * 100).toFixed(1)
    console.log(`      - ${situacao}: ${count} (${pct}%)`)
  }

  console.log(`   Duração:            ${duration}ms`)
  console.log('')
  console.log('✅ Planilha gerada com sucesso!')
  console.log(`   Envie ${ARQUIVO_SAIDA} para o endpoint de importação de matrículas.`)
  console.log('')
}

function normalizar(valor: string): string {
  return valor
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]/g, '')
}

function randomInt(min: number, max: number): number {
  return faker.number.int({ max, min })
}

// ============================================================================
// GERADOR DE XLSX
// ============================================================================

function resetEmailSet() {
  emailSet = new Set<string>()
}

// ============================================================================
// MAIN
// ============================================================================

/**
 * Texto de acompanhamento de TCC, estágio e atividades complementares.
 *
 * A importação aceita texto livre (ex.: "Aprovado por Nota", "Em curso",
 * "Concluído"); célula vazia vira NULL no banco. A distribuição abaixo mistura
 * etapas concluídas, em andamento, não iniciadas e não informadas.
 */
function statusAcompanhamento(probabilidadeConcluido: number, opcoesConcluido: string[]): string {
  if (faker.datatype.boolean({ probability: probabilidadeConcluido })) {
    return faker.helpers.arrayElement(opcoesConcluido)
  }

  return faker.helpers.weightedArrayElement([
    { value: 'Em curso', weight: 55 },
    { value: 'Não iniciado', weight: 30 },
    { value: '', weight: 15 },
  ])
}

main()
