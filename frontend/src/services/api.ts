/* Cliente HTTP: caminhos relativos sob /api (proxy do Vite em dev). */
export class ApiError extends Error {
  status: number | null
  constructor(message: string, status: number | null = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

const BASE = '/api'

export const api = {
  async get<T>(path: string): Promise<T> {
    let response: Response
    try {
      response = await fetch(`${BASE}${path}`, { headers: { Accept: 'application/json' } })
    } catch {
      throw new ApiError('Falha de rede ao acessar a API')
    }
    if (!response.ok) throw new ApiError(`Erro ${response.status} na API`, response.status)
    return (await response.json()) as T
  },
}
