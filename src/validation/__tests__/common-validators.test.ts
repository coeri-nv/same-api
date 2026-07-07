import { describe, expect, it } from 'bun:test'

import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'

import { CommonValidators } from '../validators'

describe('CommonValidators.id', () => {
  it('deve aceitar UUID v7 válido', () => {
    const uuid = '019d8373-96d0-7482-9838-a51b00466400'
    expect(CommonValidators.id(uuid)).toBe(uuid)
  })

  it('deve aceitar UUID v4 válido', () => {
    const uuid = '550e8400-e29b-41d4-a716-446655440000'
    expect(CommonValidators.id(uuid)).toBe(uuid)
  })

  it('deve retornar o UUID sem espaços', () => {
    expect(CommonValidators.id('  019d8373-96d0-7482-9838-a51b00466400  ')).toBe(
      '019d8373-96d0-7482-9838-a51b00466400',
    )
  })

  it('deve lançar AppError para string vazia', () => {
    expect(() => CommonValidators.id('')).toThrow(AppError)
    expect(() => CommonValidators.id('  ')).toThrow(AppError)
  })

  it('deve lançar AppError para UUID inválido', () => {
    expect(() => CommonValidators.id('not-a-uuid')).toThrow(AppError)
  })

  it('deve lançar AppError para UUID com formato errado', () => {
    expect(() => CommonValidators.id('12345')).toThrow(AppError)
  })

  it('deve lançar AppError com status 400', () => {
    try {
      CommonValidators.id('invalido')
    } catch (error) {
      expect(error).toBeInstanceOf(AppError)
      expect((error as AppError).statusCode).toBe(HttpStatusCode.BAD_REQUEST)
      expect((error as AppError).code).toBe(ErrorCode.VALIDATION_ERROR)
    }
  })

  it('deve lançar AppError para null', () => {
    expect(() => CommonValidators.id(null)).toThrow(AppError)
  })

  it('deve lançar AppError para undefined', () => {
    expect(() => CommonValidators.id(undefined)).toThrow(AppError)
  })

  it('deve lançar AppError para número', () => {
    expect(() => CommonValidators.id(123 as unknown as string)).toThrow(AppError)
  })
})

describe('CommonValidators.email', () => {
  it('deve aceitar email válido', () => {
    expect(CommonValidators.email('joao@example.com')).toBe('joao@example.com')
  })

  it('deve aceitar email com subdomínio', () => {
    expect(CommonValidators.email('user@sub.example.com')).toBe('user@sub.example.com')
  })

  it('deve aceitar email com +', () => {
    expect(CommonValidators.email('user+tag@example.com')).toBe('user+tag@example.com')
  })

  it('deve retornar email sem espaços', () => {
    expect(CommonValidators.email('  joao@example.com  ')).toBe('joao@example.com')
  })

  it('deve lançar AppError para string vazia', () => {
    expect(() => CommonValidators.email('')).toThrow(AppError)
    expect(() => CommonValidators.email('  ')).toThrow(AppError)
  })

  it('deve lançar AppError para email sem @', () => {
    expect(() => CommonValidators.email('invalido')).toThrow(AppError)
  })

  it('deve lançar AppError para email sem domínio', () => {
    expect(() => CommonValidators.email('user@')).toThrow(AppError)
  })

  it('deve lançar AppError para email sem nome', () => {
    expect(() => CommonValidators.email('@example.com')).toThrow(AppError)
  })

  it('deve lançar AppError com status 400', () => {
    try {
      CommonValidators.email('invalido')
    } catch (error) {
      expect(error).toBeInstanceOf(AppError)
      expect((error as AppError).statusCode).toBe(HttpStatusCode.BAD_REQUEST)
      expect((error as AppError).code).toBe(ErrorCode.VALIDATION_ERROR)
    }
  })

  it('deve lançar AppError para null', () => {
    expect(() => CommonValidators.email(null)).toThrow(AppError)
  })

  it('deve lançar AppError para undefined', () => {
    expect(() => CommonValidators.email(undefined)).toThrow(AppError)
  })
})
