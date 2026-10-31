/**
 * Gera um arquivo XLSX com dados de estágios para teste da importação.
 *
 * Uso:
 *   bun run scripts/gerar-xlsx-estagios.ts [quantidade] [flags]
 *   bun run gerar:estagios -- [quantidade] [flags]      # via script do package.json
 *
 * Exemplos:
 *   bun run gerar:estagios                              # 200 linhas (padrão)
 *   bun run gerar:estagios -- 1000                      # 1.000 linhas
 *   bun run gerar:estagios -- 500 --erro-id 5           # 5% com ID inválido
 *   bun run gerar:estagios -- --erro-estudante 3 --erro-inicio 10
 *
 * Flags de erro (percentual 0-100):
 *   --erro-id           ID externo vazio ou inválido
 *   --erro-estudante    Nome do estudante vazio
 *   --erro-tipo         Tipo de estágio vazio
 *   --erro-inicio       Data de início inválida ou vazia
 *   --erro-previsao     Data de previsão de encerramento inválida
 *   --erro-fechamento   Data de fechamento inválida
 *   --erro-plano        Lançamento do plano de atividades inválido
 *   --erro-carga        Carga horária inválida (negativa/texto)
 *
 * O arquivo gerado replica EXATAMENTE o formato do relatório de origem
 * (estagio.xlsx), incluindo as particularidades reais:
 *   - cabeçalhos de situação: "Situ. Estágio " e "Situ. Curso "
 *   - carga horária numa coluna SEM cabeçalho (12ª posição, título vazio)
 *   - coluna "Ações" presente porém vazia
 * Podendo ser enviado diretamente no endpoint de importação.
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
const ARQUIVO_SAIDA_TEMPLATE = 'estagios_para_importar_{{timestamp}}.xlsx'

const ARQUIVO_SAIDA = ARQUIVO_SAIDA_TEMPLATE.replace(
  '{{timestamp}}',
  new Date()
    .toISOString()
    .replace(/[:-]/g, '')
    .replace(/\.\d{3}Z/, ''),
)

/** Usar formato brasileiro DD/MM/YYYY nas datas (true) ou ISO YYYY-MM-DD (false) */
const USAR_DATAS_BR = true

/** Percentual de estágios com data de fechamento (finalizados) */
const PERCENTUAL_FINALIZADOS = 40

/** Percentual de estágios com previsão de encerramento preenchida */
const PERCENTUAL_COM_PREVISAO = 90

// ============================================================================
// DEFINIÇÃO DAS COLUNAS — 1:1 com o estagio.xlsx real
// ============================================================================

interface ColunaXlsx {
  /** Valor no cabeçalho da célula (null = coluna real sem título da carga horária) */
  cabecalho: null | string
  /** Nome do campo na linha gerada */
  campo: string
}

/**
 * Ordem posicional exata do relatório real:
 * a 12ª coluna fica SEM cabeçalho (a carga horária vai na célula vazia).
 */
const COLUNAS: ColunaXlsx[] = [
  { cabecalho: 'ID', campo: 'id_externo' },
  { cabecalho: 'Campus', campo: 'campus' },
  { cabecalho: 'Curso', campo: 'curso' },
  { cabecalho: 'Estudante', campo: 'estudante' },
  { cabecalho: 'Orientador', campo: 'orientador' },
  { cabecalho: 'Convênio', campo: 'convenio' },
  { cabecalho: 'Tipo', campo: 'tipo' },
  { cabecalho: 'Data de início', campo: 'data_de_inicio' },
  { cabecalho: 'Data de Previsão de Encerramento', campo: 'data_previsao_encerramento' },
  {
    cabecalho: 'Lançamento Plano de Atividades/ Avaliação',
    campo: 'lancamento_plano_atividades',
  },
  { cabecalho: 'Data Fechamento', campo: 'data_fechamento' },
  { cabecalho: null, campo: 'carga_horaria' },
  // Cabeçalhos de situação com espaço à direita, como no relatório real
  { cabecalho: 'Situ. Estágio ', campo: 'situ_estagio' },
  { cabecalho: 'Situ. Curso ', campo: 'situ_curso' },
  { cabecalho: 'Ações', campo: 'acoes' },
]

// ============================================================================
// CONFIGURAÇÃO DE ERROS — argumentos via CLI
// ============================================================================

/**
 * Tipos de erro que o sistema tolera (registra e continua).
 * Cada entrada define: flag CLI, descrição e função que corrompe a linha.
 */
interface ErrorInjector {
  flag: string
  inject: (linha: LinhaEstagio) => void
  label: string
}

const ERROR_INJECTORS: ErrorInjector[] = [
  {
    flag: 'erro-id',
    inject: (linha) => {
      linha.id_externo = ''
    },
    label: 'ID externo vazio ou inválido',
  },
  {
    flag: 'erro-estudante',
    inject: (linha) => {
      linha.estudante = ''
    },
    label: 'Nome do estudante vazio',
  },
  {
    flag: 'erro-tipo',
    inject: (linha) => {
      linha.tipo = ''
    },
    label: 'Tipo de estágio vazio',
  },
  {
    flag: 'erro-inicio',
    inject: (linha) => {
      linha.data_de_inicio = 'data_invalida'
    },
    label: 'Data de início inválida ou vazia',
  },
  {
    flag: 'erro-previsao',
    inject: (linha) => {
      linha.data_previsao_encerramento = '32/13/2026'
    },
    label: 'Data de previsão de encerramento inválida',
  },
  {
    flag: 'erro-fechamento',
    inject: (linha) => {
      linha.data_fechamento = 'fechamento_invalido'
    },
    label: 'Data de fechamento inválida',
  },
  {
    flag: 'erro-plano',
    inject: (linha) => {
      linha.lancamento_plano_atividades = 'Talvez'
    },
    label: 'Lançamento do plano de atividades inválido',
  },
  {
    flag: 'erro-carga',
    inject: (linha) => {
      linha.carga_horaria = '-12'
    },
    label: 'Carga horária inválida (negativa)',
  },
]

interface ErrosConfig {
  [flag: string]: number // percentual 0-100
}

function parseArgs(): { erros: ErrosConfig; quantidade: number } {
  const args = process.argv.slice(2)
  const erros: ErrosConfig = {}
  let quantidade = 200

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
\x1b[33mUso: bun run scripts/gerar-xlsx-estagios.ts [quantidade] [flags]\x1b[0m
\x1b[33m       bun run scripts/gerar-xlsx-estagios.ts --help\x1b[0m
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
 *   bun run scripts/gerar-xlsx-estagios.ts [quantidade] [flags]
 *
 * Flags:
 *   --erro-id <pct>
 *   --erro-estudante <pct>
 *   --erro-tipo <pct>
 *   --erro-inicio <pct>
 *   --erro-previsao <pct>
 *   --erro-fechamento <pct>
 *   --erro-plano <pct>
 *   --erro-carga <pct>
 *
 * Exemplos:
 *   bun run scripts/gerar-xlsx-estagios.ts 500 --erro-id 5 --erro-estudante 3
 *   bun run scripts/gerar-xlsx-estagios.ts --erro-carga 10
 */
function showHelp(): never {
  const erroFlags = ERROR_INJECTORS.map(
    (e) => `  \x1b[36m--${e.flag}\x1b[0m <pct>\t${e.label}`,
  ).join('\n')

  console.log(`
\x1b[1mGERADOR DE PLANILHA XLSX PARA IMPORTAÇÃO DE ESTÁGIOS\x1b[0m

\x1b[33mUso:\x1b[0m
  bun run scripts/gerar-xlsx-estagios.ts [quantidade] [flags]
  bun run gerar:estagios -- [quantidade] [flags]

\x1b[33mArgumentos:\x1b[0m
  \x1b[36mquantidade\x1b[0m          Número de linhas a gerar (padrão: 200)

\x1b[33mFlags de erro (percentual 0-100):\x1b[0m
${erroFlags}

\x1b[33mExemplos:\x1b[0m
  bun run gerar:estagios                            ${'# 200 linhas (padrão)'}
  bun run gerar:estagios -- 1000                    ${'# 1.000 linhas'}
  bun run gerar:estagios -- 500 --erro-id 5         ${'# 5% com ID inválido'}
  bun run gerar:estagios -- --erro-estudante 3 --erro-inicio 10
`)
  process.exit(0)
}

const { erros: CLI_ERRORS, quantidade: QUANTIDADE } = parseArgs()

// ============================================================================
// CONSTANTES
// ============================================================================

/** Cursos com código, no formato "código - nome" do relatório real */
const CURSOS = [
  { codigo: '097', nome: 'Tecnologia em Análise e Desenvolvimento de Sistemas' },
  { codigo: '098', nome: 'Técnico em Informática para Internet' },
  { codigo: '101', nome: 'Tecnologia em Gestão Ambiental' },
  { codigo: '102', nome: 'Bacharelado em Administração' },
  { codigo: '103', nome: 'Licenciatura em Pedagogia' },
  { codigo: '104', nome: 'Tecnologia em Processos Gerenciais' },
  { codigo: '105', nome: 'Bacharelado em Enfermagem' },
  { codigo: '106', nome: 'Técnico em Alimentos' },
] as const

const TIPOS = ['Obrigatório', 'Não Obrigatório'] as const

/** Pesos de distribuição do tipo (60% obrigatório) */
const TIPOS_WEIGHTED = [
  { value: TIPOS[0], weight: 60 },
  { value: TIPOS[1], weight: 40 },
]

const CONVENIOS = [
  'Estágio Interno - Edital nº 010/2023',
  'Estágio Remunerado Não Obrigatório no IFMS',
  'Estágio Não Remunerado Não Obrigatório no IFMS',
  'Estágio Externo - Convênio Municipal de Saúde',
  'Estágio Externo - Convênio com empresa privada',
  'Estágio Interno - Edital nº 004/2024',
] as const

const SITUACOES_ESTAGIO = ['Iniciado', 'Finalizado', 'Suspenso', 'Rescindido'] as const

/** Pesos para os NÃO finalizados — "Finalizado" entra apenas via
 * PERCENTUAL_FINALIZADOS, sempre com data de fechamento */
const SITUACOES_ESTAGIO_WEIGHTED = [
  { value: SITUACOES_ESTAGIO[0], weight: 75 },
  { value: SITUACOES_ESTAGIO[2], weight: 13 },
  { value: SITUACOES_ESTAGIO[3], weight: 12 },
]

const SITUACOES_CURSO = ['Concluído', 'Em curso', 'Trancado', 'Evadido'] as const

const SITUACOES_CURSO_WEIGHTED = [
  { value: SITUACOES_CURSO[0], weight: 45 },
  { value: SITUACOES_CURSO[1], weight: 45 },
  { value: SITUACOES_CURSO[2], weight: 6 },
  { value: SITUACOES_CURSO[3], weight: 4 },
]

const ORIENTADORES = [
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
] as const

const CAMPUS = ['NV', 'AQ', 'DO', 'NA', 'JM'] as const

/** Cargas horárias típicas de estágio no IFMS */
const CARGAS_HORARIAS = [
  { value: 120, weight: 20 },
  { value: 180, weight: 40 },
  { value: 240, weight: 25 },
  { value: 300, weight: 15 },
]

// ============================================================================
// HELPERS
// ============================================================================

interface LinhaEstagio {
  [campo: string]: string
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

/**
 * Gera as linhas da planilha seguindo o formato do estagio.xlsx real.
 * Gera dados diversificados com faker pt_BR, incluindo estágios finalizados
 * (com fechamento) e erros de validação configuráveis.
 */
function gerarLinhas(quantidade: number, errosConfig: ErrosConfig): LinhaEstagio[] {
  const linhas: LinhaEstagio[] = []

  process.stdout.write('🏢 Gerando estágios...\n')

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

  const currentYear = new Date().getFullYear()

  // ID externo sequencial a partir de 5.000 — os IDs reais são grandes e pouco
  // frequentes; sequência garante unicidade dentro do próprio arquivo
  let idExterno = 5_000

  for (let i = 0; i < quantidade; i++) {
    idExterno += randomInt(1, 12)

    const curso = faker.helpers.arrayElement(CURSOS)
    const dataInicio = new Date(currentYear - randomInt(0, 2), randomInt(0, 11), randomInt(1, 28))
    const isFinalizado = faker.datatype.boolean({ probability: PERCENTUAL_FINALIZADOS / 100 })

    // Previsão: ~6-12 meses depois do início; fechamento: durante o estágio
    const dataPrevisao = new Date(dataInicio)
    dataPrevisao.setMonth(dataPrevisao.getMonth() + randomInt(6, 12))

    const dataFechamento = new Date(dataInicio)
    dataFechamento.setMonth(dataFechamento.getMonth() + randomInt(3, 9))

    const temPrevisao = faker.datatype.boolean({ probability: PERCENTUAL_COM_PREVISAO / 100 })

    // Estudante: 70% curadoria realista via faker (nome completo), uppercase
    // como o relatório real ("JOE DAWN" sai do sistema de origem em caixa alta)
    const estudante = `${faker.person.firstName()} ${faker.person.lastName()}`.toUpperCase()

    const linha: LinhaEstagio = {
      // Coluna "Ações" sempre vazia no relatório real
      acoes: '',
      campus: faker.helpers.arrayElement(CAMPUS),
      carga_horaria: String(faker.helpers.weightedArrayElement(CARGAS_HORARIAS)),
      convenio: faker.helpers.arrayElement(CONVENIOS),
      curso: `${curso.codigo} - ${curso.nome}`,
      data_de_inicio: formatarData(dataInicio),
      data_fechamento: isFinalizado ? formatarData(dataFechamento) : '',
      data_previsao_encerramento: temPrevisao ? formatarData(dataPrevisao) : '',
      estudante,
      id_externo: String(idExterno),
      lancamento_plano_atividades: faker.helpers.maybe(() => 'Sim', { probability: 0.8 }) ?? '',
      orientador: faker.helpers.arrayElement(ORIENTADORES).toUpperCase(),
      situ_curso: faker.helpers.weightedArrayElement(SITUACOES_CURSO_WEIGHTED),
      situ_estagio: isFinalizado
        ? 'Finalizado'
        : faker.helpers.weightedArrayElement(SITUACOES_ESTAGIO_WEIGHTED),
      tipo: faker.helpers.weightedArrayElement(TIPOS_WEIGHTED),
    }

    // Injeta erros configurados (para testar tolerância do sistema)
    for (const injector of ERROR_INJECTORS) {
      if (linhasComErro.get(injector.flag)?.has(i)) {
        injector.inject(linha)
      }
    }

    linhas.push(linha)
  }

  return linhas
}

function gerarXLSX(linhas: LinhaEstagio[]): void {
  process.stdout.write('📝 Montando planilha...\n')

  // Cabeçalho posicional 1:1 com o relatório real — a 12ª célula fica vazia
  const wsData: (null | string)[][] = [COLUNAS.map((col) => col.cabecalho)]

  for (const linha of linhas) {
    wsData.push(COLUNAS.map((col) => linha[col.campo] ?? ''))
  }

  const ws = XLSX.utils.aoa_to_sheet(wsData)

  ws['!cols'] = COLUNAS.map((col) => ({
    wch: Math.max((col.cabecalho ?? 'Carga Horária').length + 2, 12),
  }))

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Estágios')

  process.stdout.write(`💾 Escrevendo ${ARQUIVO_SAIDA}...\n`)
  XLSX.writeFile(wb, ARQUIVO_SAIDA)

  process.stdout.write('✅ Planilha salva!\n')
}

// ============================================================================
// GRAVAÇÃO DA PLANILHA
// ============================================================================

function main(): void {
  console.log('')
  console.log('╔═══════════════════════════════════════════════════════════════╗')
  console.log('║     GERADOR DE PLANILHA XLSX PARA IMPORTAÇÃO DE ESTÁGIOS    ║')
  console.log('╚═══════════════════════════════════════════════════════════════╝')
  console.log('')
  console.log('📋 Configuração:')
  console.log(`   Quantidade:         ${QUANTIDADE} linhas`)
  console.log(`   Saída:              ${ARQUIVO_SAIDA}`)
  console.log(`   Colunas:            ${COLUNAS.length} (1:1 com estagio.xlsx real)`)
  console.log(`   Finalizados:        ${PERCENTUAL_FINALIZADOS}% dos estágios`)
  console.log(
    `   Datas BR:           ${USAR_DATAS_BR ? '✅ Sim (DD/MM/YYYY)' : '❌ Não (ISO YYYY-MM-DD)'}`,
  )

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

  // Contagem por situação do estágio
  const contagemSituacao = new Map<string, number>()
  for (const linha of linhas) {
    const sit = linha.situ_estagio || 'N/A'
    contagemSituacao.set(sit, (contagemSituacao.get(sit) ?? 0) + 1)
  }

  console.log(`   Por situação:`)
  for (const [situacao, count] of [...contagemSituacao.entries()].sort((a, b) => b[1] - a[1])) {
    const pct = ((count / linhas.length) * 100).toFixed(1)
    console.log(`      - ${situacao}: ${count} (${pct}%)`)
  }

  // Contagem por tipo
  const contagemTipo = new Map<string, number>()
  for (const linha of linhas) {
    const tipo = linha.tipo || 'N/A'
    contagemTipo.set(tipo, (contagemTipo.get(tipo) ?? 0) + 1)
  }

  console.log(`   Por tipo:`)
  for (const [tipo, count] of [...contagemTipo.entries()].sort((a, b) => b[1] - a[1])) {
    const pct = ((count / linhas.length) * 100).toFixed(1)
    console.log(`      - ${tipo}: ${count} (${pct}%)`)
  }

  const comFechamento = linhas.filter((l) => l.data_fechamento).length
  console.log(
    `   Com fechamento:     ${comFechamento} (${((comFechamento / linhas.length) * 100).toFixed(1)}%)`,
  )

  console.log(`   Duração:            ${duration}ms`)
  console.log('')
  console.log('✅ Planilha gerada com sucesso!')
  console.log(`   Envie ${ARQUIVO_SAIDA} para o endpoint de importação de estágios.`)
  console.log('')
}

function randomInt(min: number, max: number): number {
  return faker.number.int({ max, min })
}

main()
