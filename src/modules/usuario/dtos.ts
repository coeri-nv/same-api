import type { UsuarioInsertEntity } from '@/modules/usuario/mappers'

export type CreateUsuarioDTO = Omit<
  UsuarioInsertEntity,
  'createdAt' | 'emailVerified' | 'id' | 'updatedAt'
> & {
  password: string
}

export type UpdateUsuarioDTO = Partial<Omit<CreateUsuarioDTO, 'password'>>

export type { UsuarioResponseDTO } from '@/modules/usuario/mappers'
