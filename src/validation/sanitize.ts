export function sanitizeString(value: string): string {
  return (
    value
      .trim()
      // Normaliza quebras de linha Windows
      .replace(/\r\n/g, '\n')
      // Remove caracteres de controle que não sejam \n ou \t
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
      // Colapsa múltiplos espaços/tabs em um único espaço
      .replace(/[ \t]+/g, ' ')
      // Colapsa múltiplas quebras de linha em duas
      .replace(/\n{3,}/g, '\n\n')
      // Remove espaço no início/fim de cada linha
      .split('\n')
      .map((line) => line.trim())
      .join('\n')
      .trim()
  )
}
