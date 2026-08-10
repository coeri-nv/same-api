// ---------------------------------------------------------------------------
// XLSX row shape
// ---------------------------------------------------------------------------

export interface XLSXRow {
  [key: string]: string | undefined
  aulas_periodo?: string
  campus?: string
  classe?: string
  coordenacao?: string
  curso?: string
  email_institucional?: string
  estudante?: string
  faltas?: string
  matricula?: string
  percentual_faltas_no_periodo?: string
  percentual_faltas_total?: string
  professor?: string
  quantidade_aulas?: string
  situacao_uc?: string
  unidade_curricular?: string
}

export const COLUNAS_OBRIGATORIAS = [
  'aulas_periodo',
  'campus',
  'classe',
  'coordenacao',
  'curso',
  'email_institucional',
  'estudante',
  'faltas',
  'matricula',
  'percentual_faltas_no_periodo',
  'percentual_faltas_total',
  'professor',
  'quantidade_aulas',
  'situacao_uc',
  'unidade_curricular',
] as const
