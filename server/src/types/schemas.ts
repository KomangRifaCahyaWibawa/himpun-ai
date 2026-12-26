import { z } from 'zod'

const uuid = z.string().uuid()
const requiredText = (max: number) => z.string().trim().min(1).max(max)

function optionalQueryString(max = 100) {
  return z.preprocess(
    (value) =>
      typeof value === 'string' && value.trim() === '' ? undefined : value,
    z.string().trim().max(max).optional(),
  )
}

function optionalQueryUuid() {
  return z.preprocess(
    (value) =>
      typeof value === 'string' && value.trim() === '' ? undefined : value,
    uuid.optional(),
  )
}

export const idParamSchema = z.object({ id: uuid }).strict()

export const completeProfileBodySchema = z
  .object({
    ownerName: requiredText(120),
    businessName: requiredText(120),
    businessType: requiredText(80),
    address: z.string().trim().max(500).optional(),
  })
  .strict()

export const productListQuerySchema = z
  .object({
    search: optionalQueryString(100),
    category: optionalQueryString(100),
  })
  .strict()

export const supplierPriceListQuerySchema = z
  .object({
    productId: optionalQueryUuid(),
    supplierId: optionalQueryUuid(),
  })
  .strict()

export const needListQuerySchema = z
  .object({
    status: z.preprocess(
      (value) =>
        typeof value === 'string' && value.trim() === '' ? undefined : value,
      z.enum(['open', 'matched', 'drafted', 'cancelled']).optional(),
    ),
    productId: optionalQueryUuid(),
  })
  .strict()

export const createNeedBodySchema = z
  .object({
    productId: uuid,
    quantity: z.number().int().min(1).max(1_000_000),
    note: z.string().trim().max(500).optional().default(''),
  })
  .strict()

export const createGroupOrderBodySchema = z
  .object({
    productId: uuid,
    needIds: z
      .array(uuid)
      .min(1)
      .max(100)
      .refine((ids) => new Set(ids).size === ids.length, {
        message: 'Daftar kebutuhan tidak boleh duplikat.',
      }),
  })
  .strict()

export const respondApprovalBodySchema = z.discriminatedUnion('decision', [
  z.object({ decision: z.literal('approved') }).strict(),
  z
    .object({
      decision: z.literal('rejected'),
      rejectionReason: z.string().trim().min(1).max(500),
    })
    .strict(),
])

export const reviseGroupOrderBodySchema = z
  .object({
    supplierId: uuid.optional(),
    items: z
      .array(
        z
          .object({
            businessId: uuid,
            quantity: z.number().int().min(1).max(1_000_000),
          })
          .strict(),
      )
      .min(1)
      .max(100),
  })
  .strict()

export const createInvitationBodySchema = z.discriminatedUnion('mode', [
  z
    .object({
      mode: z.literal('email'),
      groupOrderId: uuid,
      email: z.string().trim().email().max(254),
      message: z.string().trim().max(500).optional(),
    })
    .strict(),
  z
    .object({
      mode: z.literal('link'),
      groupOrderId: uuid,
      message: z.string().trim().max(500).optional(),
    })
    .strict(),
])

export const tokenParamSchema = z
  .object({
    token: z.string().trim().min(1).max(200),
  })
  .strict()

export const acceptInvitationBodySchema = z
  .object({
    quantity: z.number().int().min(1).max(1_000_000),
  })
  .strict()

export const declineInvitationBodySchema = z
  .object({
    reason: z.string().trim().max(500).optional(),
  })
  .strict()

export const agentRunBodySchema = z
  .object({
    instruction: z.string().trim().min(1).max(1000),
  })
  .strict()

export type CompleteProfileBody = z.infer<typeof completeProfileBodySchema>
export type AgentRunBody = z.infer<typeof agentRunBodySchema>
export type ProductListQuery = z.infer<typeof productListQuerySchema>
export type SupplierPriceListQuery = z.infer<
  typeof supplierPriceListQuerySchema
>
export type NeedListQuery = z.infer<typeof needListQuerySchema>
export type CreateNeedBody = z.infer<typeof createNeedBodySchema>
export type CreateGroupOrderBody = z.infer<typeof createGroupOrderBodySchema>
export type ReviseGroupOrderBody = z.infer<typeof reviseGroupOrderBodySchema>
export type RespondApprovalBody = z.infer<typeof respondApprovalBodySchema>
export type CreateInvitationBody = z.infer<typeof createInvitationBodySchema>
export type AcceptInvitationBody = z.infer<typeof acceptInvitationBodySchema>
export type DeclineInvitationBody = z.infer<typeof declineInvitationBodySchema>
export type TokenParam = z.infer<typeof tokenParamSchema>
