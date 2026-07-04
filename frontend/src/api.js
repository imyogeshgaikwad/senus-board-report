// Thin API client. Vite proxies /api to the FastAPI backend (port 8000).
const json = async (res) => {
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body.detail || `Request failed (${res.status})`)
  }
  return res.json()
}

export const getReport = () => fetch('/api/report').then(json)
export const getStatements = () => fetch('/api/statements').then(json)
export const getInsights = () => fetch('/api/insights').then(json)
export const generateInsight = (section) =>
  fetch(`/api/insights/${section}`, { method: 'POST' }).then(json)
export const getDocuments = () => fetch('/api/documents').then(json)
export const uploadDocument = (file) => {
  const form = new FormData()
  form.append('file', file)
  return fetch('/api/documents', { method: 'POST', body: form }).then(json)
}
export const resetDemoData = () =>
  fetch('/api/reset-demo-data', { method: 'POST' }).then(json)
