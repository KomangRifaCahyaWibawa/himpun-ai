import type { Need, NeedStatus } from '../types'
import { apiRequest } from './api'

export interface NeedFilters {
  status?: NeedStatus
  productId?: string
}

export interface CreateNeedInput {
  productId: string
  quantity: number
  note?: string
}

export function listNeeds(filters: NeedFilters = {}): Promise<Need[]> {
  const params = new URLSearchParams()
  if (filters.status) params.set('status', filters.status)
  if (filters.productId) params.set('productId', filters.productId)
  const query = params.toString()
  return apiRequest<Need[]>(`/api/needs${query ? `?${query}` : ''}`)
}

export function createNeed(input: CreateNeedInput): Promise<Need> {
  return apiRequest<Need>('/api/needs', { method: 'POST', body: input })
}
