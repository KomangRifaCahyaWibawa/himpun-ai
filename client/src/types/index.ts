export type Role = 'owner' | 'admin'

export type NeedStatus = 'open' | 'matched' | 'drafted' | 'cancelled'

export type ApprovalStatus = 'pending' | 'approved' | 'rejected'

export type GroupOrderStatus =
  | 'draft'
  | 'pending_approval'
  | 'approved'
  | 'rejected'
  | 'needs_revision'
  | 'finalized'

export interface AuthUser {
  id: string
  email: string | null
}

export interface Business {
  id: string
  name: string
  ownerName: string
  businessType: string
  address: string | null
  createdAt: string
  updatedAt: string
}

export interface Profile {
  id: string
  email: string
  fullName: string
  role: Role
  businessId: string
  business: Business | null
  createdAt: string
  updatedAt: string
}

export interface MeResponse {
  user: AuthUser | null
  profile: Profile | null
}

export interface Product {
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

export interface Supplier {
  id: string
  name: string
  description: string | null
  createdAt: string
  updatedAt: string
}

export interface SupplierPrice {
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

export interface ProductDetail extends Product {
  supplierPrices: SupplierPrice[]
}

export interface SpecificationSnapshot {
  category: string
  size: string | null
  material: string | null
  unit: string
}

export interface NeedProductSummary {
  id: string
  name: string
  category: string
  size: string | null
  material: string | null
  unit: string
  imageUrl: string | null
}

export interface Need {
  id: string
  businessId: string
  productId: string
  quantity: number
  specification: SpecificationSnapshot
  note: string
  status: NeedStatus
  groupOrderId: string | null
  createdAt: string
  updatedAt: string
  product: NeedProductSummary | null
}

export interface GroupOrderItem {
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

export interface Approval {
  id: string
  groupOrderId: string
  businessId: string
  businessName: string | null
  status: ApprovalStatus
  rejectionReason: string | null
  respondedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface ApprovalSummary {
  id: string
  orderNumber: string
  status: GroupOrderStatus
  supplierId: string
  supplierName: string | null
  productId: string | null
  productName: string | null
  unit: string | null
  totalQuantity: number
  totalAmount: number
  itemCount: number
  approvedCount: number
  pendingCount: number
  rejectedCount: number
}

export interface ApprovalWithOrder extends Approval {
  groupOrder: ApprovalSummary | null
}

export interface ApprovalResult {
  approval: Approval
  groupOrderStatus: GroupOrderStatus
}

export interface GroupOrder {
  id: string
  orderNumber: string
  status: GroupOrderStatus
  productId: string | null
  supplierId: string
  supplier: Supplier | null
  totalQuantity: number
  totalAmount: number
  recommendation: string | null
  items: GroupOrderItem[]
  approvals: Approval[]
  createdAt: string
  updatedAt: string
}
