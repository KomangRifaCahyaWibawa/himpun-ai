import type {
  ApprovalRow,
  BusinessRow,
  GroupOrderItemRow,
  GroupOrderRow,
  ProductRow,
  PurchaseNeedRow,
  SupplierPriceRow,
  SupplierRow,
  UserRow,
} from '../types/index.js'

function oneEmbedded<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null
  return value ?? null
}

export interface BusinessDto {
  id: string
  name: string
  ownerName: string
  businessType: string
  address: string | null
  createdAt: string
  updatedAt: string
}

export function mapBusiness(row: BusinessRow): BusinessDto {
  return {
    id: row.id,
    name: row.name,
    ownerName: row.owner_name,
    businessType: row.business_type,
    address: row.address,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export interface ProfileDto {
  id: string
  email: string
  fullName: string
  role: UserRow['role']
  businessId: string
  business: BusinessDto | null
  createdAt: string
  updatedAt: string
}

interface UserWithBusinessRow extends UserRow {
  business?: BusinessRow | BusinessRow[] | null
}

export function mapProfile(row: UserWithBusinessRow): ProfileDto {
  const business = oneEmbedded(row.business)
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    role: row.role,
    businessId: row.business_id,
    business: business ? mapBusiness(business) : null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export interface ProductDto {
  id: string
  name: string
  category: string
  description: string | null
  size: string | null
  material: string | null
  unit: string
  imageUrl: string | null
  createdAt: string
  updatedAt: string
  startingPrice: number | null
}

export function mapProduct(
  row: ProductRow,
  startingPrice: number | null = null,
): ProductDto {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    description: row.description,
    size: row.size,
    material: row.material,
    unit: row.unit,
    imageUrl: row.image_url,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    startingPrice,
  }
}

export interface SupplierDto {
  id: string
  name: string
  description: string | null
  createdAt: string
  updatedAt: string
}

export function mapSupplier(row: SupplierRow): SupplierDto {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

interface NamedRelation {
  name?: string | null
}

interface SupplierPriceWithRelationsRow extends SupplierPriceRow {
  supplier?: NamedRelation | NamedRelation[] | null
  product?: NamedRelation | NamedRelation[] | null
}

export interface SupplierPriceDto {
  id: string
  supplierId: string
  supplierName: string | null
  productId: string
  productName: string | null
  minQuantity: number
  maxQuantity: number
  unitPrice: number
  createdAt: string
  updatedAt: string
}

export function mapSupplierPrice(
  row: SupplierPriceWithRelationsRow,
): SupplierPriceDto {
  return {
    id: row.id,
    supplierId: row.supplier_id,
    supplierName: oneEmbedded(row.supplier)?.name ?? null,
    productId: row.product_id,
    productName: oneEmbedded(row.product)?.name ?? null,
    minQuantity: row.min_quantity,
    maxQuantity: row.max_quantity,
    unitPrice: row.unit_price,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export interface NeedProductSummaryDto {
  id: string
  name: string
  category: string
  size: string | null
  material: string | null
  unit: string
  imageUrl: string | null
}

interface NeedWithProductRow extends PurchaseNeedRow {
  product?: ProductRow | ProductRow[] | null
}

export interface NeedDto {
  id: string
  businessId: string
  productId: string
  quantity: number
  specification: PurchaseNeedRow['specification_snapshot']
  note: string
  status: PurchaseNeedRow['status']
  groupOrderId: string | null
  createdAt: string
  updatedAt: string
  product: NeedProductSummaryDto | null
}

export function mapNeed(row: NeedWithProductRow): NeedDto {
  const product = oneEmbedded(row.product)
  return {
    id: row.id,
    businessId: row.business_id,
    productId: row.product_id,
    quantity: row.quantity,
    specification: row.specification_snapshot,
    note: row.note,
    status: row.status,
    groupOrderId: row.group_order_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    product: product
      ? {
          id: product.id,
          name: product.name,
          category: product.category,
          size: product.size,
          material: product.material,
          unit: product.unit,
          imageUrl: product.image_url,
        }
      : null,
  }
}

interface GroupOrderItemWithRelationsRow extends GroupOrderItemRow {
  business?: NamedRelation | NamedRelation[] | null
  product?: (NamedRelation & { unit?: string | null }) | Array<NamedRelation & { unit?: string | null }> | null
}

export interface GroupOrderItemDto {
  id: string
  groupOrderId: string
  businessId: string
  businessName: string | null
  productId: string
  productName: string | null
  unit: string | null
  quantity: number
  unitPrice: number
  subtotal: number
  createdAt: string
}

export function mapGroupOrderItem(row: GroupOrderItemWithRelationsRow): GroupOrderItemDto {
  const product = oneEmbedded(row.product)
  return {
    id: row.id,
    groupOrderId: row.group_order_id,
    businessId: row.business_id,
    businessName: oneEmbedded(row.business)?.name ?? null,
    productId: row.product_id,
    productName: product?.name ?? null,
    unit: product?.unit ?? null,
    quantity: row.quantity,
    unitPrice: row.unit_price,
    subtotal: row.subtotal,
    createdAt: row.created_at,
  }
}

interface ApprovalWithBusinessRow extends ApprovalRow {
  business?: NamedRelation | NamedRelation[] | null
}

export interface ApprovalDto {
  id: string
  groupOrderId: string
  businessId: string
  businessName: string | null
  draftVersion: number
  approverUserId: string | null
  status: ApprovalRow['status']
  rejectionReason: string | null
  respondedAt: string | null
  createdAt: string
  updatedAt: string
}

export function mapApproval(row: ApprovalWithBusinessRow): ApprovalDto {
  return {
    id: row.id,
    groupOrderId: row.group_order_id,
    businessId: row.business_id,
    businessName: oneEmbedded(row.business)?.name ?? null,
    draftVersion: row.draft_version,
    approverUserId: row.approver_user_id,
    status: row.status,
    rejectionReason: row.rejection_reason,
    respondedAt: row.responded_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

interface GroupOrderWithRelationsRow extends GroupOrderRow {
  supplier?: SupplierRow | SupplierRow[] | null
  items?: GroupOrderItemWithRelationsRow[] | null
  approvals?: ApprovalWithBusinessRow[] | null
}

export interface GroupOrderDto {
  id: string
  orderNumber: string
  status: GroupOrderRow['status']
  draftVersion: number
  productId: string | null
  supplierId: string
  supplier: SupplierDto | null
  totalQuantity: number
  totalAmount: number
  recommendation: string | null
  items: GroupOrderItemDto[]
  approvals: ApprovalDto[]
  createdAt: string
  updatedAt: string
}

export function mapGroupOrder(row: GroupOrderWithRelationsRow): GroupOrderDto {
  const supplier = oneEmbedded(row.supplier)
  const items = (row.items ?? [])
    .map(mapGroupOrderItem)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id))
  const approvals = (row.approvals ?? [])
    .filter((approval) => approval.draft_version === row.draft_version)
    .map(mapApproval)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id))

  return {
    id: row.id,
    orderNumber: row.order_number,
    status: row.status,
    draftVersion: row.draft_version,
    productId: items[0]?.productId ?? null,
    supplierId: row.supplier_id,
    supplier: supplier ? mapSupplier(supplier) : null,
    totalQuantity: row.total_quantity,
    totalAmount: row.total_amount,
    recommendation: row.recommendation,
    items,
    approvals,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}
