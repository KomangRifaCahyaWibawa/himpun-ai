export type Role = 'owner' | 'admin'

export type ProductCategory =
  | 'Gelas Plastik'
  | 'Tutup Gelas'
  | 'Paper Bag'
  | 'Kemasan Makanan'

export type NeedStatus = 'open' | 'drafted'

export type ApprovalStatus = 'pending' | 'approved' | 'rejected'

export type GroupOrderStatus =
  | 'draft'
  | 'pending_approval'
  | 'approved'
  | 'rejected'
  | 'needs_revision'
  | 'finalized'

export interface Business {
  id: string
  name: string
  ownerName: string
  businessType: string
  address: string
}

export interface Account {
  id: string
  businessId: string
  fullName: string
  email: string
  /** shortcut: dummy credential for Phase 2 only; replaced by Supabase Auth in Phase 3-5. */
  password: string
  role: Role
}

export interface Product {
  id: string
  name: string
  category: ProductCategory
  description: string
  size: string
  material: string
  unit: string
  imageUrl: string
}

export interface Supplier {
  id: string
  name: string
  description: string
}

export interface SupplierPrice {
  id: string
  supplierId: string
  productId: string
  minQuantity: number
  maxQuantity: number
  unitPrice: number
}

export interface SpecificationSnapshot {
  category: string
  size: string
  material: string
  unit: string
}

export interface PurchaseNeed {
  id: string
  businessId: string
  productId: string
  quantity: number
  specification: SpecificationSnapshot
  note: string
  status: NeedStatus
  groupOrderId?: string
  createdAt: string
}

export interface GroupOrderItem {
  businessId: string
  productId: string
  quantity: number
  unitPrice: number
  subtotal: number
}

export interface Approval {
  id: string
  groupOrderId: string
  businessId: string
  status: ApprovalStatus
  rejectionReason?: string
  respondedAt?: string
  createdAt: string
}

export interface GroupOrder {
  id: string
  orderNumber: string
  productId: string
  supplierId: string
  status: GroupOrderStatus
  totalQuantity: number
  totalAmount: number
  items: GroupOrderItem[]
  approvals: Approval[]
  recommendation: string
  createdAt: string
  updatedAt: string
}

export interface SupplierQuote {
  supplierId: string
  supplierName: string
  unitPrice: number | null
  total: number | null
  minQuantity: number | null
  maxQuantity: number | null
  note: string
}

export interface AgentStep {
  tool: string
  label: string
  summary: string
  status: 'done' | 'failed'
}

export interface AgentRunResult {
  kind: 'success' | 'warning'
  message: string
  steps: AgentStep[]
  productId?: string
  draftOrderId?: string
  approvalId?: string
  supplierId?: string
  totalQuantity?: number
  unitPrice?: number
  totalAmount?: number
  quotes?: SupplierQuote[]
  items?: GroupOrderItem[]
}

export interface DemoData {
  businesses: Business[]
  accounts: Account[]
  products: Product[]
  suppliers: Supplier[]
  supplierPrices: SupplierPrice[]
  needs: PurchaseNeed[]
  groupOrders: GroupOrder[]
  currentAccountId: string | null
}
