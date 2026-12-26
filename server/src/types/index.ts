import type { SupabaseClient } from '@supabase/supabase-js'
import type { ProfileDto } from '../utils/mappers.js'

export type Role = 'owner' | 'admin'
export type NeedStatus = 'open' | 'matched' | 'drafted' | 'cancelled'
export type ApprovalStatus = 'pending' | 'approved' | 'rejected'
export type InvitationMode = 'email' | 'link'
export type InvitationRecordStatus =
  | 'pending'
  | 'accepted'
  | 'declined'
  | 'cancelled'
export type InvitationStatus = InvitationRecordStatus | 'expired'
export type GroupOrderStatus =
  | 'draft'
  | 'pending_approval'
  | 'approved'
  | 'rejected'
  | 'needs_revision'
  | 'finalized'

export interface SpecificationSnapshot {
  category: string
  size: string | null
  material: string | null
  unit: string
  [key: string]: unknown
}

export interface BusinessRow {
  id: string
  name: string
  owner_name: string
  business_type: string
  address: string | null
  created_at: string
  updated_at: string
}

export interface UserRow {
  id: string
  business_id: string
  full_name: string
  email: string
  role: Role
  created_at: string
  updated_at: string
}

export interface ProductRow {
  id: string
  name: string
  category: string
  description: string | null
  size: string | null
  material: string | null
  unit: string
  image_url: string | null
  created_at: string
  updated_at: string
}

export interface SupplierRow {
  id: string
  name: string
  description: string | null
  created_at: string
  updated_at: string
}

export interface SupplierPriceRow {
  id: string
  supplier_id: string
  product_id: string
  min_quantity: number
  max_quantity: number
  unit_price: number
  created_at: string
  updated_at: string
}

export interface PurchaseNeedRow {
  id: string
  business_id: string
  product_id: string
  quantity: number
  specification_snapshot: SpecificationSnapshot
  note: string
  status: NeedStatus
  group_order_id: string | null
  created_at: string
  updated_at: string
}

export interface GroupOrderRow {
  id: string
  order_number: string
  status: GroupOrderStatus
  draft_version: number
  total_quantity: number
  total_amount: number
  supplier_id: string
  recommendation: string | null
  created_at: string
  updated_at: string
}

export interface GroupOrderItemRow {
  id: string
  group_order_id: string
  business_id: string
  product_id: string
  quantity: number
  unit_price: number
  subtotal: number
  created_at: string
}

export interface ApprovalRow {
  id: string
  group_order_id: string
  business_id: string
  draft_version: number
  approver_user_id: string | null
  status: ApprovalStatus
  rejection_reason: string | null
  responded_at: string | null
  created_at: string
  updated_at: string
}

export interface GroupOrderInvitationRow {
  id: string
  group_order_id: string
  inviter_business_id: string
  inviter_user_id: string
  invitee_business_id: string | null
  mode: InvitationMode
  invitee_email: string | null
  token_hash: string | null
  status: InvitationRecordStatus
  message: string | null
  accepted_quantity: number | null
  decline_reason: string | null
  responded_by_user_id: string | null
  responded_at: string | null
  expires_at: string
  created_at: string
  updated_at: string
}

export interface AuthUser {
  id: string
  email: string | null
}

declare global {
  namespace Express {
    interface Request {
      authUser?: AuthUser
      profile?: ProfileDto
      supabase?: SupabaseClient
      validated: {
        body?: unknown
        query?: unknown
        params?: unknown
      }
    }
  }
}
