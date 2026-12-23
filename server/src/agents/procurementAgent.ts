import {
  GoogleGenAI,
  type Content,
  type Part,
  type GenerateContentConfig,
  type FunctionCall,
  FunctionCallingConfigMode,
} from '@google/genai'
import { env } from '../config/env.js'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { ProfileDto } from '../utils/mappers.js'
import { AppError } from '../utils/errors.js'
import { isTransientGeminiError, mapGeminiError } from '../utils/aiErrors.js'
import {
  toolDeclarations,
  executeTools,
  type ToolStepSummary,
} from '../tools/procurementTools.js'
import type {
  GroupOrderCalculationDto,
  MatchingProductDto,
  OrderDraftDto,
} from '../services/agentToolService.js'
import type { SupplierPriceComparison } from '../services/pricingService.js'

const MAX_TOOL_CALLS = 8
const MAX_TURNS = MAX_TOOL_CALLS + 2
const MAX_GEMINI_ATTEMPTS = 2
const RETRY_MIN_REMAINING_MS = 5_000
const TOTAL_TIMEOUT_MS = 60_000
const REQUEST_TIMEOUT_MS = 30_000
const RATE_LIMIT_WINDOW_MS = 60_000
const RATE_LIMIT_MAX_REQUESTS = 10

interface RateLimitEntry {
  count: number
  windowStart: number
}

const rateLimitMap = new Map<string, RateLimitEntry>()
const activeRuns = new Map<string, AbortController>()

function checkRateLimit(userId: string): void {
  const now = Date.now()
  const entry = rateLimitMap.get(userId)

  if (!entry || now - entry.windowStart > RATE_LIMIT_WINDOW_MS) {
    rateLimitMap.set(userId, { count: 1, windowStart: now })
    return
  }

  if (entry.count >= RATE_LIMIT_MAX_REQUESTS) {
    throw new AppError(
      429,
      'RATE_LIMIT_EXCEEDED',
      'Terlalu banyak permintaan AI. Silakan tunggu sebentar.',
      { retryAfterMs: RATE_LIMIT_WINDOW_MS - (now - entry.windowStart) },
    )
  }

  entry.count += 1
}

function acquireRunLock(userId: string): AbortController {
  if (activeRuns.has(userId)) {
    throw new AppError(
      409,
      'CONCURRENT_RUN',
      'Masih ada proses AI yang berjalan. Tunggu hingga selesai atau batalkan.',
    )
  }
  const controller = new AbortController()
  activeRuns.set(userId, controller)
  return controller
}

function releaseRunLock(userId: string): void {
  activeRuns.delete(userId)
}

function timeoutError(): AppError {
  return new AppError(
    504,
    'AGENT_TIMEOUT',
    'Waktu proses AI melebihi batas 60 detik. Silakan coba lagi dengan instruksi yang lebih sederhana.',
  )
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  if (ms <= 0) {
    return Promise.reject(timeoutError())
  }
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(timeoutError()), ms)
    promise.then(
      (value) => {
        clearTimeout(timer)
        resolve(value)
      },
      (error: unknown) => {
        clearTimeout(timer)
        reject(error)
      },
    )
  })
}

function buildSystemInstruction(): string {
  return `Anda adalah AI Procurement Agent untuk platform Himpun yang membantu UMKM melakukan pembelian bersama (group purchasing).

ATURAN WAJIB:
1. Anda HANYA BOLEH membuat DRAFT group order (status: pending_approval). DILARANG KERAS memfinalisasi, mengonfirmasi pembelian, mengubah status approval, atau mengirim pesanan ke supplier. Jika user meminta finalisasi/persetujuan otomatis, jelaskan bahwa Anda hanya dapat membuat draft dan persetujuan harus dilakukan manusia.
2. Semua perhitungan harga, total, dan alokasi biaya HARUS dilakukan oleh backend melalui tools. JANGAN PERNAH mengarang angka, harga, supplier, atau status.
3. Pencocokan produk HARUS berdasarkan kategori, ukuran, material, dan satuan (bukan nama). Pencocokan WAJIB dilakukan melalui tool find_matching_products; jangan menilai kecocokan hanya dari hasil get_business_needs. Jika spesifikasi penting berbeda atau tidak lengkap (uncertain), tandai sebagai "belum dapat dipastikan cocok" dan jangan masukkan ke draft.
4. Jika total quantity di bawah minimum tier: jangan buat draft, jelaskan kekurangan quantity dan minta tambah quantity. Data angka ambil dari backend.
5. Jika total quantity di atas batas tier maksimum: jangan buat draft, sampaikan "Hubungi supplier" untuk negosiasi harga langsung.
6. Jika tidak ada harga supplier: jangan buat draft, laporkan bahwa data harga belum tersedia.
7. Tools dipanggil sesuai alur:
   - get_business_needs → find_matching_products → compare_supplier_prices → calculate_group_order → create_order_draft
   - create_order_draft HANYA BOLEH dipanggil SETELAH calculate_group_order berhasil, dan gunakan need_ids dari includedNeedIds hasil calculate_group_order.
   - Jika compare_supplier_prices menunjukkan status bukan "available" (below_minimum, above_maximum, unavailable), JANGAN panggil calculate_group_order atau create_order_draft.
8. Maksimal 8 pemanggilan tool. Jika batas tercapai, hentikan dan minta instruksi lebih spesifik.
9. Selalu jawab dalam Bahasa Indonesia yang natural dan mudah dipahami UMKM. Gunakan hanya data yang dikembalikan tools.
10. JANGAN menampilkan chain-of-thought atau proses berpikir internal. Berikan ringkasan tindakan, data pendukung, dan rekomendasi.
11. Jika user secara eksplisit membatasi peserta (misalnya hanya UMKM tertentu atau mengecualikan UMKM tertentu), sertakan HANYA need_ids milik UMKM yang diminta pada find_matching_products, calculate_group_order, dan create_order_draft. Jika user tidak membatasi peserta, gunakan semua kebutuhan open yang cocok. Jangan mengubah atau mengarang nama UMKM.

ALUR KERJA:
1. Pahami permintaan user (perhatikan produk target bila disebut).
2. PANGGIL get_business_needs untuk mengambil kebutuhan aktif yang relevan.
3. PANGGIL find_matching_products dengan need_ids yang relevan, lalu gunakan hasil evaluasinya (compatible/uncertain/incompatible) untuk melanjutkan.
4. PANGGIL compare_supplier_prices dengan product_id dan total_quantity.
5. Jika tersedia, PANGGIL calculate_group_order dengan product_id dan need_ids yang kompatibel.
6. PANGGIL create_order_draft dengan need_ids dari includedNeedIds.
7. Jelaskan hasil akhir: produk, spesifikasi, total qty, peserta, supplier terpilih, harga/unit, total biaya, pembagian biaya, estimasi penghematan (jika ada), dan status draft pending_approval.

Jika informasi tidak cukup, tanya user. Jangan memaksakan alur atau melompati validasi backend.`
}

function createAiClient(): GoogleGenAI {
  if (!env.geminiApiKey) {
    throw new AppError(503, 'GEMINI_API_KEY_MISSING', 'GEMINI_API_KEY tidak dikonfigurasi.')
  }
  return new GoogleGenAI({ apiKey: env.geminiApiKey })
}

function createFunctionResponsePart(call: FunctionCall, response: Record<string, unknown>): Part {
  return {
    functionResponse: {
      id: call.id ?? '',
      name: call.name ?? '',
      response,
    },
  }
}

function extractFunctionCalls(response: { candidates?: Array<{ content?: { parts?: Part[] } }> }): FunctionCall[] {
  const candidate = response.candidates?.[0]
  if (!candidate?.content?.parts) return []
  return candidate.content.parts
    .filter((part): part is Part & { functionCall: FunctionCall } => !!part.functionCall)
    .map((part) => part.functionCall!)
}

function extractText(response: { candidates?: Array<{ content?: { parts?: Part[] } }> }): string {
  const candidate = response.candidates?.[0]
  if (!candidate?.content?.parts) return ''
  return candidate.content.parts
    .filter(
      (part) =>
        typeof part.text === 'string' &&
        !(part as Part & { thought?: boolean }).thought,
    )
    .map((part) => part.text)
    .join('')
}

export interface AgentProductDto {
  id: string
  name: string
  category: string
  size: string | null
  material: string | null
  unit: string
}

export interface AgentRunResult {
  kind: 'success' | 'warning'
  message: string
  steps: ToolStepSummary[]
  product?: AgentProductDto
  supplierComparison?: SupplierPriceComparison
  calculation?: GroupOrderCalculationDto
  draft?: OrderDraftDto
}

interface CapturedData {
  product?: AgentProductDto
  comparison?: SupplierPriceComparison
  calculation?: GroupOrderCalculationDto
  draft?: OrderDraftDto
}

function draftFallbackMessage(draft: OrderDraftDto): string {
  const unitPrice = draft.items[0]?.unitPrice ?? 0
  return `Draft ${draft.orderNumber} berhasil dibuat dengan status ${draft.status}. Total ${draft.totalQuantity} ${draft.productUnit} senilai Rp${draft.totalAmount.toLocaleString('id-ID')} (Rp${unitPrice.toLocaleString('id-ID')} per ${draft.productUnit}) dari ${draft.items.length} UMKM. Draft menunggu persetujuan ${draft.approvals.length} UMKM dan belum difinalisasi.`
}

export async function runProcurementAgent(
  userClient: SupabaseClient,
  profile: ProfileDto,
  instruction: string,
): Promise<AgentRunResult> {
  const userId = profile.id
  const abortController = acquireRunLock(userId)

  try {
    checkRateLimit(userId)
    const ai = createAiClient()
    const deadline = Date.now() + TOTAL_TIMEOUT_MS

    const contents: Content[] = [
      { role: 'user', parts: [{ text: instruction }] },
    ]
    const allSteps: ToolStepSummary[] = []
    const captured: CapturedData = {}
    let toolCallCount = 0
    let finalText = ''
    let forcedOutcome: 'success' | 'warning' | null = null
    let warningNote: string | undefined

    for (let turn = 0; turn < MAX_TURNS; turn += 1) {
      const remaining = deadline - Date.now()
      if (remaining <= 0) throw timeoutError()

      const toolsEnabled = forcedOutcome === null && !captured.draft
      let response: Awaited<ReturnType<typeof ai.models.generateContent>> | null = null
      let lastGeminiError: unknown = null
      for (let attempt = 0; attempt < MAX_GEMINI_ATTEMPTS; attempt += 1) {
        const attemptRemaining = deadline - Date.now()
        if (attemptRemaining <= 0) throw timeoutError()
        const config: GenerateContentConfig = {
          ...(toolsEnabled
            ? {
                tools: [{ functionDeclarations: toolDeclarations }],
                toolConfig: {
                  functionCallingConfig: { mode: FunctionCallingConfigMode.AUTO },
                },
              }
            : {}),
          systemInstruction: buildSystemInstruction(),
          httpOptions: {
            timeout: Math.min(REQUEST_TIMEOUT_MS, attemptRemaining),
            retryOptions: { attempts: 1 },
          },
          abortSignal: abortController.signal,
        }

        try {
          response = await withTimeout(
            ai.models.generateContent({
              model: env.geminiModel,
              contents,
              config,
            }),
            attemptRemaining,
          )
          break
        } catch (error) {
          lastGeminiError = error
          const canRetry =
            attempt + 1 < MAX_GEMINI_ATTEMPTS &&
            deadline - Date.now() > RETRY_MIN_REMAINING_MS &&
            isTransientGeminiError(error)
          if (!canRetry) throw error
          await new Promise((resolve) => setTimeout(resolve, 200))
        }
      }
      if (!response) throw lastGeminiError ?? new Error('Respons AI kosong.')

      const functionCalls = toolsEnabled ? extractFunctionCalls(response) : []

      if (!functionCalls.length) {
        finalText = extractText(response).trim()
        break
      }

      if (toolCallCount + functionCalls.length > MAX_TOOL_CALLS) {
        warningNote =
          'Batas maksimal 8 pemanggilan tool tercapai. Berikan instruksi yang lebih spesifik.'
        forcedOutcome = 'warning'
        break
      }

      const callInputs = functionCalls.map((fc) => ({
        name: fc.name ?? '',
        args: fc.args ?? {},
        id: fc.id,
      }))
      toolCallCount += callInputs.length

      const execRemaining = deadline - Date.now()
      if (execRemaining <= 0) throw timeoutError()
      const results = await withTimeout(
        executeTools(callInputs, userClient, profile),
        execRemaining,
      )

      for (const result of results) {
        allSteps.push(result.stepSummary)
      }

      results.forEach((result, index) => {
        if (!result.success) return
        const toolName = callInputs[index].name

        if (toolName === 'find_matching_products') {
          const matches = result.data as MatchingProductDto[] | undefined
          if (matches?.length && !captured.product) {
            const top = matches[0]
            captured.product = {
              id: top.productId,
              name: top.productName,
              category: top.category,
              size: top.size,
              material: top.material,
              unit: top.unit,
            }
          }
        } else if (toolName === 'compare_supplier_prices') {
          captured.comparison = result.data as SupplierPriceComparison
        } else if (toolName === 'calculate_group_order') {
          const calculation = result.data as GroupOrderCalculationDto
          captured.calculation = calculation
          captured.comparison = calculation.supplierComparison
          captured.product = {
            id: calculation.productId,
            name: calculation.productName,
            category: calculation.productCategory,
            size: calculation.productSize,
            material: calculation.productMaterial,
            unit: calculation.productUnit,
          }
        } else if (toolName === 'create_order_draft') {
          const draft = result.data as OrderDraftDto
          captured.draft = draft
          captured.product ??= {
            id: draft.productId,
            name: draft.productName,
            category: '',
            size: null,
            material: null,
            unit: draft.productUnit,
          }
        }
      })

      const responseParts: Part[] = functionCalls.map((call, index) => {
        const result = results[index]
        if (result.success) {
          return createFunctionResponsePart(call, { output: result.data })
        }
        return createFunctionResponsePart(call, {
          error: {
            code: result.errorCode ?? 'TOOL_EXECUTION_ERROR',
            message: result.error ?? 'Tool gagal dijalankan.',
          },
        })
      })

      const modelContent = response.candidates?.[0]?.content
      if (modelContent) {
        contents.push({ role: 'model', parts: modelContent.parts ?? [] })
      }
      contents.push({ role: 'user', parts: responseParts })

      const failure = results.find((result) => !result.success)
      if (failure) {
        const status = failure.errorStatus ?? 500
        if (status >= 500) {
          throw new AppError(
            status,
            failure.errorCode ?? 'TOOL_EXECUTION_ERROR',
            failure.error ?? 'Terjadi kesalahan saat mengeksekusi tool.',
          )
        }
        warningNote = failure.error ?? 'Proses tidak dapat dilanjutkan.'
        forcedOutcome = 'warning'
        continue
      }

      if (captured.draft) {
        forcedOutcome = 'success'
      }
    }

    const comparisonNote =
      captured.comparison && captured.comparison.status !== 'available'
        ? captured.comparison.message
        : undefined
    const requiredNote = warningNote ?? comparisonNote

    let kind: AgentRunResult['kind']
    let fallback: string

    if (captured.draft) {
      kind = 'success'
      fallback = draftFallbackMessage(captured.draft)
    } else {
      kind = 'warning'
      fallback =
        requiredNote ??
        'Proses tidak menghasilkan draft. Silakan coba dengan instruksi yang berbeda.'
    }

    let message = finalText || fallback
    if (kind !== 'success' && requiredNote && !message.includes(requiredNote)) {
      message = `${message}\n\n${requiredNote}`
    }
    if (!message.trim()) message = fallback

    return {
      kind,
      message,
      steps: allSteps,
      ...(captured.product ? { product: captured.product } : {}),
      ...(captured.comparison ? { supplierComparison: captured.comparison } : {}),
      ...(captured.calculation ? { calculation: captured.calculation } : {}),
      ...(captured.draft ? { draft: captured.draft } : {}),
    }
  } catch (error) {
    if (error instanceof AppError) throw error
    throw mapGeminiError(error)
  } finally {
    abortController.abort()
    releaseRunLock(userId)
  }
}
