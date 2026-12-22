import type { SupabaseClient } from '@supabase/supabase-js'
import { getAdminClient } from '../config/supabase.js'
import type { ProductRow, PurchaseNeedRow } from '../types/index.js'
import type { CreateNeedBody, NeedListQuery } from '../types/schemas.js'
import { AppError, mapDatabaseError } from '../utils/errors.js'
import { mapNeed, type NeedDto, type ProfileDto } from '../utils/mappers.js'
import type { SpecificationSnapshot } from '../types/index.js'

type NeedRowWithProduct = PurchaseNeedRow & {
  product?: ProductRow | ProductRow[] | null
}

const NEED_SELECT =
  '*, product:products(id, name, category, size, material, unit, image_url)'

export async function listNeeds(
  userClient: SupabaseClient,
  query: NeedListQuery,
): Promise<NeedDto[]> {
  let request = userClient
    .from('purchase_needs')
    .select(NEED_SELECT)
    .order('created_at', { ascending: false })

  if (query.status) request = request.eq('status', query.status)
  if (query.productId) request = request.eq('product_id', query.productId)

  const { data, error } = await request
  if (error) {
    throw mapDatabaseError(error, 'Gagal mengambil kebutuhan pembelian.')
  }

  return ((data ?? []) as NeedRowWithProduct[]).map(mapNeed)
}

export async function createNeed(
  userClient: SupabaseClient,
  profile: ProfileDto,
  input: CreateNeedBody,
): Promise<NeedDto> {
  const { data: product, error: productError } = await userClient
    .from('products')
    .select('*')
    .eq('id', input.productId)
    .maybeSingle()

  if (productError) {
    throw mapDatabaseError(productError, 'Gagal memeriksa produk.')
  }
  if (!product) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Produk tidak ditemukan.')
  }

  const productRow = product as ProductRow
  const specification: SpecificationSnapshot = {
    category: productRow.category,
    size: productRow.size,
    material: productRow.material,
    unit: productRow.unit,
  }

  // Admin client only after authentication, profile check, and server-side
  // snapshot calculation. business_id always comes from the verified token.
  const admin = getAdminClient()
  const { data: created, error: createError } = await admin
    .from('purchase_needs')
    .insert({
      business_id: profile.businessId,
      product_id: productRow.id,
      quantity: input.quantity,
      specification_snapshot: specification,
      note: input.note,
      status: 'open',
    })
    .select('*')
    .single()

  if (createError) {
    throw mapDatabaseError(createError, 'Gagal menyimpan kebutuhan pembelian.')
  }

  return mapNeed({
    ...(created as PurchaseNeedRow),
    product: productRow,
  })
}
