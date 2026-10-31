// ---------------------------------------------------------------------------
// XLSX row shape
// ---------------------------------------------------------------------------
//
// As colunas esperadas são os cabeçalhos EXATOS do relatório de estágios do
// sistema de origem ("estagio.xlsx"), normalizados para snake_case pelo
// `normalizarCabecalho` do service. As colunas de situação saem como
// "Situ. Estágio"/"Situ. Curso" (→ situ_estagio/situ_curso) e a carga horária
// vem em uma coluna SEM cabeçalho (o dado fica na célula vazia do título).
// Por consistência com os demais módulos de importação, TODAS as colunas do
// relatório são exigidas (colunas extras são rejeitadas), mesmo que
// "campus", "situ_curso" e "acoes" não sejam persistidas.

export interface XLSXRow {
  [key: string]: string | undefined
  carga_horaria?: string
  convenio?: string
  curso?: string
  data_de_inicio?: string
  data_de_previsao_de_encerramento?: string
  data_fechamento?: string
  estudante?: string
  id?: string
  lancamento_plano_de_atividades_avaliacao?: string
  orientador?: string
  situ_curso?: string
  situ_estagio?: string

  tipo?: string
}

export const COLUNAS_OBRIGATORIAS = [
  'acoes',
  'campus',
  'carga_horaria',
  'convenio',
  'curso',
  'data_de_inicio',
  'data_de_previsao_de_encerramento',
  'data_fechamento',
  'estudante',
  'id',
  'lancamento_plano_de_atividades_avaliacao',
  'orientador',
  'situ_curso',
  'situ_estagio',
  'tipo',
] as const
