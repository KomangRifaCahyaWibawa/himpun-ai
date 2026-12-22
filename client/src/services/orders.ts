import type { GroupOrder } from '../types'
import { apiRequest } from './api'

export function listGroupOrders(): Promise<GroupOrder[]> {
  return apiRequest<GroupOrder[]>('/api/group-orders')
}

export function getGroupOrder(id: string): Promise<GroupOrder> {
  return apiRequest<GroupOrder>(`/api/group-orders/${encodeURIComponent(id)}`)
}

export function finalizeGroupOrder(id: string): Promise<GroupOrder> {
  return apiRequest<GroupOrder>(
    `/api/group-orders/${encodeURIComponent(id)}/finalize`,
    { method: 'POST' },
  )
}
