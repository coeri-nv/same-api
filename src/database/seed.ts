import { faker } from '@faker-js/faker/locale/pt_BR'

import { env } from '@/env'
import { batchInsertWithReturning } from '@/utils/batch-insert'

import { closePool, db } from './client'
import { calendario, curso, estagio, estudante, frequencia, matricula } from './schema'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatCelular(): string {
  const ddd = randomInt(11, 99)
  const parte1 = randomInt(10000, 99999)
  const parte2 = randomInt(1000, 9999)
  return `(${ddd}) 9${parte1}-${parte2}`
}

function generateMatriculaCodigo(year: number, semester: number, index: number): string {
  return `${year}.${semester}.${String(index).padStart(4, '0')}`
}

function randomInt(min: number, max: number): number {
  return faker.number.int({ max, min })
}

// ---------------------------------------------------------------------------
// Nomes brasileiros (curadoria manual + geração via faker pt_BR)
// ---------------------------------------------------------------------------

const nomesCuradoria = [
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

const emailsProvedores = ['gmail.com', 'hotmail.com', 'outlook.com', 'yahoo.com.br', 'icloud.com']

function gerarEmail(nome: string): string {
  const [primeiro, ...resto] = nome.toLowerCase().split(' ')
  const ultimo = resto[resto.length - 1] || primeiro
  const provedor = faker.helpers.arrayElement(emailsProvedores)
  const formatos = [
    () => `${normalizar(primeiro)}.${normalizar(ultimo)}@${provedor}`,
    () => `${normalizar(primeiro)}${normalizar(ultimo)}@${provedor}`,
    () => `${normalizar(primeiro)}@${provedor}`,
    () => `${normalizar(primeiro)}_${normalizar(ultimo)}@${provedor}`,
    () => `${normalizar(primeiro)}${String(randomInt(1, 999))}@${provedor}`,
  ]
  return faker.helpers.arrayElement(formatos)()
}

function normalizar(valor: string): string {
  return valor
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]/g, '')
}

const emailsGerados = new Set<string>()

interface CalendarioSeed {
  dataFim: string
  dataInicio: string
  semestre: string
}

interface CursoSeed {
  matrizVinculo: number
  nome: string
  prazoIntegralizacaoSemestres: number
  prazoLimiteIntegralizacaoSemestres: number
}

function generateCalendarios(): CalendarioSeed[] {
  const currentYear = new Date().getFullYear()
  const calendarios: CalendarioSeed[] = []

  for (let ano = currentYear - 2; ano <= currentYear + 1; ano++) {
    calendarios.push({
      dataFim: `${ano}-06-30`,
      dataInicio: `${ano}-02-01`,
      semestre: `${ano}/1`,
    })
    calendarios.push({
      dataFim: `${ano}-12-31`,
      dataInicio: `${ano}-08-01`,
      semestre: `${ano}/2`,
    })
  }

  return calendarios
}

function generateCursos(): CursoSeed[] {
  return [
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
      nome: 'Engenharia Civil',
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
  ]
}

// ---------------------------------------------------------------------------
// Calendarios — padrão "2022/1", "2024/2" etc.
// ---------------------------------------------------------------------------

function generateEstudantes(count: number) {
  const nomesGerados = new Set<string>()
  const estudantes: Array<{
    celular: null | string
    email: string
    nome: string
    nomeSocial: null | string
  }> = []

  function maybeCelular(): null | string {
    return faker.helpers.maybe(formatCelular, { probability: 0.75 }) ?? null
  }

  function maybeNomeSocial(): null | string {
    return faker.helpers.maybe(() => faker.person.firstName(), { probability: 0.12 }) ?? null
  }

  // Primeiro usa os nomes curados
  for (const nome of nomesCuradoria) {
    if (estudantes.length >= count) break
    nomesGerados.add(nome)
    estudantes.push({
      celular: maybeCelular(),
      email: gerarEmailUnico(nome),
      nome: nome.toUpperCase(),
      nomeSocial: maybeNomeSocial(),
    })
  }

  // Depois gera o restante com faker pt_BR
  // Proteção contra loop infinito: se após 10× o count de tentativas não
  // conseguir nomes únicos, para e avisa (pode acontecer com counts muito
  // altos onde o faker pt_BR começa a colidir muito)
  const maxAttempts = count * 10
  let attempts = 0

  while (estudantes.length < count) {
    if (++attempts > maxAttempts) {
      console.warn(
        `⚠️  Atingido limite de tentativas para gerar nomes únicos. ` +
          `Gerados ${estudantes.length}/${count} estudantes.`,
      )
      break
    }

    const nome = `${faker.person.firstName()} ${faker.person.lastName()}`
    if (!nomesGerados.has(nome)) {
      nomesGerados.add(nome)
      estudantes.push({
        celular: maybeCelular(),
        email: gerarEmailUnico(nome),
        nome: nome.toUpperCase(),
        nomeSocial: maybeNomeSocial(),
      })
    }
  }

  return estudantes
}

function gerarEmailUnico(nome: string): string {
  for (let tentativa = 0; tentativa < 20; tentativa++) {
    const email = gerarEmail(nome)
    if (!emailsGerados.has(email)) {
      emailsGerados.add(email)
      return email
    }
  }
  // Fallback: adiciona uuid ao email
  const [primeiro] = nome.toLowerCase().split(' ')
  return `${normalizar(primeiro)}.${faker.string.alphanumeric(8)}@${faker.helpers.arrayElement(emailsProvedores)}`
}

// ---------------------------------------------------------------------------
// Matriculas
// ---------------------------------------------------------------------------

const SITUACOES = [
  'Em curso',
  'Trancado',
  'Integralizado em fase escolar',
  'Regime domiciliar',
  'Aluno especial',
  'Ouvinte',
] as const

// ---------------------------------------------------------------------------
// Unidades Curriculares (disciplinas)
// ---------------------------------------------------------------------------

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
] as const

const SITUACOES_UC = ['Em curso', 'Aprovado por Nota'] as const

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

// ---------------------------------------------------------------------------
// Estagios (tabela autônoma — relatório XLSX preservado como snapshot)
// ---------------------------------------------------------------------------

const TOTAL_ESTAGIOS = 80

const TIPOS_ESTAGIO = ['Obrigatório', 'Não Obrigatório'] as const
const TIPOS_ESTAGIO_WEIGHTED = [
  { value: TIPOS_ESTAGIO[0], weight: 60 },
  { value: TIPOS_ESTAGIO[1], weight: 40 },
]

const SITUACOES_ESTAGIO = ['Iniciado', 'Finalizado', 'Suspenso', 'Rescindido'] as const
const SITUACOES_ESTAGIO_WEIGHTED = [
  { value: SITUACOES_ESTAGIO[0], weight: 50 },
  { value: SITUACOES_ESTAGIO[1], weight: 35 },
  { value: SITUACOES_ESTAGIO[2], weight: 8 },
  { value: SITUACOES_ESTAGIO[3], weight: 7 },
]

const CONVENIOS_ESTAGIO = [
  'Estágio Interno - Edital nº 010/2023',
  'Estágio Remunerado Não Obrigatório no IFMS',
  'Estágio Não Remunerado Não Obrigatório no IFMS',
  'Estágio Externo - Convênio Municipal de Saúde',
  'Estágio Externo - Convênio com empresa privada',
  'Estágio Interno - Edital nº 004/2024',
] as const

const ORIENTADORES_ESTAGIO = [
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

const CARGAS_HORARIAS_ESTAGIO = [
  { value: 120, weight: 20 },
  { value: 180, weight: 40 },
  { value: 240, weight: 25 },
  { value: 300, weight: 15 },
]

// ---------------------------------------------------------------------------
// Matriculas em risco de jubilamento
// ---------------------------------------------------------------------------

interface CursoSeedComId extends CursoSeed {
  id: string
}

interface FrequenciaInsert {
  aulasPeriodo: number
  classe: null | string
  cursoId: string
  emailInstitucional: null | string
  estudanteId: string
  faltas: number
  matriculaId: string
  percentualFaltasNoPeriodo: null | number
  percentualFaltasTotal: null | number
  professor: string
  quantidadeAulas: null | number
  situacaoUC: string
  unidadeCurricular: string
}

interface MatriculaSeedComId {
  atividadeComplementar: null | string
  codigoMatricula: string
  cursoId: string
  dataIngresso: string
  dataProvavelConclusao: string
  estagio: null | string
  estudanteId: string
  id: string
  integralizacaoPorcentagemDisciplinas: number
  periodoAtual: number
  periodoEntrada: string
  situacao: string
  tcc: null | string
  ultimaModificacaoStatus: Date | null
  updatedAt: Date
}

// ---------------------------------------------------------------------------
// Technical limits & validação para dados massivos
// ---------------------------------------------------------------------------
//
// Limites do PostgreSQL:
//   - Máx. parâmetros por query: 65.535 (wire protocol)
//     → Com BATCH_SIZE=50 e ~17 colunas na matrícula: 850 params/batch ✅
//     → Batch máximo seguro sem estourar: floor(65535 / colunas) ≈ 3800 linhas
//   - Máx. colunas por tabela: 1.600 (limitado pelo tamanho do tuple ~8KB)
//   - Máx. linhas por INSERT: não há limite explícito (só o de parâmetros)
//   - Espaço em disco: único limitante real para o volume total de dados
//
// Limites do Bun runtime:
//   - Máx. tamanho de array: 2³²-1 ≈ 4.3 bilhões de elementos
//   - Máx. string: ~4 GB (pode causar OOM em casos extremos)
//   - Memória heap padrão: ~4 GB (configurável via --max-old-space-size)
//
// Limites da geração de dados do seed:
//   - TOTAL_MATRICULAS ≤ TOTAL_ESTUDANTES × quant_cursos (12)
//     Pois a UNIQUE CONSTRAINT (estudante_id, curso_id) impede o mesmo
//     estudante de ter duas matrículas no mesmo curso.
//   - Geração de nomes: faker pt_BR tem milhares de combinações de
//     primeiro + último nome. Acima de ~50.000 o loop pode começar a
//     desacelerar devido a colisões no Set de nomes únicos.
//   - Emails únicos garantidos via Set + fallback com uuid.
// ---------------------------------------------------------------------------

/**
 * Gera registros de estágio fictícios, no mesmo formato do relatório XLSX
 * de origem ("estagio.xlsx"): ID externo sequencial, curso "código - nome",
 * tipo Obrigatório/Não Obrigatório e fechamento apenas para finalizados.
 */
function generateEstagios(cursos: CursoSeedComId[]): Array<{
  cargaHoraria: null | number
  codigoExterno: number
  convenio: null | string
  cursoCodigo: null | string
  cursoNome: null | string
  dataFechamento: null | string
  dataInicio: string
  dataPrevisaoEncerramento: null | string
  estudanteNome: string
  orientador: null | string
  planoAtividades: boolean | null
  situacao: string
  tipo: string
}> {
  const codigosCursos = new Map(cursos.map((c, idx) => [c.id, String(idx + 96).padStart(3, '0')]))
  const records: Array<{
    cargaHoraria: null | number
    codigoExterno: number
    convenio: null | string
    cursoCodigo: null | string
    cursoNome: null | string
    dataFechamento: null | string
    dataInicio: string
    dataPrevisaoEncerramento: null | string
    estudanteNome: string
    orientador: null | string
    planoAtividades: boolean | null
    situacao: string
    tipo: string
  }> = []

  // ID externo sequencial a partir de 5.000, como no relatório real
  let idExterno = 5_000
  const currentYear = new Date().getFullYear()

  for (let i = 0; i < TOTAL_ESTAGIOS; i++) {
    const curso = faker.helpers.arrayElement(cursos)
    idExterno += randomInt(1, 12)

    const dataInicio = new Date(currentYear - randomInt(0, 2), randomInt(0, 11), randomInt(1, 28))
    const situacao = faker.helpers.weightedArrayElement(SITUACOES_ESTAGIO_WEIGHTED)
    const isFinalizado = situacao === 'Finalizado'

    const dataPrevisao = new Date(dataInicio)
    dataPrevisao.setMonth(dataPrevisao.getMonth() + randomInt(6, 12))
    const dataFechamento = new Date(dataInicio)
    dataFechamento.setMonth(dataFechamento.getMonth() + randomInt(3, 9))

    records.push({
      cargaHoraria: faker.helpers.weightedArrayElement(CARGAS_HORARIAS_ESTAGIO),
      codigoExterno: idExterno,
      convenio: faker.helpers.arrayElement(CONVENIOS_ESTAGIO),
      cursoCodigo: codigosCursos.get(curso.id) ?? null,
      cursoNome: curso.nome,
      dataFechamento: isFinalizado ? dataFechamento.toISOString().split('T')[0] : null,
      dataInicio: dataInicio.toISOString().split('T')[0],
      dataPrevisaoEncerramento: dataPrevisao.toISOString().split('T')[0],
      estudanteNome: `${faker.person.firstName()} ${faker.person.lastName()}`.toUpperCase(),
      orientador: faker.helpers.arrayElement(ORIENTADORES_ESTAGIO),
      planoAtividades:
        faker.helpers.maybe(() => faker.datatype.boolean(), {
          probability: 0.8,
        }) ?? null,
      situacao,
      tipo: faker.helpers.weightedArrayElement(TIPOS_ESTAGIO_WEIGHTED),
    })
  }

  return records
}

// ---------------------------------------------------------------------------
// Frequencias
// ---------------------------------------------------------------------------

/**
 * Gera registros de frequência para uma amostra das matrículas.
 * Para cada matrícula selecionada, gera de 1 a 3 unidades curriculares
 * com dados realistas de faltas, aulas e percentuais.
 */
function generateFrequencias(matriculas: MatriculaSeedComId[]): FrequenciaInsert[] {
  const usedCombinations = new Set<string>()
  const records: FrequenciaInsert[] = []

  // Seleciona uma amostra representativa das matrículas
  const sampleSize = Math.min(Math.floor(matriculas.length * 0.15), 60)
  const step = Math.max(1, Math.floor(matriculas.length / sampleSize))
  const sampledMatriculas: MatriculaSeedComId[] = []

  for (let i = 0; i < matriculas.length && sampledMatriculas.length < sampleSize; i += step) {
    sampledMatriculas.push(matriculas[i])
  }

  for (const mat of sampledMatriculas) {
    // Cada matrícula tem de 1 a 3 UCs
    const ucCount = randomInt(1, 3)
    const shuffledUCs = faker.helpers.shuffle([...UNIDADES_CURRICULARES]).slice(0, ucCount)

    for (const uc of shuffledUCs) {
      const key = `${mat.id}:${uc}`
      if (usedCombinations.has(key)) continue
      usedCombinations.add(key)

      const aulasPeriodo = faker.helpers.arrayElement([36, 54, 60, 72, 80, 90])
      const faltas = randomInt(0, Math.min(aulasPeriodo, 25))
      const quantidadeAulas = aulasPeriodo + randomInt(0, 10)

      const percentualPeriodo = Number.parseFloat(((faltas / aulasPeriodo) * 100).toFixed(2))
      const percentualTotal = Number.parseFloat(
        ((faltas / Math.max(quantidadeAulas, 1)) * 100).toFixed(2),
      )

      const situacaoUC =
        faltas / aulasPeriodo > 0.25 ? 'Em curso' : faker.helpers.arrayElement([...SITUACOES_UC])

      const hasEmail = faker.datatype.boolean({ probability: 0.7 })

      records.push({
        aulasPeriodo,
        classe: faker.helpers.arrayElement(CLASSES),
        cursoId: mat.cursoId,
        emailInstitucional: hasEmail
          ? faker.internet.email({
              firstName: faker.person.firstName(),
              lastName: faker.person.lastName(),
              provider: 'instituicao.edu',
            })
          : null,
        estudanteId: mat.estudanteId,
        faltas,
        matriculaId: mat.id,
        percentualFaltasNoPeriodo: percentualPeriodo,
        percentualFaltasTotal: percentualTotal,
        professor: faker.helpers.arrayElement(PROFESSORES).toUpperCase(),
        quantidadeAulas,
        situacaoUC,
        unidadeCurricular: uc,
      })
    }
  }

  return records
}

function generateMatriculas(estudanteIds: string[], cursos: CursoSeedComId[], count: number) {
  const usedCombinations = new Set<string>()
  const cursoIds = cursos.map((c) => c.id)
  const matriculas: Array<{
    atividadeComplementar: null | string
    codigoMatricula: string
    cursoId: string
    dataIngresso: string
    dataProvavelConclusao: string
    estagio: null | string
    estudanteId: string
    integralizacaoPorcentagemDisciplinas: number
    periodoAtual: number
    periodoEntrada: string
    situacao: string
    tcc: null | string
    ultimaModificacaoStatus?: Date | null
  }> = []

  let codigoIndex = 1

  // --- Gera primeiro as matrículas em risco de jubilamento ---
  const { matriculas: matriculasEmRisco, nextCodeIndex } = gerarMatriculasEmRisco(
    estudanteIds,
    cursos,
    usedCombinations,
    codigoIndex,
  )
  codigoIndex = nextCodeIndex
  matriculas.push(...matriculasEmRisco)

  // --- Depois preenche o restante com matrículas aleatórias ---
  for (let i = matriculas.length; i < count; i++) {
    let estudanteId: string
    let cursoId: string
    let attempts = 0
    do {
      estudanteId = faker.helpers.arrayElement(estudanteIds)
      cursoId = faker.helpers.arrayElement(cursoIds)
      attempts++
    } while (usedCombinations.has(`${estudanteId}:${cursoId}`) && attempts < 50)

    if (attempts >= 50) {
      console.warn(
        `⚠️  Combinações estudante+curso esgotadas ou muito fragmentadas. ` +
          `Geradas ${matriculas.length}/${count} matrículas. ` +
          `Máximo possível: ~${estudanteIds.length * cursoIds.length}.`,
      )
      break
    }

    usedCombinations.add(`${estudanteId}:${cursoId}`)

    const currentYear = new Date().getFullYear()
    const entryYear = randomInt(currentYear - 5, currentYear)
    const entrySemester = randomInt(1, 2)
    const periodoEntrada = `${entryYear}/${entrySemester}`

    const anosCursados = currentYear - entryYear + (entrySemester === 1 ? 0 : 0.5)
    const periodoAtual = Math.min(Math.max(Math.floor(anosCursados * 2) + 1, 1), 10)

    const dataIngresso = new Date(entryYear, entrySemester === 1 ? 1 : 7, 1)

    // Data provável de conclusão baseada em 4 anos após ingresso
    const dataProvavelConclusao = (() => {
      const d = new Date(dataIngresso)
      d.setFullYear(d.getFullYear() + 4)
      return d.toISOString().split('T')[0]
    })()

    const situacaoWeights = [0.65, 0.1, 0.1, 0.05, 0.05, 0.05]
    const situacao = faker.helpers.weightedArrayElement(
      SITUACOES.map((s, idx) => ({ value: s, weight: situacaoWeights[idx] })),
    )

    const integralizacao = Math.min(Math.max(periodoAtual * randomInt(10, 15), 0), 100)
    const decimal = integralizacao === 100 ? 0 : randomInt(0, 99)

    // Situações diferentes de "Em curso" sempre têm ultimaModificacaoStatus preenchida
    // "Em curso" raramente tem — a data de modificação é definida só quando há alteração
    const ultimaModificacaoStatus =
      situacao !== 'Em curso'
        ? faker.date.recent({ days: 90 })
        : faker.datatype.boolean({ probability: 0.05 })
          ? faker.date.recent({ days: 90 })
          : null

    matriculas.push({
      atividadeComplementar: faker.helpers.arrayElement(['Concluído', 'Em curso', null]),
      codigoMatricula: generateMatriculaCodigo(entryYear, entrySemester, codigoIndex++),
      cursoId,
      dataIngresso: dataIngresso.toISOString().split('T')[0],
      dataProvavelConclusao,
      estagio: faker.helpers.arrayElement(['Concluído', 'Em curso', 'Não iniciado', null]),
      estudanteId,
      integralizacaoPorcentagemDisciplinas: Number.parseFloat(
        `${integralizacao}.${String(decimal).padStart(2, '0')}`,
      ),
      periodoAtual,
      periodoEntrada,
      situacao,
      tcc: faker.helpers.arrayElement(['Aprovado por Nota', 'Em curso', 'Concluído', null]),
      ultimaModificacaoStatus,
    })
  }

  return matriculas
}

// ---------------------------------------------------------------------------
// Estagios (gerador)
// ---------------------------------------------------------------------------

/**
 * Gera matrículas propositais de estudantes em risco de jubilamento:
 *
 *  - Situação "Em curso"
 *  - Já ultrapassaram o prazo normal de conclusão do curso
 *  - Possuem menos de 50% de integralização das disciplinas
 *
 * A regra de negócio é definida em/docs/regras/jubilamento-regra-01.md
 */
function gerarMatriculasEmRisco(
  estudanteIds: string[],
  cursos: CursoSeedComId[],
  usedCombinations: Set<string>,
  startCodeIndex: number,
): {
  matriculas: Array<{
    atividadeComplementar: null | string
    codigoMatricula: string
    cursoId: string
    dataIngresso: string
    dataProvavelConclusao: string
    estagio: null | string
    estudanteId: string
    integralizacaoPorcentagemDisciplinas: number
    periodoAtual: number
    periodoEntrada: string
    situacao: string
    tcc: null | string
    ultimaModificacaoStatus?: Date | null
  }>
  nextCodeIndex: number
} {
  const currentYear = new Date().getFullYear() // 2026
  const currentSemesterFirstHalf = 1
  const matriculas = []
  const cursoPorNome = new Map(cursos.map((c) => [c.nome, c]))

  // Índice auxiliar para percorrer estudantes sequencialmente
  let estudanteIdx = 0

  function proximoEstudanteDisponivel(cursoId: string): null | string {
    for (let tentativa = 0; tentativa < estudanteIds.length; tentativa++) {
      const eId = estudanteIds[estudanteIdx % estudanteIds.length]
      estudanteIdx++
      if (!usedCombinations.has(`${eId}:${cursoId}`)) return eId
    }
    return null
  }

  // --- Cenários de risco para cada curso ---
  // Escolhemos anos de entrada antigos o suficiente para que o
  // número de semestres decorridos > prazoIntegralizacaoSemestres
  const cenarios: Array<{
    cursoNome: string
    entrySemester: number
    entryYear: number
    integralizacao: number
  }> = [
    // Cursos com prazo 8 semestres (4 anos) — entradas em 2019/2020
    { cursoNome: 'Ciência da Computação', entrySemester: 1, entryYear: 2019, integralizacao: 35 },
    { cursoNome: 'Engenharia de Software', entrySemester: 2, entryYear: 2019, integralizacao: 28 },
    { cursoNome: 'Sistemas de Informação', entrySemester: 1, entryYear: 2020, integralizacao: 42 },
    { cursoNome: 'Administração', entrySemester: 1, entryYear: 2019, integralizacao: 32 },
    { cursoNome: 'Pedagogia', entrySemester: 1, entryYear: 2020, integralizacao: 38 },
    { cursoNome: 'Enfermagem', entrySemester: 2, entryYear: 2019, integralizacao: 30 },
    // Curso com prazo 4 semestres (2 anos) — entrada em 2022
    {
      cursoNome: 'Análise e Desenvolvimento de Sistemas',
      entrySemester: 1,
      entryYear: 2022,
      integralizacao: 18,
    },
    // Cursos com prazo 10 semestres (5 anos) — entradas em 2018/2019
    { cursoNome: 'Direito', entrySemester: 2, entryYear: 2018, integralizacao: 45 },
    { cursoNome: 'Psicologia', entrySemester: 1, entryYear: 2019, integralizacao: 38 },
    { cursoNome: 'Engenharia Civil', entrySemester: 1, entryYear: 2018, integralizacao: 30 },
    { cursoNome: 'Arquitetura e Urbanismo', entrySemester: 1, entryYear: 2019, integralizacao: 28 },
    // Curso com prazo 12 semestres (6 anos) — entrada em 2017
    { cursoNome: 'Medicina', entrySemester: 1, entryYear: 2017, integralizacao: 40 },
  ]

  for (const cenario of cenarios) {
    const curso = cursoPorNome.get(cenario.cursoNome)
    if (!curso) continue

    const estudanteId = proximoEstudanteDisponivel(curso.id)
    if (!estudanteId) continue

    usedCombinations.add(`${estudanteId}:${curso.id}`)

    const { entrySemester, entryYear, integralizacao } = cenario
    const periodoEntrada = `${entryYear}/${entrySemester}`

    // Calcula quantos semestres se passaram desde o ingresso
    const semestresDecorridos =
      (currentYear - entryYear) * 2 + (currentSemesterFirstHalf - entrySemester)

    const periodoAtual = Math.min(semestresDecorridos, 14)

    const dataIngresso = new Date(entryYear, entrySemester === 1 ? 1 : 7, 1)

    // dataProvavelConclusao baseada no prazo normal de integralização
    const conclusaoDate = new Date(dataIngresso)
    conclusaoDate.setMonth(conclusaoDate.getMonth() + curso.prazoIntegralizacaoSemestres * 6)

    const decimal = randomInt(0, 99)

    // Matrículas de risco estão todas em "Em curso", então ultimaModificacaoStatus fica null
    // (apenas algumas com data para exemplificar casos raros)
    const ultimaModificacaoStatus: Date | null =
      matriculas.length < 3 ? faker.date.recent({ days: 90 }) : null

    matriculas.push({
      atividadeComplementar: null,
      codigoMatricula: generateMatriculaCodigo(entryYear, entrySemester, startCodeIndex++),
      cursoId: curso.id,
      dataIngresso: dataIngresso.toISOString().split('T')[0],
      dataProvavelConclusao: conclusaoDate.toISOString().split('T')[0],
      estagio: null,
      estudanteId,
      integralizacaoPorcentagemDisciplinas: Number.parseFloat(
        `${integralizacao}.${String(decimal).padStart(2, '0')}`,
      ),
      periodoAtual,
      periodoEntrada,
      situacao: 'Em curso',
      tcc: null,
      ultimaModificacaoStatus,
    })
  }

  return { matriculas, nextCodeIndex: startCodeIndex }
}

// ---------------------------------------------------------------------------
// Main seed
// ---------------------------------------------------------------------------

/**
 * Valor máximo: 3578, Valor mínimo: 0
 */
const TOTAL_ESTUDANTES = 250
/**
 * Valor máximo: 37246, Valor mínimo: 0
 */
const TOTAL_MATRICULAS = 521

async function seed() {
  // Bloqueia execução em produção para evitar deletar dados reais
  if (env.NODE_ENV === 'production') {
    console.error(
      '\n❌ Seed bloqueado em modo production!\n' +
        '   Esta operação DELETARIA todos os dados do banco.\n' +
        `   NODE_ENV atual: ${env.NODE_ENV}\n` +
        '   Configure NODE_ENV=development ou test no .env para rodar o seed.\n',
    )
    await closePool()
    process.exit(1)
  }

  // Verifica disponibilidade do banco de dados antes de prosseguir
  try {
    await db.execute('SELECT 1')
    console.log('✅ Conexão com o banco de dados estabelecida')
  } catch {
    console.error(
      '\n❌ Banco de dados indisponível!\n' +
        '   Não foi possível conectar ao PostgreSQL.\n' +
        '   Verifique se:\n' +
        '     1. O servidor PostgreSQL está rodando\n' +
        '     2. A variável DATABASE_URL no .env está correta\n' +
        '     3. O banco de dados especificado existe\n' +
        '     4. As credenciais de acesso são válidas\n',
    )
    await closePool()
    process.exit(1)
  }

  try {
    console.log('🌱 Iniciando seed do banco...\n')

    // Clean all tables (order matters due to FK constraints)
    await db.delete(frequencia)
    await db.delete(estagio)
    await db.delete(matricula)
    await db.delete(estudante)
    await db.delete(curso)
    await db.delete(calendario)
    console.log('✅ Tabelas limpas\n')

    // Seed Calendarios
    const calendariosData = generateCalendarios()
    console.log('📅 Inserindo calendários...')
    const insertedCalendarios = await batchInsertWithReturning(calendario, calendariosData, {
      showProgress: true,
    })

    // Seed Cursos
    const cursosData = generateCursos()
    console.log('📚 Inserindo cursos...')
    const insertedCursos = await batchInsertWithReturning(curso, cursosData, {
      showProgress: true,
    })

    // Seed Estudantes
    const estudantesData = generateEstudantes(TOTAL_ESTUDANTES)
    console.log('👤 Inserindo estudantes...')
    const insertedEstudantes = await batchInsertWithReturning(estudante, estudantesData, {
      showProgress: true,
    })

    // Seed Matriculas
    const estudanteIds = insertedEstudantes.map((e) => e.id)
    const cursosComId = insertedCursos.map((c) => ({
      id: c.id,
      matrizVinculo: c.matrizVinculo,
      nome: c.nome,
      prazoIntegralizacaoSemestres: c.prazoIntegralizacaoSemestres,
      prazoLimiteIntegralizacaoSemestres: c.prazoLimiteIntegralizacaoSemestres,
    }))

    // Validação: verifica se TOTAL_MATRICULAS não excede o máximo possível
    // devido à UNIQUE CONSTRAINT (estudante_id, curso_id)
    const MAX_MATRICULAS_POSSIVEIS = estudanteIds.length * cursosComId.length
    const matriculasAlvo = Math.min(TOTAL_MATRICULAS, MAX_MATRICULAS_POSSIVEIS)
    if (TOTAL_MATRICULAS > MAX_MATRICULAS_POSSIVEIS) {
      console.warn(
        `\n ⚠️  TOTAL_MATRICULAS (${TOTAL_MATRICULAS}) excede o máximo de ` +
          `${MAX_MATRICULAS_POSSIVEIS} (${estudanteIds.length} estudantes × ` +
          `${cursosComId.length} cursos) devido à UNIQUE CONSTRAINT.\n` +
          `   O seed vai gerar ${matriculasAlvo} matrículas (capped automaticamente).\n`,
      )
    }

    const matriculasData = generateMatriculas(estudanteIds, cursosComId, matriculasAlvo)
    console.log('📝 Inserindo matrículas...')
    const insertedMatriculas = await batchInsertWithReturning(matricula, matriculasData, {
      showProgress: true,
    })

    // Seed Frequencias
    const frequenciasData = generateFrequencias(insertedMatriculas)
    console.log('📊 Inserindo frequências...')
    const insertedFrequencias = await batchInsertWithReturning(frequencia, frequenciasData, {
      showProgress: true,
    })

    // Seed Estagios (tabela autônoma — snapshot do relatório, sem FK)
    const estagiosData = generateEstagios(cursosComId)
    console.log('🧑‍💼 Inserindo estágios...')
    const insertedEstagios = await batchInsertWithReturning(estagio, estagiosData, {
      showProgress: true,
    })

    // Resumo
    console.log('\n📊 Resumo:')
    console.log(`   Calendários: ${insertedCalendarios.length}/${calendariosData.length}`)
    console.log(`   Cursos:      ${insertedCursos.length}/${cursosData.length}`)
    console.log(`   Estudantes:  ${insertedEstudantes.length}/${TOTAL_ESTUDANTES}`)
    console.log(`   Matrículas:  ${insertedMatriculas.length}/${TOTAL_MATRICULAS}`)
    console.log(`   Frequências: ${insertedFrequencias.length}/${frequenciasData.length}`)
    console.log(`   Estágios:    ${insertedEstagios.length}/${TOTAL_ESTAGIOS}`)
    console.log(
      `   Total de registros: ${insertedCalendarios.length + insertedCursos.length + insertedEstudantes.length + insertedMatriculas.length + insertedFrequencias.length + insertedEstagios.length}`,
    )
    console.log('')
    console.log('✅ Seed concluído com sucesso!')

    await closePool()
    process.exit(0)
  } catch (error) {
    console.error('\n❌ Erro no seed:', error)
    await closePool()
    process.exit(1)
  }
}

seed()
