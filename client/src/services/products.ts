import type { Product, ProductDetail } from '../types'
import { apiRequest } from './api'

export interface ProductFilters {
  search?: string
  category?: string
}

export function listProducts(filters: ProductFilters = {}): Promise<Product[]> {
  const params = new URLSearchParams()
  if (filters.search?.trim()) params.set('search', filters.search.trim())
  if (filters.category?.trim()) params.set('category', filters.category.trim())
  const query = params.toString()
  return apiRequest<Product[]>(`/api/products${query ? `?${query}` : ''}`)
}

export function getProduct(id: string): Promise<ProductDetail> {
  return apiRequest<ProductDetail>(`/api/products/${encodeURIComponent(id)}`)
}
