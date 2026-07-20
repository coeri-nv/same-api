// ---------------------------------------------------------------------------
// Date parsing utilities for flexible input formats
// ---------------------------------------------------------------------------

/**
 * Tenta interpretar uma string de data em formato brasileiro (DD/MM/YYYY) ou
 * outros formatos comuns, retornando um objeto Date válido ou null.
 *
 * Formatos aceitos:
 * - DD/MM/YYYY (formato brasileiro)
 * - DD-MM-YYYY
 * - DD/MM/YY (ano com 2 dígitos)
 * - YYYY-MM-DD (ISO)
 * - YYYY/MM/DD
 * - Qualquer formato que o Date nativo do JS consiga interpretar (fallback)
 *
 * Em casos ambíguos (ex: 02/03/2026), prioriza o formato brasileiro (DD/MM).
 */
/**
 * Converte uma string de data para o formato ISO (YYYY-MM-DD).
 * Aceita os mesmos formatos que `parseDateFlexivel`.
 * Retorna null se a data for inválida.
 */
export function formatDateISO(value: string): null | string {
  const date = parseDateFlexivel(value)
  if (!date) return null

  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

/**
 * Tenta interpretar uma string de data em formato brasileiro (DD/MM/YYYY) ou
 * outros formatos comuns, retornando um objeto Date válido ou null.
 *
 * Formatos aceitos:
 * - DD/MM/YYYY (formato brasileiro)
 * - DD-MM-YYYY
 * - DD/MM/YY (ano com 2 dígitos)
 * - YYYY-MM-DD (ISO)
 * - YYYY/MM/DD
 * - Qualquer formato que o Date nativo do JS consiga interpretar (fallback)
 *
 * Em casos ambíguos (ex: 02/03/2026), prioriza o formato brasileiro (DD/MM).
 */
export function parseDateFlexivel(value: string): Date | null {
  if (!value) return null

  const trimmed = value.trim()
  if (!trimmed) return null

  // Pattern: números separados por / ou -, com parte de hora opcional
  // Grupo 1: primeiro número (1-4 dígitos)
  // Grupo 2: segundo número (1-2 dígitos)
  // Grupo 3: terceiro número (1-4 dígitos)
  // Grupo 4-6: hora, minuto, segundo (opcionais)
  const dateRegex = /^(\d{1,4})[/-](\d{1,2})[/-](\d{1,4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/
  const match = trimmed.match(dateRegex)

  if (match) {
    const [, a, b, c, hoursStr, minutesStr, secondsStr] = match
    const numA = Number.parseInt(a, 10)
    const numB = Number.parseInt(b, 10)
    const numC = Number.parseInt(c, 10)

    let year: number
    let month: number // 0-indexed (0 = January)
    let day: number

    if (numA > 31) {
      // Primeiro número > 31 → só pode ser ano: YYYY-MM-DD
      year = numA
      month = numB - 1
      day = numC
    } else if (numC > 31) {
      // Último número > 31 → só pode ser ano: formato DD/MM/YYYY ou MM/DD/YYYY
      year = numC
      // Se o primeiro for > 12, só pode ser dia → DD/MM/YYYY
      if (numA > 12) {
        day = numA
        month = numB - 1
      } else if (numB > 12) {
        // Se o segundo for > 12, então primeiro é mês → MM/DD/YYYY (formato US)
        day = numB
        month = numA - 1
      } else {
        // Ambíguo: prioriza DD/MM (formato brasileiro)
        day = numA
        month = numB - 1
      }
    } else {
      // Todos ≤ 31 → DD/MM/YY ou YY/MM/DD
      // Prioriza DD/MM/YY (brasileiro)
      day = numA
      month = numB - 1
      year = numC
    }

    // Normaliza ano com 2 dígitos
    if (year >= 0 && year < 100) {
      year += 2000
    }

    const hours = hoursStr ? Number.parseInt(hoursStr, 10) : 0
    const minutes = minutesStr ? Number.parseInt(minutesStr, 10) : 0
    const seconds = secondsStr ? Number.parseInt(secondsStr, 10) : 0

    const date = new Date(year, month, day, hours, minutes, seconds)

    // Valida se a data foi construída corretamente
    // (ex: mês 13 seria ajustado para ano seguinte, o que invalidaria)
    if (date.getMonth() === month && date.getDate() === day) {
      return date
    }
  }

  // Fallback: tenta o Date nativo do JavaScript
  const nativeDate = new Date(trimmed)
  if (!Number.isNaN(nativeDate.getTime())) {
    return nativeDate
  }

  return null
}
