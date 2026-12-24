import { z } from 'zod'
import type { FunctionDeclaration } from '@google/genai'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { ProfileDto } from '../utils/mappers.js'
import {
  getBusinessNeeds,
  findMatchingProducts,
  compareSupplierPricesTool,
  calculateGroupOrderTool,
  createOrderDraftTool,
} from '../services/agentToolService.js'
import { AppError } from '../utils/errors.js'

const uniqueNeedIds = z
  .array(z.string().uuid())
  .min(1)
  .max(100)
  .refine((ids) => new Set(ids).size === ids.length, {
    message: 'Daftar need_ids tidak boleh duplikat.',
  })

export const getBusinessNeedsSchema = z.object({
  status: z.enum(['open', 'matched', 'drafted', 'cancelled']).optional(),
  product_id: z.string().uuid().optional(),
  category: z.string().trim().max(100).optional(),
})

export const findMatchingProductsSchema = z.object({
  need_ids: uniqueNeedIds,
})

export const compareSupplierPricesSchema = z.object({
  product_id: z.string().uuid(),
  total_quantity: z.number().int().min(1).max(1_000_000),
})

export const calculateGroupOrderSchema = z.object({
  product_id: z.string().uuid(),
  need_ids: uniqueNeedIds,
})

export const createOrderDraftSchema = z.object({
  product_id: z.string().uuid(),
  need_ids: uniqueNeedIds,
  supplier_id: z.string().uuid().optional(),
})

export type GetBusinessNeedsInput = z.infer<typeof getBusinessNeedsSchema>
export type FindMatchingProductsInput = z.infer<typeof findMatchingProductsSchema>
export type CompareSupplierPricesInput = z.infer<typeof compareSupplierPricesSchema>
export type CalculateGroupOrderInput = z.infer<typeof calculateGroupOrderSchema>
export type CreateOrderDraftInput = z.infer<typeof createOrderDraftSchema>

export const toolDeclarations: FunctionDeclaration[] = [
  {
    name: 'get_business_needs',
    description: 'Mengambil daftar kebutuhan pembelian UMKM dari database. Default hanya status open. Dapat difilter berdasarkan status, produk, atau kategori.',
    parametersJsonSchema: {
      type: 'object',
      properties: {
        status: { type: 'string', enum: ['open', 'matched', 'drafted', 'cancelled'], description: 'Filter status kebutuhan (default: open)' },
        product_id: { type: 'string', format: 'uuid', description: 'Filter berdasarkan ID produk spesifik' },
        category: { type: 'string', maxLength: 100, description: 'Filter berdasarkan kategori produk' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'find_matching_products',
    description: 'Mencari produk yang cocok dengan kebutuhan yang dipilih. Memeriksa kategori, ukuran, bahan, dan satuan secara deterministik. Kebutuhan dengan spesifikasi belum lengkap ditandai uncertain (belum dapat dipastikan cocok).',
    parametersJsonSchema: {
      type: 'object',
      properties: {
        need_ids: { type: 'array', items: { type: 'string', format: 'uuid' }, minItems: 1, maxItems: 100, description: 'Daftar ID kebutuhan yang akan dicocokkan' },
      },
      required: ['need_ids'],
      additionalProperties: false,
    },
  },
  {
    name: 'compare_supplier_prices',
    description: 'Membandingkan harga supplier untuk produk dan jumlah tertentu. Mengembalikan tier harga, supplier terbaik, dan status ketersediaan. Jika di atas tier maksimum, status above_maximum dengan pesan Hubungi supplier.',
    parametersJsonSchema: {
      type: 'object',
      properties: {
        product_id: { type: 'string', format: 'uuid', description: 'ID produk yang dibandingkan harganya' },
        total_quantity: { type: 'number', minimum: 1, maximum: 1000000, description: 'Total jumlah pembelian gabungan' },
      },
      required: ['product_id', 'total_quantity'],
      additionalProperties: false,
    },
  },
  {
    name: 'calculate_group_order',
    description: 'Menghitung total kebutuhan kolektif, memilih supplier terbaik, dan mengalokasikan biaya per UMKM. Semua perhitungan divalidasi di backend. Mengembalikan includedNeedIds yang boleh dipakai untuk create_order_draft serta excludedNeeds untuk kebutuhan yang tidak memenuhi syarat.',
    parametersJsonSchema: {
      type: 'object',
      properties: {
        product_id: { type: 'string', format: 'uuid', description: 'ID produk untuk group order' },
        need_ids: { type: 'array', items: { type: 'string', format: 'uuid' }, minItems: 1, maxItems: 100, description: 'Daftar ID kebutuhan yang digabungkan' },
      },
      required: ['product_id', 'need_ids'],
      additionalProperties: false,
    },
  },
  {
    name: 'create_order_draft',
    description: 'Membuat draft group order dengan status pending_approval. Backend menghitung ulang semua harga dan validasi. Hanya membuat draft, tidak memfinalisasi. Gunakan need_ids dari includedNeedIds hasil calculate_group_order.',
    parametersJsonSchema: {
      type: 'object',
      properties: {
        product_id: { type: 'string', format: 'uuid', description: 'ID produk untuk draft' },
        need_ids: { type: 'array', items: { type: 'string', format: 'uuid' }, minItems: 1, maxItems: 100, description: 'Daftar ID kebutuhan yang akan dijadikan draft' },
        supplier_id: { type: 'string', format: 'uuid', description: 'Opsional: ID supplier pilihan. Harus sama dengan supplier terbaik hasil perhitungan backend.' },
      },
      required: ['product_id', 'need_ids'],
      additionalProperties: false,
    },
  },
]

export interface ToolStepSummary {
  tool: string
  label: string
  summary: string
  status: 'done' | 'failed'
  error?: string
}

export interface ToolExecutionResult {
  success: boolean
  data?: unknown
  error?: string
  errorCode?: string
  errorStatus?: number
  stepSummary: ToolStepSummary
}

const TOOL_LABELS: Record<string, string> = {
  get_business_needs: 'Mengambil kebutuhan UMKM',
  find_matching_products: 'Mencocokkan produk & spesifikasi',
  compare_supplier_prices: 'Membandingkan harga supplier',
  calculate_group_order: 'Menghitung kebutuhan kolektif',
  create_order_draft: 'Menyusun draft group order',
}

const FORBIDDEN_TOOL_PATTERN =
  /(finali[sz]e|submit_approved|submitapproved|approve|approval|reject|revis|respond_to|respondto|decide|decision|update_status|set_status)/i

async function executeTool(
  name: string,
  args: Record<string, unknown>,
  userClient: SupabaseClient,
  profile: ProfileDto,
): Promise<ToolExecutionResult> {
  try {
    let data: unknown
    let summary: string

    switch (name) {
      case 'get_business_needs': {
        const parsed = getBusinessNeedsSchema.parse(args)
        const needs = await getBusinessNeeds(userClient, profile, parsed)
        data = needs
        summary = needs.length
          ? `${needs.length} kebutuhan aktif dari ${new Set(needs.map((n) => n.businessId)).size} UMKM terbaca.`
          : 'Belum ada kebutuhan aktif yang tercatat.'
        break
      }
      case 'find_matching_products': {
        const parsed = findMatchingProductsSchema.parse(args)
        const matches = await findMatchingProducts(userClient, profile, parsed.need_ids)
        data = matches
        if (!matches.length) {
          summary = 'Tidak ada produk yang cocok dengan kebutuhan yang dipilih.'
        } else {
          const top = matches[0]
          const uncertainNote = top.uncertainCount > 0
            ? ` ${top.uncertainCount} kebutuhan belum dapat dipastikan cocok (spesifikasi belum lengkap).`
            : ''
          summary = `${matches.length} produk cocok. Teratas: ${top.productName} (${top.totalQuantity} ${top.unit} dari ${top.participantCount} UMKM).${uncertainNote}`
        }
        break
      }
      case 'compare_supplier_prices': {
        const parsed = compareSupplierPricesSchema.parse(args)
        const comparison = await compareSupplierPricesTool(userClient, profile, parsed.product_id, parsed.total_quantity)
        data = comparison
        if (comparison.status === 'available' && comparison.best) {
          summary = `${comparison.best.supplierName} menawarkan harga terendah Rp${comparison.best.unitPrice.toLocaleString('id-ID')} per ${comparison.productUnit} untuk tier ${comparison.best.minQuantity}-${comparison.best.maxQuantity} ${comparison.productUnit}.`
        } else {
          summary = comparison.message
        }
        break
      }
      case 'calculate_group_order': {
        const parsed = calculateGroupOrderSchema.parse(args)
        const calculation = await calculateGroupOrderTool(userClient, profile, parsed.product_id, parsed.need_ids)
        data = calculation
        const { pricing, participants } = calculation
        const splitSummary = participants.map((p) => `${p.businessName} ${p.quantity}`).join(', ')
        const excludedNote = calculation.excludedNeeds.length
          ? ` ${calculation.excludedNeeds.length} kebutuhan dikecualikan.`
          : ''
        const savingsNote = calculation.savings.savings !== null
          ? ` ${calculation.savings.note}`
          : ''
        summary = `Total ${calculation.totalQuantity} ${calculation.productUnit} dari ${participants.length} UMKM: ${splitSummary}. Harga: Rp${pricing.unitPrice.toLocaleString('id-ID')}/${calculation.productUnit}. Total: Rp${pricing.totalAmount.toLocaleString('id-ID')}.${savingsNote}${excludedNote}`
        break
      }
      case 'create_order_draft': {
        const parsed = createOrderDraftSchema.parse(args)
        const draft = await createOrderDraftTool(userClient, profile, parsed.product_id, parsed.need_ids, parsed.supplier_id)
        data = draft
        const unitPrice = draft.items[0]?.unitPrice ?? 0
        summary = `Draft ${draft.orderNumber} dibuat: ${draft.totalQuantity} ${draft.productUnit} × Rp${unitPrice.toLocaleString('id-ID')} = Rp${draft.totalAmount.toLocaleString('id-ID')}. Menunggu persetujuan ${draft.approvals.length} UMKM.`
        break
      }
      default: {
        if (FORBIDDEN_TOOL_PATTERN.test(name)) {
          throw new AppError(
            403,
            'APPROVAL_BYPASS_ATTEMPT',
            'Agent tidak diizinkan memfinalisasi atau mengubah status persetujuan. Agent hanya dapat membuat draft pending_approval.',
          )
        }
        throw new AppError(400, 'UNKNOWN_TOOL', 'Tool tidak dikenal.')
      }
    }

    return {
      success: true,
      data,
      stepSummary: {
        tool: name,
        label: TOOL_LABELS[name] ?? name,
        summary,
        status: 'done',
      },
    }
  } catch (error) {
    let appError: AppError
    if (error instanceof AppError) {
      appError = error
    } else if (error instanceof z.ZodError) {
      appError = new AppError(400, 'VALIDATION_ERROR', 'Argumen tool tidak valid.')
    } else {
      appError = new AppError(500, 'TOOL_EXECUTION_ERROR', 'Terjadi kesalahan saat mengeksekusi tool.')
    }

    return {
      success: false,
      error: appError.message,
      errorCode: appError.code,
      errorStatus: appError.status,
      stepSummary: {
        tool: name,
        label: TOOL_LABELS[name] ?? name,
        summary: `Gagal: ${appError.message}`,
        status: 'failed',
        error: appError.code,
      },
    }
  }
}

export async function executeTools(
  functionCalls: Array<{ name: string; args: Record<string, unknown>; id?: string }>,
  userClient: SupabaseClient,
  profile: ProfileDto,
): Promise<ToolExecutionResult[]> {
  const results: ToolExecutionResult[] = []
  let failed = false

  for (const call of functionCalls) {
    if (failed) {
      results.push({
        success: false,
        error: 'Tool tidak dijalankan karena langkah sebelumnya gagal.',
        errorCode: 'TOOL_SKIPPED',
        errorStatus: 422,
        stepSummary: {
          tool: call.name,
          label: TOOL_LABELS[call.name] ?? call.name,
          summary: 'Dilewati karena langkah sebelumnya gagal.',
          status: 'failed',
          error: 'TOOL_SKIPPED',
        },
      })
      continue
    }

    const result = await executeTool(call.name, call.args, userClient, profile)
    results.push(result)
    if (!result.success) failed = true
  }

  return results
}
