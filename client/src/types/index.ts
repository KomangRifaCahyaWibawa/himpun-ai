export type Role = 'owner' | 'admin'

export type NeedStatus = 'open' | 'matched' | 'drafted' | 'cancelled'

export type ApprovalStatus = 'pending' | 'approved' | 'rejected'

export type InvitationMode = 'email' | 'link'

export type InvitationStatus =
  | 'pending'
  | 'accepted'
  | 'declined'
  | 'cancelled'
  | 'expired'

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
  draftVersion: number
  approverUserId: string | null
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
  draftVersion: number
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
  draftVersion: number
}

export interface ApprovalDetail {
  approval: Approval
  order: GroupOrder
}

export interface GroupOrder {
  id: string
  orderNumber: string
  status: GroupOrderStatus
  draftVersion: number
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

export interface GroupOrderInvitation {
  id: string
  groupOrderId: string
  orderNumber: string
  mode: InvitationMode
  status: InvitationStatus
  message: string | null
  acceptedQuantity: number | null
  declineReason: string | null
  inviterBusinessId: string
  inviterBusinessName: string | null
  inviterUserName: string | null
  inviteeBusinessId: string | null
  inviteeBusinessName: string | null
  inviteeEmail: string | null
  productId: string | null
  productName: string | null
  productUnit: string | null
  groupOrderStatus: GroupOrderStatus
  expiresAt: string
  respondedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface InvitationAcceptResult {
  invitation: GroupOrderInvitation
  order: GroupOrder
}

export interface CreateInvitationResult {
  invitation: GroupOrderInvitation
  inviteUrl?: string
  token?: string
}

export type InvitationLinkStatus = 'valid' | 'expired' | 'used' | 'cancelled'

export type InvitationLinkReason =
  | 'order_finalized'
  | 'self'
  | 'already_participant'

export interface InvitationLinkPreviewInvitation {
  orderNumber: string
  productName: string | null
  productUnit: string | null
  inviterBusinessName: string | null
  expiresAt: string
}

export interface InvitationLinkPreview {
  status: InvitationLinkStatus
  canRespond: boolean
  requiresLogin?: boolean
  requiresProfile?: boolean
  reason?: InvitationLinkReason
  invitation?: InvitationLinkPreviewInvitation
}

export interface AgentStep {
  tool: string
  label: string
  summary: string
  status: 'done' | 'failed'
  error?: string
}

export interface AgentSupplierQuote {
  supplierId: string
  supplierName: string
  supplierDescription: string | null
  unitPrice: number | null
  total: number | null
  minQuantity: number | null
  maxQuantity: number | null
  applicable: boolean
  isBest: boolean
  note: string
}

export type AgentPriceStatus =
  | 'available'
  | 'below_minimum'
  | 'above_maximum'
  | 'unavailable'

export interface AgentSupplierComparison {
  totalQuantity: number
  productUnit: string
  status: AgentPriceStatus
  best: {
    supplierId: string
    supplierName: string | null
    unitPrice: number
    minQuantity: number
    maxQuantity: number
  } | null
  quotes: AgentSupplierQuote[]
  minAvailable: number | null
  maxAvailable: number | null
  message: string
}

export interface AgentParticipant {
  businessId: string
  businessName: string
  quantity: number
  unitPrice: number
  subtotal: number
}

export interface AgentExcludedNeed {
  needId: string
  businessId: string
  businessName: string
  productId: string
  quantity: number
  reason: 'not_open' | 'product_mismatch' | 'incompatible' | 'uncertain'
  note: string
}

export interface AgentSavingsParticipant {
  businessId: string
  businessName: string
  quantity: number
  status: AgentPriceStatus
  unitPrice: number | null
  total: number | null
  note: string
}

export interface AgentSavings {
  individualTotal: number | null
  groupTotal: number
  savings: number | null
  note: string
  participants: AgentSavingsParticipant[]
}

export interface AgentCalculation {
  productId: string
  productName: string
  productCategory: string
  productSize: string | null
  productMaterial: string | null
  productUnit: string
  totalQuantity: number
  includedNeedIds: string[]
  excludedNeeds: AgentExcludedNeed[]
  participants: AgentParticipant[]
  supplierComparison: AgentSupplierComparison
  pricing: {
    unitPrice: number
    totalAmount: number
    minQuantity: number
    maxQuantity: number
    supplierId: string
    supplierName: string | null
    recommendation: string
  }
  savings: AgentSavings
}

export interface AgentDraft {
  groupOrderId: string
  orderNumber: string
  status: string
  productId: string
  productName: string
  productUnit: string
  supplierId: string
  supplierName: string | null
  totalQuantity: number
  totalAmount: number
  recommendation: string
  items: AgentParticipant[]
  approvals: Array<{ businessId: string; businessName: string; status: string }>
  createdAt: string
}

export interface AgentProduct {
  id: string
  name: string
  category: string
  size: string | null
  material: string | null
  unit: string
}

export interface AgentRunResponse {
  kind: 'success' | 'warning'
  message: string
  steps: AgentStep[]
  product?: AgentProduct
  supplierComparison?: AgentSupplierComparison
  calculation?: AgentCalculation
  draft?: AgentDraft
}
