/**
 * Gera um arquivo XLSX com dados de matrículas para teste da importação.
 *
 * Uso:
 *   bun run scripts/gerar-xlsx.ts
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

/** Quantidade de linhas de matrícula a gerar. */
const QUANTIDADE = 10_000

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
 * risco de jubilamento.
 */
function gerarLinhas(quantidade: number): LinhaMatricula[] {
  resetEmailSet()
  const linhas: LinhaMatricula[] = []
  let codigoIndex = 1

  process.stdout.write('👤 Gerando estudantes...\n')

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

    linhas.push({
      atividade_complementar: situacaoParaLabelBooleano(
        faker.datatype.boolean({ probability: 0.3 }),
      ),
      campus: 'Campus Naviraí',
      celular: formatCelular(),
      coordenacao: faker.helpers.arrayElement(COORDENACOES),
      curso: `Curso Superior de ${curso.nome}`,
      data_de_ingresso: formatarData(dataIngresso),
      data_provavel_conclusao: formatarData(dataConclusao),
      email_institucional: gerarEmailUnico(nome),
      estagio: situacaoParaLabelBooleano(faker.datatype.boolean({ probability: 0.15 })),
      integralizacao_porcentagem_disciplinas: `${integralizacao}.${String(integralizacao >= 100 ? 0 : randomInt(0, 99)).padStart(2, '0')}%`,
      matricula: `${currentYear}.${entrySemester}.${String(codigoIndex).padStart(4, '0')}`,
      matriz_de_vinculo: String(curso.matrizVinculo),
      nome_estudante: nome.toUpperCase(),
      nome_social: faker.helpers.maybe(() => faker.person.firstName(), { probability: 0.08 }) ?? '',
      periodo_atual: String(periodoAtual),
      periodo_entrada: `${entryYear}/${entrySemester}`,
      polo: '',
      situacao,
      tcc: situacaoParaLabelBooleano(faker.datatype.boolean({ probability: 0.1 })),
      ultima_modificacao_status: temModificacao
        ? formatarData(faker.date.recent({ days: 90 }))
        : '',
    })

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
  console.log('║        GERADOR DE PLANILHA XLSX PARA IMPORTAÇÃO             ║')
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
  console.log('')

  const startTime = Date.now()

  // Gera as linhas
  process.stdout.write('🔨 Gerando dados...\n\n')
  const linhas = gerarLinhas(QUANTIDADE)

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

function situacaoParaLabelBooleano(valor: boolean): 'Não' | 'Sim' {
  return valor ? 'Sim' : 'Não'
}

main()
