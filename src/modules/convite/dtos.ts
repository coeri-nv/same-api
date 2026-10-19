export type AceitarConviteDTO = {
  nome: string
  password: string
  token: string
}

export type CreateConviteDTO = {
  email: string
  nome?: string
}

export type { ConviteComTokenDTO, ConviteResponseDTO } from '@/modules/convite/mappers'
