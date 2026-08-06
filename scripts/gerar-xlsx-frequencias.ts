/**
 * Gera um arquivo XLSX com dados de frequências para teste da importação.
 *
 * Uso:
 *   bun run scripts/gerar-xlsx-frequencias.ts [quantidade] [flags]
 *   bun run gerar:frequencias -- [quantidade] [flags]   # via script do package.json
 *
 * Exemplos:
 *   bun run gerar:frequencias                             # 500 linhas (padrão)
 *   bun run gerar:frequencias -- 1000                     # 1.000 linhas
 *   bun run gerar:frequencias -- --arquivo-matriculas matriculas_para_importar_20260806T120000.xlsx
 *   bun run gerar:frequencias -- 500 --erro-email 5       # 5% com email inválido
 *   bun run gerar:frequencias -- --erro-faltas 3 --erro-professor 10
 *
 * Compatibilidade com matrículas:
 *   --arquivo-matriculas <caminho>  Usa as matrículas reais de um arquivo XLSX
 *                                   gerado por gerar:matriculas, evitando erros
 *                                   de "Matrícula não encontrada" na importação.
 *                                   Se omitido, o script tenta detectar
 *                                   automaticamente o arquivo mais recente
 *                                   matriculas_para_importar_*.xlsx; se não
 *                                   houver nenhum, gera estudantes aleatórios.
 *
 * Flags de erro (percentual 0-100):
 *   --erro-email           Email institucional inválido (sem @)
 *   --erro-faltas          Faltas negativas
 *   --erro-aulas-periodo   Aulas do período zero ou inválido
 *   --erro-uc              Unidade curricular vazia
 *   --erro-professor       Professor vazio
 *   --erro-estudante       Nome do estudante vazio
 *   --erro-matricula       Código de matrícula vazio
 *   --erro-curso           Nome do curso vazio
 *   --erro-percentual-periodo  Percentual faltas período > 100
 *   --erro-percentual-total    Percentual faltas total > 100
 *
 * O arquivo gerado segue exatamente o formato de colunas esperado pelo
 * sistema (COLUNAS_OBRIGATORIAS em src/modules/importacao-frequencia/dtos.ts),
 * podendo ser enviado diretamente no endpoint de importação.
 *
 * Para personalizar a geração, ajuste as variáveis globais na seção
 * "CONFIGURAÇÃO" abaixo.
 */

import { faker } from '@faker-js/faker/locale/pt_BR'
import { readdirSync, statSync } from 'node:fs'
import * as XLSX from 'xlsx'

// ============================================================================
// CONFIGURAÇÃO — Altere estas variáveis para personalizar a geração
// ============================================================================

/** Caminho do arquivo de saída (pode incluir {{timestamp}} para inserir data/hora) */
const ARQUIVO_SAIDA_TEMPLATE = 'frequencias_para_importar_{{timestamp}}.xlsx'

const ARQUIVO_SAIDA = ARQUIVO_SAIDA_TEMPLATE.replace(
  '{{timestamp}}',
  new Date()
    .toISOString()
    .replace(/[:-]/g, '')
    .replace(/\.\d{3}Z/, ''),
)

/** Quantidade mínima de UCs por estudante em cada lote */
const UCs_POR_ESTUDANTE_MIN = 3

/** Quantidade máxima de UCs por estudante em cada lote */
const UCs_POR_ESTUDANTE_MAX = 8

/** Quantas UCs cada estudante cursa em média */
const UCs_POR_ESTUDANTE_MEDIA = 6

/**
 * Tamanho do pool de estudantes (calculado automaticamente para que cada
 * estudante apareça em ~UCs_POR_ESTUDANTE_MEDIA UCs no total).
 * Ex: com 10.000 linhas → pool de ~1.667 estudantes.
 */
function calcularTamanhoPool(quantidade: number): number {
  return Math.max(100, Math.round(quantidade / UCs_POR_ESTUDANTE_MEDIA))
}

// ============================================================================
// CONSTANTES
// ============================================================================

const UNIDADES_CURRICULARES = [
  'Cálculo I',
  'Cálculo II',
  'Álgebra Linear',
  'Programação I',
  'Programação II',
  'Estruturas de Dados',
  'Banco de Dados',
  'Redes de Computadores',
  'Sistemas Operacionais',
  'Engenharia de Software',
  'Inteligência Artificial',
  'Compiladores',
  'Direito Constitucional',
  'Direito Civil',
  'Direito Penal',
  'Psicologia Geral',
  'Psicologia Social',
  'Resistência dos Materiais',
  'Fundamentos de Enfermagem',
  'Anatomia',
  'Fisiologia',
  'Teoria da Arquitetura',
  'História da Arte',
  'Administração Financeira',
  'Marketing',
  'Pedagogia Geral',
  'Didática',
  'Clínica Médica',
  'Pediatria',
  'Cirurgia Geral',
]

const SITUACOES_UC = ['Em curso', 'Aprovado por Nota']

const PROFESSORES = [
  'Prof. Ricardo Mendes',
  'Profª. Ana Beatriz Costa',
  'Prof. Carlos Eduardo Oliveira',
  'Profª. Juliana Fernandes',
  'Prof. Marcelo Santos',
  'Profª. Patrícia Lima',
  'Prof. Fernando Almeida',
  'Profª. Camila Rocha',
  'Prof. Gustavo Barbosa',
  'Profª. Renata Martins',
  'Prof. Thiago Correia',
  'Profª. Larissa Dias',
]

const CLASSES = ['A', 'B', 'C', 'D', 'E']

const CURSOS = [
  'Ciência da Computação',
  'Engenharia de Software',
  'Sistemas de Informação',
  'Análise e Desenvolvimento de Sistemas',
  'Administração',
  'Direito',
  'Psicologia',
  'Pedagogia',
  'Enfermagem',
  'Arquitetura e Urbanismo',
  'Medicina',
  'Engenharia Civil',
]

const COORDENACOES = ['COTAD', 'CEC', 'CEUA', 'CEPE', 'CEAC']

const EMAIL_PROVEDORES = [
  'gmail.com',
  'hotmail.com',
  'outlook.com',
  'yahoo.com.br',
  'icloud.com',
  'instituicao.edu',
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
// CONFIGURAÇÃO DE ERROS — argumentos via CLI
// ============================================================================

interface ErrorInjector {
  flag: string
  inject: (linha: LinhaFrequencia) => void
  label: string
}

const ERROR_INJECTORS: ErrorInjector[] = [
  {
    flag: 'erro-email',
    inject: (linha) => {
      linha.email_institucional = 'invalido'
    },
    label: 'Email institucional inválido (sem @)',
  },
  {
    flag: 'erro-faltas',
    inject: (linha) => {
      linha.faltas = '-5'
    },
    label: 'Faltas negativas',
  },
  {
    flag: 'erro-aulas-periodo',
    inject: (linha) => {
      linha.aulas_periodo = '0'
    },
    label: 'Aulas do período zero/inválido',
  },
  {
    flag: 'erro-uc',
    inject: (linha) => {
      linha.unidade_curricular = ''
    },
    label: 'Unidade curricular vazia',
  },
  {
    flag: 'erro-professor',
    inject: (linha) => {
      linha.professor = ''
    },
    label: 'Professor vazio',
  },
  {
    flag: 'erro-estudante',
    inject: (linha) => {
      linha.estudante = ''
    },
    label: 'Nome do estudante vazio',
  },
  {
    flag: 'erro-matricula',
    inject: (linha) => {
      linha.matricula = ''
    },
    label: 'Código de matrícula vazio',
  },
  {
    flag: 'erro-curso',
    inject: (linha) => {
      linha.curso = ''
    },
    label: 'Nome do curso vazio',
  },
  {
    flag: 'erro-percentual-periodo',
    inject: (linha) => {
      linha.percentual_faltas_no_periodo = '150.00'
    },
    label: 'Percentual faltas período > 100',
  },
  {
    flag: 'erro-percentual-total',
    inject: (linha) => {
      linha.percentual_faltas_total = '200.50'
    },
    label: 'Percentual faltas total > 100',
  },
]

interface ErrosConfig {
  [flag: string]: number // percentual 0-100
}

function parseArgs(): {
  arquivoMatriculas: null | string
  erros: ErrosConfig
  quantidade: number
} {
  const args = process.argv.slice(2)
  const erros: ErrosConfig = {}
  let arquivoMatriculas: null | string = null
  let quantidade = 500

  for (let i = 0; i < args.length; i++) {
    const arg = args[i]

    if (arg === '--help' || arg === '-h') {
      showHelp()
    }

    if (arg === '--arquivo-matriculas') {
      const value = args[++i]

      if (value === undefined || value.startsWith('--')) {
        console.error(
          `❌ Flag "${arg}" requer um caminho de arquivo. Ex: ${arg} matriculas_para_importar_20260806T120000.xlsx`,
        )
        process.exit(1)
      }

      arquivoMatriculas = value
      continue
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
\x1b[33mUso: bun run scripts/gerar-xlsx-frequencias.ts [quantidade] [flags]\x1b[0m
\x1b[33m       bun run gerar:frequencias -- [quantidade] [flags]\x1b[0m
`)
        process.exit(1)
      }

      quantidade = parsed
    }
  }

  return { arquivoMatriculas, erros, quantidade }
}

function showHelp(): never {
  const erroFlags = ERROR_INJECTORS.map(
    (e) => `  \x1b[36m--${e.flag}\x1b[0m <pct>\t${e.label}`,
  ).join('\n')

  console.log(`
\x1b[1mGERADOR DE PLANILHA XLSX PARA IMPORTAÇÃO DE FREQUÊNCIAS\x1b[0m

\x1b[33mUso:\x1b[0m
  bun run scripts/gerar-xlsx-frequencias.ts [quantidade] [flags]

\x1b[33mArgumentos:\x1b[0m
  \x1b[36mquantidade\x1b[0m          Número de linhas a gerar (padrão: 500)

\x1b[33mCompatibilidade com matrículas:\x1b[0m
  \x1b[36m--arquivo-matriculas <caminho>\x1b[0m  Usa matrículas reais de um XLSX gerado por
                gerar:matriculas (evita "Matrícula não encontrada"). Se omitido,
                detecta o arquivo matriculas_para_importar_*.xlsx mais recente;
                sem nenhum, gera estudantes aleatórios.

\x1b[33mFlags de erro (percentual 0-100):\x1b[0m
${erroFlags}

\x1b[33mExemplos:\x1b[0m
  bun run gerar:frequencias                            ${'# 500 linhas (padrão)'}
  bun run gerar:frequencias -- 1000                    ${'# 1.000 linhas'}
  bun run gerar:frequencias -- --arquivo-matriculas matriculas_para_importar_20260806T120000.xlsx
  bun run gerar:frequencias -- 500 --erro-email 5      ${'# 5% com email inválido'}
  bun run gerar:frequencias -- --erro-faltas 3 --erro-professor 10
`)
  process.exit(0)
}

const {
  arquivoMatriculas: CLI_ARQUIVO_MATRICULAS,
  erros: CLI_ERRORS,
  quantidade: QUANTIDADE,
} = parseArgs()

// ============================================================================
// COLUNAS
// ============================================================================

/** Colunas obrigatórias do sistema — 1:1 com COLUNAS_OBRIGATORIAS */
const CABECALHOS = [
  'estudante',
  'unidade_curricular',
  'situacao_uc',
  'faltas',
  'aulas_periodo',
  'percentual_faltas_no_periodo',
  'quantidade_aulas',
  'percentual_faltas_total',
  'classe',
  'curso',
  'coordenacao',
  'campus',
  'matricula',
  'email_institucional',
  'professor',
] as const

// ============================================================================
// HELPERS
// ============================================================================

interface LinhaFrequencia {
  [key: string]: string
}

function gerarEmail(nome: string, provedor?: string): string {
  const partes = nome.toLowerCase().split(' ')
  const primeiro = partes[0] ?? nome.toLowerCase()
  const ultimo = partes[partes.length - 1] ?? primeiro
  const provider = provedor ?? faker.helpers.arrayElement(EMAIL_PROVEDORES)

  const formatos = [
    () => `${normalizar(primeiro)}.${normalizar(ultimo)}@${provider}`,
    () => `${normalizar(primeiro)}${normalizar(ultimo)}@${provider}`,
    () => `${normalizar(primeiro)}@${provider}`,
    () => `${normalizar(primeiro)}_${normalizar(ultimo)}@${provider}`,
    () => `${normalizar(primeiro)}${randomInt(1, 999)}@${provider}`,
  ]

  return faker.helpers.arrayElement(formatos)()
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
// LEITURA E GERAÇÃO DE DADOS
// ============================================================================

const emailSet = new Set<string>()

interface DadosEstudante {
  campus: string
  coordenacao: string
  curso: string
  email: string
  matricula: string
  nome: string
}

/**
 * Lê as matrículas reais de um arquivo XLSX gerado por gerar:matriculas.
 * Usa exatamente os códigos/emails que existirão no banco após a importação,
 * evitando erros de "Matrícula não encontrada" na importação de frequências.
 * Linhas sem código de matrícula são ignoradas (falhariam na importação).
 */
function carregarEstudantesDoArquivoMatriculas(caminho: string): DadosEstudante[] {
  process.stdout.write(`📂 Lendo matrículas de ${caminho}...\n`)

  let workbook: XLSX.WorkBook

  try {
    workbook = XLSX.readFile(caminho)
  } catch (error) {
    console.error(`\n\x1b[31m❌ Não foi possível ler o arquivo "${caminho}".\x1b[0m`)
    console.error(`   ${error instanceof Error ? error.message : String(error)}`)
    process.exit(1)
  }

  const sheetName = workbook.SheetNames[0]

  if (!sheetName) {
    console.error(`\n\x1b[31m❌ O arquivo "${caminho}" não contém nenhuma planilha.\x1b[0m`)
    process.exit(1)
  }

  const sheet = workbook.Sheets[sheetName]

  if (!sheet || !sheet['!ref']) {
    console.error(`\n\x1b[31m❌ O arquivo "${caminho}" está vazio ou corrompido.\x1b[0m`)
    process.exit(1)
  }

  const linhasArquivo = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: '',
    raw: false,
  })

  const pool: DadosEstudante[] = []
  const matriculasVistas = new Set<string>()
  let linhasIgnoradas = 0

  for (const linha of linhasArquivo) {
    const matricula = String(linha.matricula ?? '').trim()
    const email = String(linha.email_institucional ?? '').trim()
    const nome = String(linha.nome_estudante ?? '').trim()
    const curso = String(linha.curso ?? '').trim()

    // Linhas que falhariam na importação de matrículas (código vazio, email
    // inválido, nome ou curso vazios) nunca chegam ao banco — ignorá-las evita
    // erros de "Matrícula não encontrada" na importação de frequências.
    if (!matricula || !email.includes('@') || !nome || !curso) {
      linhasIgnoradas++
      continue
    }

    // Um mesmo código de matrícula só pode aparecer uma vez no pool
    if (matriculasVistas.has(matricula)) continue
    matriculasVistas.add(matricula)

    pool.push({
      campus: String(linha.campus ?? 'Campus Naviraí').trim() || 'Campus Naviraí',
      coordenacao: String(linha.coordenacao ?? '').trim(),
      curso,
      email,
      matricula,
      nome,
    })
  }

  if (linhasIgnoradas > 0) {
    console.warn(
      `⚠️  ${linhasIgnoradas} linha(s) ignorada(s) do arquivo de matrículas ` +
        '(falhariam na importação e não existiriam no banco).',
    )
  }

  if (pool.length === 0) {
    console.error(
      `\n\x1b[31m❌ Nenhum estudante com código de matrícula válido em "${caminho}".\x1b[0m`,
    )
    process.exit(1)
  }

  return pool
}

/** Procura pelo arquivo matriculas_para_importar_*.xlsx modificado mais recentemente. */
function detectarArquivoMatriculasMaisRecente(): null | string {
  try {
    const candidatos = readdirSync(process.cwd())
      .filter((arquivo) => /^matriculas_para_importar_.*\.xlsx$/i.test(arquivo))
      .map((arquivo) => ({
        arquivo,
        mtimeMs: statSync(arquivo).mtimeMs,
      }))
      .sort((a, b) => b.mtimeMs - a.mtimeMs)

    return candidatos[0]?.arquivo ?? null
  } catch {
    return null
  }
}

function gerarEmailUnico(nome: string): string {
  for (let tentativa = 0; tentativa < 20; tentativa++) {
    const provedor = faker.helpers.arrayElement(EMAIL_PROVEDORES)
    const email = gerarEmail(nome, provedor)
    if (!emailSet.has(email)) {
      emailSet.add(email)
      return email
    }
  }
  const [primeiro] = nome.toLowerCase().split(' ')
  return `${normalizar(primeiro)}.${faker.string.alphanumeric(8)}@${faker.helpers.arrayElement(EMAIL_PROVEDORES)}`
}

// ============================================================================
// GERAÇÃO DAS LINHAS DE FREQUÊNCIA
// ============================================================================

/**
 * Gera as linhas da planilha seguindo o formato de colunas da frequência.
 * Cada estudante aparece múltiplas vezes (uma por UC), simulando
 * o cenário real de um aluno cursando várias disciplinas.
 */
function gerarLinhas(
  quantidade: number,
  errosConfig: ErrosConfig,
  poolEstudantes: DadosEstudante[],
): LinhaFrequencia[] {
  const linhas: LinhaFrequencia[] = []

  // Cada estudante pode cursar no máximo UNIDADES_CURRICULARES UCs distintas.
  // Com o pool vindo do arquivo de matrículas, o tamanho é independente da
  // quantidade pedida — limita o alvo para não entrar em loop infinito.
  const capacidadeMaxima = poolEstudantes.length * UNIDADES_CURRICULARES.length
  const totalAlvo = Math.min(quantidade, capacidadeMaxima)

  if (totalAlvo < quantidade) {
    console.warn(
      `⚠️  Pool de ${poolEstudantes.length} estudantes limita a geração a ${capacidadeMaxima} ` +
        'linhas (30 UCs por estudante). Gerando o máximo possível.',
    )
  }

  process.stdout.write(
    `📚 Gerando ${totalAlvo} linhas de frequência (${poolEstudantes.length} estudantes)...\n`,
  )

  // Pré-calcula quais linhas serão afetadas por cada tipo de erro
  const linhasComErro = new Map<string, Set<number>>()

  for (const injector of ERROR_INJECTORS) {
    const pct = errosConfig[injector.flag] ?? 0

    if (pct <= 0) continue

    const quantidadeErros = Math.floor((quantidade * pct) / 100)
    const indices = new Set<number>()

    while (indices.size < quantidadeErros) {
      indices.add(randomInt(0, quantidade - 1))
    }

    linhasComErro.set(injector.flag, indices)
  }

  // Cada estudante recebe um lote de 3-8 UCs antes de passar ao próximo.
  // Isso cria variação realista: um aluno aparece em múltiplas disciplinas.
  const usedCombinations = new Set<string>()
  let totalGeradas = 0
  let estudanteIdx = 0
  let inicioDoCiclo = 0

  while (totalGeradas < totalAlvo) {
    const estudante = poolEstudantes[estudanteIdx % poolEstudantes.length]
    estudanteIdx++

    // Ciclo completo do pool sem gerar nenhuma linha nova → pool saturado
    if (estudanteIdx % poolEstudantes.length === 0) {
      if (totalGeradas === inicioDoCiclo) break
      inicioDoCiclo = totalGeradas
    }

    // Filtra UCs que este estudante ainda não tem
    const ucsDisponiveis = UNIDADES_CURRICULARES.filter((uc) => {
      const key = `${estudante.matricula}|${uc}`
      return !usedCombinations.has(key)
    })

    // Se este estudante já tem todas as 30 UCs, pula
    if (ucsDisponiveis.length === 0) continue

    // Define quantas UCs este estudante vai pegar neste lote (3-8)
    const maxUcsNoLote = Math.min(
      randomInt(UCs_POR_ESTUDANTE_MIN, UCs_POR_ESTUDANTE_MAX),
      ucsDisponiveis.length,
    )

    const ucs = faker.helpers.arrayElements(ucsDisponiveis, maxUcsNoLote)

    for (const uc of ucs) {
      if (totalGeradas >= totalAlvo) break

      const key = `${estudante.matricula}|${uc}`
      usedCombinations.add(key)

      const professor = faker.helpers.arrayElement(PROFESSORES)
      const situacaoUC = faker.helpers.arrayElement(SITUACOES_UC)
      const classe = faker.helpers.arrayElement(CLASSES)
      const coordenacao = estudante.coordenacao

      // Gera dados realistas de faltas
      const aulasPeriodo = randomInt(20, 80)
      const faltas = randomInt(0, Math.min(aulasPeriodo, randomInt(0, 20)))
      const percentualFaltasPeriodo =
        aulasPeriodo > 0 ? Number.parseFloat(((faltas / aulasPeriodo) * 100).toFixed(2)) : 0

      const quantidadeAulas = randomInt(aulasPeriodo, aulasPeriodo + 30)
      const percentualFaltasTotal =
        quantidadeAulas > 0 ? Number.parseFloat(((faltas / quantidadeAulas) * 100).toFixed(2)) : 0

      const linha: LinhaFrequencia = {
        aulas_periodo: String(aulasPeriodo),
        campus: estudante.campus,
        classe,
        coordenacao,
        curso: estudante.curso,
        email_institucional: estudante.email,
        estudante: estudante.nome,
        faltas: String(faltas),
        matricula: estudante.matricula,
        percentual_faltas_no_periodo: percentualFaltasPeriodo.toFixed(2).replace('.', ','),
        percentual_faltas_total: percentualFaltasTotal.toFixed(2).replace('.', ','),
        professor: professor.toUpperCase(),
        quantidade_aulas: String(quantidadeAulas),
        situacao_uc: situacaoUC,
        unidade_curricular: uc,
      }

      // Aplica erros configurados nesta linha
      for (const injector of ERROR_INJECTORS) {
        const indices = linhasComErro.get(injector.flag)

        if (indices?.has(totalGeradas)) {
          injector.inject(linha)
        }
      }

      linhas.push(linha)
      totalGeradas++

      process.stdout.write(`\r   🔄 ${totalGeradas}/${totalAlvo}`)
    }
  }

  process.stdout.write('\n\n')
  return linhas
}

/**
 * Gera o pool de estudantes que será reutilizado, cada um aparecendo em
 * várias UCs (disciplinas). Isso simula o cenário real onde um estudante
 * cursa múltiplas disciplinas por período.
 */
function gerarPoolEstudantes(tamanho: number): DadosEstudante[] {
  const pool: DadosEstudante[] = []
  const poolSet = new Set<string>()
  let idx = 0

  // Primeiro usa os nomes curados
  for (const nome of NOMES_CURADORIA) {
    if (pool.length >= tamanho) break
    poolSet.add(nome)
    const email = gerarEmailUnico(nome)
    const anoMatricula = randomInt(2022, 2026)
    const semestreMatricula = randomInt(1, 2)
    pool.push({
      campus: 'Campus Naviraí',
      coordenacao: faker.helpers.arrayElement(COORDENACOES),
      curso: `Curso Superior de ${faker.helpers.arrayElement(CURSOS)}`,
      email,
      matricula: `${anoMatricula}.${semestreMatricula}.${String(++idx).padStart(4, '0')}`,
      nome: nome.toUpperCase(),
    })
  }

  // Completa com faker pt_BR até atingir o tamanho desejado
  const maxAttempts = tamanho * 10
  let attempts = 0

  while (pool.length < tamanho) {
    if (++attempts > maxAttempts) break

    const nome = `${faker.person.firstName()} ${faker.person.lastName()}`

    if (!poolSet.has(nome)) {
      poolSet.add(nome)
      const email = gerarEmailUnico(nome)
      const anoMatricula = randomInt(2022, 2026)
      const semestreMatricula = randomInt(1, 2)
      pool.push({
        campus: 'Campus Naviraí',
        coordenacao: faker.helpers.arrayElement(COORDENACOES),
        curso: `Curso Superior de ${faker.helpers.arrayElement(CURSOS)}`,
        email,
        matricula: `${anoMatricula}.${semestreMatricula}.${String(++idx).padStart(4, '0')}`,
        nome: nome.toUpperCase(),
      })
    }
  }

  return pool
}

// ============================================================================
// GRAVAÇÃO DA PLANILHA
// ============================================================================

function gerarXLSX(linhas: LinhaFrequencia[]): void {
  process.stdout.write('📝 Montando planilha...\n')

  const wsData: string[][] = [[...CABECALHOS]]

  for (const linha of linhas) {
    const row = CABECALHOS.map((col) => linha[col] ?? '')
    wsData.push(row)
  }

  const ws = XLSX.utils.aoa_to_sheet(wsData)

  ws['!cols'] = CABECALHOS.map((header) => ({
    wch: Math.max(header.length + 2, 12),
  }))

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Frequências')

  process.stdout.write(`💾 Escrevendo ${ARQUIVO_SAIDA}...\n`)
  XLSX.writeFile(wb, ARQUIVO_SAIDA)

  process.stdout.write('✅ Planilha salva!\n')
}

function main() {
  console.log('')
  console.log('╔═══════════════════════════════════════════════════════════════╗')
  console.log('║     GERADOR DE PLANILHA XLSX PARA IMPORTAÇÃO FREQUÊNCIAS    ║')
  console.log('╚═══════════════════════════════════════════════════════════════╝')
  console.log('')
  // Resolve o pool de estudantes (arquivo de matrículas ou fallback aleatório)
  const poolEstudantes = obterPoolEstudantes(QUANTIDADE)

  console.log('📋 Configuração:')
  console.log(`   Quantidade:         ${QUANTIDADE} linhas`)
  console.log(`   Saída:              ${ARQUIVO_SAIDA}`)
  console.log(`   Colunas:            ${CABECALHOS.length} (formato do sistema)`)
  console.log(`   UCs/estudante:      ${UCs_POR_ESTUDANTE_MIN}-${UCs_POR_ESTUDANTE_MAX} por lote`)
  console.log(`   Fonte estudantes:   ${poolEstudantes.fonte}`)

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

  process.stdout.write('🔨 Gerando dados...\n\n')
  const linhas = gerarLinhas(QUANTIDADE, CLI_ERRORS, poolEstudantes.pool)

  gerarXLSX(linhas)

  const duration = Date.now() - startTime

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
    const sit = linha.situacao_uc ?? 'N/A'
    contagemSituacao.set(sit, (contagemSituacao.get(sit) ?? 0) + 1)
  }

  console.log(`   Por situação UC:`)
  for (const [situacao, count] of [...contagemSituacao.entries()].sort((a, b) => b[1] - a[1])) {
    const pct = ((count / linhas.length) * 100).toFixed(1)
    console.log(`      - ${situacao}: ${count} (${pct}%)`)
  }

  // Contagem por UC
  const contagemUC = new Map<string, number>()
  for (const linha of linhas) {
    const uc = linha.unidade_curricular ?? 'N/A'
    contagemUC.set(uc, (contagemUC.get(uc) ?? 0) + 1)
  }

  console.log(`   Unidades curriculares distintas: ${contagemUC.size}`)

  // Quantos estudantes distintos foram gerados (por código de matrícula, já
  // que o arquivo de matrículas pode repetir nomes)
  const estudantesDistintos = new Set(linhas.map((l) => l.matricula))
  console.log(`   Estudantes distintos: ${estudantesDistintos.size}`)

  // Média de UCs por estudante
  const ucsPorEstudante = new Map<string, number>()
  for (const linha of linhas) {
    const matricula = linha.matricula || 'N/A'
    ucsPorEstudante.set(matricula, (ucsPorEstudante.get(matricula) ?? 0) + 1)
  }
  const media = [...ucsPorEstudante.values()].reduce((a, b) => a + b, 0) / ucsPorEstudante.size
  console.log(`   Média UCs/estudante: ${media.toFixed(1)}`)

  console.log(`   Duração:            ${duration}ms`)
  console.log('')
  console.log('✅ Planilha gerada com sucesso!')
  console.log(`   Envie ${ARQUIVO_SAIDA} para o endpoint de importação de frequências.`)
  console.log('')
}

// ============================================================================
// RESOLUÇÃO DO POOL DE ESTUDANTES
// ============================================================================

/**
 * Resolve o pool de estudantes usado na geração, em ordem de prioridade:
 * 1. Flag --arquivo-matriculas (o arquivo precisa existir)
 * 2. Arquivo matriculas_para_importar_*.xlsx mais recente (auto-detectado)
 * 3. Fallback: pool aleatório via faker (com aviso)
 */
function obterPoolEstudantes(quantidade: number): { fonte: string; pool: DadosEstudante[] } {
  if (CLI_ARQUIVO_MATRICULAS) {
    const pool = carregarEstudantesDoArquivoMatriculas(CLI_ARQUIVO_MATRICULAS)
    return { fonte: `arquivo: ${CLI_ARQUIVO_MATRICULAS}`, pool }
  }

  const detectado = detectarArquivoMatriculasMaisRecente()

  if (detectado) {
    const pool = carregarEstudantesDoArquivoMatriculas(detectado)
    return { fonte: `arquivo detectado: ${detectado}`, pool }
  }

  console.warn('')
  console.warn('\x1b[33m ⚠️  Nenhum arquivo matriculas_para_importar_*.xlsx encontrado.\x1b[0m')
  console.warn('   Gerando estudantes aleatórios — a importação de frequências pode')
  console.warn('   falhar com "Matrícula não encontrada". Gere e importe as matrículas')
  console.warn('   primeiro, ou use --arquivo-matriculas <caminho>.')
  console.warn('')

  const pool = gerarPoolEstudantes(calcularTamanhoPool(quantidade))
  return { fonte: 'aleatório (faker)', pool }
}

// ============================================================================
// MAIN
// ============================================================================

main()
