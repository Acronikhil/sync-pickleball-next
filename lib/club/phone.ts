/**
 * Indian mobile numbers, checked the same way the API does
 * (PhoneNumbers.normalise): 10 digits starting with 6, 7, 8 or 9.
 */

/** Turns what people type or paste ("+91 98765-43210", "098765 43210") into the 10 digits, as far as there are any. */
export function phoneDigits(raw: string): string {
  let digits = raw.replace(/\D/g, '')
  if (digits.length > 10 && digits.startsWith('91')) digits = digits.slice(2)
  else if (digits.length > 10 && digits.startsWith('0')) digits = digits.slice(1)
  return digits.slice(0, 10)
}

/** Null when it's a valid mobile number, otherwise what's wrong, in plain words. */
export function phoneProblem(digits: string): string | null {
  if (!digits) return 'Please enter your mobile number.'
  if (!/^[6-9]/.test(digits)) return 'Indian mobile numbers start with 6, 7, 8 or 9.'
  if (digits.length < 10) return `That's ${digits.length} digits. A mobile number has 10.`
  return null
}

/** "9876543210" shown as "98765 43210". */
export function formatPhone(digits: string): string {
  return digits.length > 5 ? `${digits.slice(0, 5)} ${digits.slice(5)}` : digits
}
