export const eur = (v, opts = {}) =>
  v == null
    ? '—'
    : new Intl.NumberFormat('en-IE', {
        style: 'currency',
        currency: 'EUR',
        maximumFractionDigits: 0,
        ...opts,
      }).format(v)

export const eurCompact = (v) =>
  v == null
    ? '—'
    : (v < 0 ? '−' : '') + '€' +
      Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })
        .format(Math.abs(v))

export const pct = (v, signed = true) =>
  v == null ? '—' : `${signed && v > 0 ? '+' : ''}${v.toLocaleString()}%`

export const monthLabel = (ym) => {
  const [y, m] = ym.split('-')
  const names = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
  return `${names[+m - 1]} ${y.slice(2)}`
}
