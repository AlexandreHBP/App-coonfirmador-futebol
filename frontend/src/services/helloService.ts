import type { HelloResponse } from '../types/hello.types'
import { api } from './api'

export const helloService = {
  getHello: () => api.get<HelloResponse>('/v1/hello'),
}
