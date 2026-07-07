/**
 * Password hashing helpers. Uses bcryptjs so it works both on Node and Edge
 * runtimes without native compilation.
 */
import bcrypt from 'bcryptjs'

export async function hashPassword(plain) {
  const salt = await bcrypt.genSalt(10)
  return bcrypt.hash(String(plain || ''), salt)
}

export async function verifyPassword(plain, hashed) {
  if (!plain || !hashed) return false
  return bcrypt.compare(String(plain), String(hashed))
}
