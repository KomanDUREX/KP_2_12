
// Клієнт REST API для TaskFlow

const API_BASE_URL =
  import.meta.env.VITE_TASKFLOW_API_URL ||
  'http://127.0.0.1:8787'

async function apiRequest(path, options = {}) {
  const { timeout = 10000, ...requestOptions } = options
  const controller = new AbortController()

  const timer = setTimeout(() => controller.abort(), timeout)

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...requestOptions,
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        ...(requestOptions.body
          ? { 'Content-Type': 'application/json' }
          : {}),
        ...requestOptions.headers,
      },
    })

    const data = await response.json().catch(() => null)

    if (!response.ok) {
      const error = new Error(
        data?.message || data?.error || 'Помилка API'
      )

      error.status = response.status
      error.details = data

      throw error
    }

    return data
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error('Перевищено час очікування відповіді сервера.')
    }

    if (error instanceof TypeError) {
      throw new Error('Не вдалося підключитися до сервера.')
    }

    throw error
  } finally {
    clearTimeout(timer)
  }
}

// Перевірка доступності сервера
export function getHealth() {
  return apiRequest('/api/health')
}

// Отримання списку завдань із фільтрами
export function getTasks({
  status = '',
  search = '',
  priority = '',
  limit = null,
  offset = null,
} = {}) {
  const params = new URLSearchParams()

  if (status) params.set('status', status)
  if (search) params.set('q', search)
  if (priority) params.set('priority', priority)
  if (limit !== null) params.set('limit', String(limit))
  if (offset !== null) params.set('offset', String(offset))

  const query = params.toString()

  return apiRequest(`/api/tasks${query ? `?${query}` : ''}`)
}

// Отримання одного завдання
export function getTask(id) {
  return apiRequest(
    `/api/tasks/${encodeURIComponent(id)}`
  )
}

// Перевірка даних завдання без збереження
export function validateTask(task) {
  return apiRequest('/api/tasks/validate', {
    method: 'POST',
    body: JSON.stringify(task),
  })
}

// Отримання статистики
export function getStats() {
  return apiRequest('/api/stats')
}
