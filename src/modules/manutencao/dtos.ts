export interface CursoSemMatriculaResult {
  id: string
  nome: string
}

/** Totais por entidade apagadas pelo reset completo do sistema */
export interface ResetSistemaResult {
  totalCalendarios: number
  totalCursos: number
  totalEstagios: number
  totalEstudantes: number
  totalFrequencias: number
  totalMatriculas: number
}
