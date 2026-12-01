/**
 * Format numerical amounts in Ghana Cedis (GH₵) with two decimal places and tabular formatting
 */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-GH', {
    style: 'currency',
    currency: 'GHS',
    currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
    .format(amount)
    .replace('GHS', 'GH₵')
}

/**
 * Format dates in Ghana standard convention (e.g. 24 Nov 2026, or 24/11/2026)
 */
export function formatDate(dateString: string, includeTime = false): string {
  try {
    const d = new Date(dateString)
    if (isNaN(d.getTime())) return dateString

    const options: Intl.DateTimeFormatOptions = {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      ...(includeTime
        ? {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true,
          }
        : {}),
    }

    return new Intl.DateTimeFormat('en-GB', options).format(d)
  } catch {
    return dateString
  }
}

/**
 * Validates Ghana Card format: GHA-XXXXXXXXX-X
 */
export function isValidGhanaCard(cardNo: string): boolean {
  const regex = /^GHA-\d{9}-\d$/i
  return regex.test(cardNo.trim())
}

/**
 * Formats Ghanaian telephone numbers cleanly
 */
export function formatGhanaPhone(phone: string): string {
  const cleaned = phone.replace(/\D/g, '')
  if (cleaned.startsWith('233') && cleaned.length === 12) {
    return `+233 ${cleaned.slice(3, 5)} ${cleaned.slice(5, 8)} ${cleaned.slice(8)}`
  }
  if (cleaned.startsWith('0') && cleaned.length === 10) {
    return `+233 ${cleaned.slice(1, 3)} ${cleaned.slice(3, 6)} ${cleaned.slice(6)}`
  }
  return phone
}
