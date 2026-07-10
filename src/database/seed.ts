import { faker } from '@faker-js/faker/locale/pt_BR'

import { closePool, db } from './client'
import { calendario, curso, estudante, matricula } from './schema'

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
      nome,
      nomeSocial: maybeNomeSocial(),
    })
  }

  // Depois gera o restante com faker pt_BR
  while (estudantes.length < count) {
    const nome = `${faker.person.firstName()} ${faker.person.lastName()}`
    if (!nomesGerados.has(nome)) {
      nomesGerados.add(nome)
      estudantes.push({
        celular: maybeCelular(),
        email: gerarEmailUnico(nome),
        nome,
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
  'Concluído',
  'Cancelado',
  'Afastado',
  'Transferido',
] as const

function generateMatriculas(estudanteIds: string[], cursoIds: string[], count: number) {
  const usedCombinations = new Set<string>()
  const matriculas: Array<{
    atividadeComplementar: boolean
    codigoMatricula: string
    cursoId: string
    dataIngresso: string
    dataProvavelConclusao: null | string
    estagio: boolean
    estudanteId: string
    integralizacaoPorcentagemDisciplinas: number
    periodoAtual: number
    periodoEntrada: string
    situacao: string
    tcc: boolean
  }> = []

  let codigoIndex = 1

  for (let i = 0; i < count; i++) {
    let estudanteId: string
    let cursoId: string
    let attempts = 0
    do {
      estudanteId = faker.helpers.arrayElement(estudanteIds)
      cursoId = faker.helpers.arrayElement(cursoIds)
      attempts++
    } while (usedCombinations.has(`${estudanteId}:${cursoId}`) && attempts < 50)

    if (attempts >= 50) break

    usedCombinations.add(`${estudanteId}:${cursoId}`)

    const currentYear = new Date().getFullYear()
    const entryYear = randomInt(currentYear - 5, currentYear)
    const entrySemester = randomInt(1, 2)
    const periodoEntrada = `${entryYear}/${entrySemester}`

    const anosCursados = currentYear - entryYear + (entrySemester === 1 ? 0 : 0.5)
    const periodoAtual = Math.min(Math.max(Math.floor(anosCursados * 2) + 1, 1), 10)

    const dataIngresso = new Date(entryYear, entrySemester === 1 ? 1 : 7, 1)
    const probConclusao: null | string =
      faker.helpers.maybe(
        () => {
          const d = new Date(dataIngresso)
          d.setFullYear(d.getFullYear() + 4)
          return d.toISOString().split('T')[0]
        },
        { probability: 0.6 },
      ) ?? null

    const situacaoWeights = [0.65, 0.1, 0.1, 0.05, 0.05, 0.05]
    const situacao = faker.helpers.weightedArrayElement(
      SITUACOES.map((s, idx) => ({ value: s, weight: situacaoWeights[idx] })),
    )

    const integralizacao = Math.min(Math.max(periodoAtual * randomInt(10, 15), 0), 100)

    matriculas.push({
      atividadeComplementar: faker.datatype.boolean({ probability: 0.3 }),
      codigoMatricula: generateMatriculaCodigo(entryYear, entrySemester, codigoIndex++),
      cursoId,
      dataIngresso: dataIngresso.toISOString().split('T')[0],
      dataProvavelConclusao: probConclusao,
      estagio: faker.datatype.boolean({ probability: 0.15 }),
      estudanteId,
      integralizacaoPorcentagemDisciplinas: Number.parseFloat(
        `${String(integralizacao).padStart(2, '0')}.${String(randomInt(0, 99)).padStart(2, '0')}`,
      ),
      periodoAtual,
      periodoEntrada,
      situacao,
      tcc: faker.datatype.boolean({ probability: 0.1 }),
    })
  }

  return matriculas
}

// ---------------------------------------------------------------------------
// Main seed
// ---------------------------------------------------------------------------

const TOTAL_ESTUDANTES = 300
const TOTAL_MATRICULAS = 400

async function seed() {
  try {
    console.log('🌱 Iniciando seed do banco...\n')

    // Clean all tables (order matters due to FK constraints)
    await db.delete(matricula)
    await db.delete(estudante)
    await db.delete(curso)
    await db.delete(calendario)
    console.log('✅ Tabelas limpas\n')

    // Seed Calendarios
    const calendariosData = generateCalendarios()
    const insertedCalendarios = await db.insert(calendario).values(calendariosData).returning()

    // Seed Cursos
    const cursosData = generateCursos()
    const insertedCursos = await db.insert(curso).values(cursosData).returning()

    // Seed Estudantes
    const estudantesData = generateEstudantes(TOTAL_ESTUDANTES)
    const insertedEstudantes = await db.insert(estudante).values(estudantesData).returning()

    // Seed Matriculas
    const estudanteIds = insertedEstudantes.map((e) => e.id)
    const cursoIds = insertedCursos.map((c) => c.id)
    const matriculasData = generateMatriculas(estudanteIds, cursoIds, TOTAL_MATRICULAS)
    const insertedMatriculas = await db.insert(matricula).values(matriculasData).returning()

    // Resumo
    console.log('📊 Resumo:')
    console.log(`   Calendários: ${insertedCalendarios.length}/${calendariosData.length}`)
    console.log(`   Cursos:      ${insertedCursos.length}/${cursosData.length}`)
    console.log(`   Estudantes:  ${insertedEstudantes.length}/${TOTAL_ESTUDANTES}`)
    console.log(`   Matrículas:  ${insertedMatriculas.length}/${TOTAL_MATRICULAS}`)
    console.log(
      `   Total de registros: ${insertedCalendarios.length + insertedCursos.length + insertedEstudantes.length + insertedMatriculas.length}`,
    )
    console.log('')
    console.log('✅ Seed concluído com sucesso!')

    await closePool()
    process.exit(0)
  } catch (error) {
    console.error('❌ Erro no seed:', error)
    await closePool()
    process.exit(1)
  }
}

seed()
