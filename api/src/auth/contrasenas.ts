import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

const scryptAsync = promisify(scrypt) as (clave: string, sal: Buffer, largo: number) => Promise<Buffer>
const LARGO = 64

/** Hash con scrypt (incluido en Node): formato `scrypt$<sal>$<hash>` en base64url. */
export async function hashearContrasena(contrasena: string): Promise<string> {
  const sal = randomBytes(16)
  const hash = await scryptAsync(contrasena, sal, LARGO)
  return `scrypt$${sal.toString('base64url')}$${hash.toString('base64url')}`
}

export async function verificarContrasena(contrasena: string, guardado: string): Promise<boolean> {
  const [algoritmo, salTexto, hashTexto] = guardado.split('$')
  if (algoritmo !== 'scrypt' || !salTexto || !hashTexto) return false
  const esperado = Buffer.from(hashTexto, 'base64url')
  const calculado = await scryptAsync(contrasena, Buffer.from(salTexto, 'base64url'), esperado.length)
  return esperado.length === calculado.length && timingSafeEqual(esperado, calculado)
}
