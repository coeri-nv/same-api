export interface CursoSemMatriculaResult {
  id: string
  nome: string
}

/** Totais por entidade apagadas pelo reset completo do sistema (cursos são preservados) */
export interface ResetSistemaResult {
  totalEstagios: number
  totalEstudantes: number
  totalFrequencias: number
  totalMatriculas: number
}
