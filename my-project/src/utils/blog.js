// Blog pages ke chhote helpers
export const fmtDate = (d, month = 'short') => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month, year: 'numeric' }) : '')
export const plain = (s = '') => s.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
export const readMinutes = (s = '') => Math.max(1, Math.round(plain(s).split(' ').length / 200))
export const summary = (b, n = 150) => {
  const t = b.excerpt || plain(b.description)
  return t.length > n ? `${t.slice(0, n).trim()}…` : t
}
