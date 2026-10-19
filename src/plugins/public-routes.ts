/**
 * Verifica se `pathname` pertence a uma das rotas públicas.
 *
 * A comparação é por **segmento de caminho**, não por prefixo textual:
 * `'/health'` casa com `/health` e `/health/live`, mas **não** com
 * `/health-admin`. Um `startsWith` puro criaria um bypass silencioso — bastava
 * existir no futuro uma rota cujo nome começasse com o de uma rota pública.
 */
export function isPublicRoute(pathname: string, publicRoutes: readonly string[]): boolean {
  return publicRoutes.some((route) => pathname === route || pathname.startsWith(`${route}/`))
}
