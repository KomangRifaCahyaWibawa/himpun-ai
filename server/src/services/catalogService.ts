import type { SupabaseClient } from '@supabase/supabase-js'
import type {
  BusinessRow,
  ProductRow,
  SupplierPriceRow,
  SupplierRow,
} from '../types/index.js'
import type {
  ProductListQuery,
  SupplierPriceListQuery,
} from '../types/schemas.js'
import { AppError, mapDatabaseError } from '../utils/errors.js'
import {
  mapBusiness,
  mapProduct,
  mapSupplier,
  mapSupplierPrice,
  type BusinessDto,
  type ProductDto,
  type SupplierDto,
  type SupplierPriceDto,
} from '../utils/mappers.js'

function sanitizeSearchTerm(term: string): string {
  return term
    .replace(/[,()"*%_\\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export async function listBusinesses(
  userClient: SupabaseClient,
): Promise<BusinessDto[]> {
  const { data, error } = await userClient
    .from('businesses')
    .select('*')
    .order('name', { ascending: true })

  if (error) throw mapDatabaseError(error, 'Gagal mengambil data UMKM.')
  return ((data ?? []) as BusinessRow[]).map(mapBusiness)
}

export async function listProducts(
  userClient: SupabaseClient,
  query: ProductListQuery,
): Promise<ProductDto[]> {
  let request = userClient
    .from('products')
    .select('*')
    .order('name', { ascending: true })

  if (query.category) {
    request = request.eq('category', query.category)
  }

  if (query.search) {
    const term = sanitizeSearchTerm(query.search)
    if (term) {
      request = request.or(
        [
          `name.ilike.%${term}%`,
          `category.ilike.%${term}%`,
          `size.ilike.%${term}%`,
          `material.ilike.%${term}%`,
          `description.ilike.%${term}%`,
        ].join(','),
      )
    }
  }

  const { data, error } = await request
  if (error) throw mapDatabaseError(error, 'Gagal mengambil katalog produk.')

  const products = (data ?? []) as ProductRow[]
  if (!products.length) return []

  const ids = products.map((product) => product.id)
  const { data: prices, error: pricesError } = await userClient
    .from('supplier_prices')
    .select('product_id, unit_price')
    .in('product_id', ids)

  if (pricesError) {
    throw mapDatabaseError(pricesError, 'Gagal mengambil harga produk.')
  }

  const startingPrices = new Map<string, number>()
  for (const price of (prices ?? []) as Array<
    Pick<SupplierPriceRow, 'product_id' | 'unit_price'>
  >) {
    const current = startingPrices.get(price.product_id)
    if (current === undefined || price.unit_price < current) {
      startingPrices.set(price.product_id, price.unit_price)
    }
  }

  return products.map((product) =>
    mapProduct(product, startingPrices.get(product.id) ?? null),
  )
}

export interface ProductDetailDto extends ProductDto {
  supplierPrices: SupplierPriceDto[]
}

export async function getProductDetail(
  userClient: SupabaseClient,
  productId: string,
): Promise<ProductDetailDto> {
  const { data: product, error } = await userClient
    .from('products')
    .select('*')
    .eq('id', productId)
    .maybeSingle()

  if (error) throw mapDatabaseError(error, 'Gagal mengambil detail produk.')
  if (!product) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Produk tidak ditemukan.')
  }

  const { data: prices, error: pricesError } = await userClient
    .from('supplier_prices')
    .select(
      'id, supplier_id, product_id, min_quantity, max_quantity, unit_price, created_at, updated_at, supplier:suppliers(id, name)',
    )
    .eq('product_id', productId)
    .order('unit_price', { ascending: true })
    .order('min_quantity', { ascending: true })

  if (pricesError) {
    throw mapDatabaseError(pricesError, 'Gagal mengambil harga produk.')
  }

  const priceRows = (prices ?? []) as Array<
    SupplierPriceRow & { supplier?: { id: string; name: string } | { id: string; name: string }[] | null }
  >
  const supplierPrices = priceRows.map(mapSupplierPrice)
  const startingPrice = supplierPrices.length
    ? Math.min(...supplierPrices.map((price) => price.unitPrice))
    : null

  return {
    ...mapProduct(product as ProductRow, startingPrice),
    supplierPrices,
  }
}

export async function listSuppliers(
  userClient: SupabaseClient,
): Promise<SupplierDto[]> {
  const { data, error } = await userClient
    .from('suppliers')
    .select('*')
    .order('name', { ascending: true })

  if (error) throw mapDatabaseError(error, 'Gagal mengambil data supplier.')
  return ((data ?? []) as SupplierRow[]).map(mapSupplier)
}

export async function listSupplierPrices(
  userClient: SupabaseClient,
  query: SupplierPriceListQuery,
): Promise<SupplierPriceDto[]> {
  let request = userClient
    .from('supplier_prices')
    .select(
      'id, supplier_id, product_id, min_quantity, max_quantity, unit_price, created_at, updated_at, supplier:suppliers(name), product:products(name)',
    )
    .order('product_id', { ascending: true })
    .order('min_quantity', { ascending: true })

  if (query.productId) request = request.eq('product_id', query.productId)
  if (query.supplierId) request = request.eq('supplier_id', query.supplierId)

  const { data, error } = await request
  if (error) {
    throw mapDatabaseError(error, 'Gagal mengambil harga supplier.')
  }

  return (
    (data ?? []) as Array<
      SupplierPriceRow & {
        supplier?: { name?: string | null } | { name?: string | null }[] | null
        product?: { name?: string | null } | { name?: string | null }[] | null
      }
    >
  ).map(mapSupplierPrice)
}
