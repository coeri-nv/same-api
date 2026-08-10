// ---------------------------------------------------------------------------
// XLSX row shape
// ---------------------------------------------------------------------------

export interface XLSXRow {
  [key: string]: string | undefined
  atividade_complementar?: string
  campus?: string
  celular?: string
  coordenacao?: string
  curso?: string
  data_de_ingresso?: string
  data_provavel_conclusao?: string
  email_institucional?: string
  estagio?: string
  integralizacao_porcentagem_disciplinas?: string
  matricula?: string
  matriz_de_vinculo?: string
  nome_estudante?: string
  nome_social?: string
  periodo_atual?: string
  periodo_entrada?: string
  polo?: string
  situacao?: string
  tcc?: string
  ultima_modificacao_status?: string
}

export const COLUNAS_OBRIGATORIAS = [
  'atividade_complementar',
  'campus',
  'celular',
  'coordenacao',
  'curso',
  'data_de_ingresso',
  'data_provavel_conclusao',
  'email_institucional',
  'estagio',
  'integralizacao_porcentagem_disciplinas',
  'matricula',
  'matriz_de_vinculo',
  'nome_estudante',
  'nome_social',
  'periodo_atual',
  'periodo_entrada',
  'polo',
  'situacao',
  'tcc',
  'ultima_modificacao_status',
] as const
