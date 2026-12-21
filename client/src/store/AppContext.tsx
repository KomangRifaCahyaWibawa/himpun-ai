import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import { seedData } from '../data/dummy'
import type {
  Account,
  AgentRunResult,
  AgentStep,
  Approval,
  Business,
  DemoData,
  GroupOrder,
  GroupOrderStatus,
  Product,
  PurchaseNeed,
  Supplier,
  SupplierPrice,
} from '../types'
import { formatRupiah } from '../utils/format'
import {
  buildOrderItems,
  getBestQuote,
  getSupplierQuotes,
  matchesProductSpec,
} from '../utils/pricing'

const STORAGE_KEY = 'belanjabareng-demo-v1'

export interface RegisterInput {
  ownerName: string
  businessName: string
  businessType: string
  email: string
  password: string
}

export interface AddNeedInput {
  productId: string
  quantity: number
  note: string
}

export interface RunAgentInput {
  productId: string
  instruction: string
}

export interface DemoAccount {
  businessName: string
  ownerName: string
  email: string
}

export type AuthResult = { ok: true } | { ok: false; error: string }
export type AddNeedResult =
  | { ok: true; needId: string }
  | { ok: false; error: string }
export type ActionResult = { ok: true } | { ok: false; error: string }

interface AppContextValue {
  businesses: Business[]
  products: Product[]
  suppliers: Supplier[]
  supplierPrices: SupplierPrice[]
  needs: PurchaseNeed[]
  groupOrders: GroupOrder[]
  currentAccount: Account | null
  currentBusiness: Business | null
  pendingApprovals: Approval[]
  demoAccounts: DemoAccount[]
  login: (email: string, password: string) => AuthResult
  logout: () => void
  register: (input: RegisterInput) => AuthResult
  addNeed: (input: AddNeedInput) => AddNeedResult
  runAgent: (input: RunAgentInput) => AgentRunResult
  respondApproval: (
    approvalId: string,
    decision: 'approved' | 'rejected',
    reason?: string,
  ) => ActionResult
  finalizeOrder: (orderId: string) => ActionResult
}

const AppContext = createContext<AppContextValue | null>(null)

function isDemoData(value: unknown): value is DemoData {
  if (!value || typeof value !== 'object') return false
  const data = value as Partial<DemoData>
  return (
    Array.isArray(data.businesses) &&
    Array.isArray(data.accounts) &&
    Array.isArray(data.products) &&
    Array.isArray(data.suppliers) &&
    Array.isArray(data.supplierPrices) &&
    Array.isArray(data.needs) &&
    Array.isArray(data.groupOrders) &&
    (data.currentAccountId === null ||
      typeof data.currentAccountId === 'string')
  )
}

function loadData(): DemoData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed: unknown = JSON.parse(raw)
      if (isDemoData(parsed)) return parsed
    }
  } catch {
    // Data rusak atau localStorage diblokir: mulai dari data demo bersih.
  }
  return structuredClone(seedData)
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<DemoData>(loadData)

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    } catch {
      // localStorage penuh atau diblokir: sesi demo tetap berjalan di memori.
    }
  }, [data])

  const currentAccount =
    data.accounts.find((account) => account.id === data.currentAccountId) ??
    null
  const currentBusiness = currentAccount
    ? (data.businesses.find(
        (business) => business.id === currentAccount.businessId,
      ) ?? null)
    : null

  const pendingApprovals = currentBusiness
    ? data.groupOrders
        .filter((order) => order.status === 'pending_approval')
        .flatMap((order) =>
          order.approvals.filter(
            (approval) =>
              approval.businessId === currentBusiness.id &&
              approval.status === 'pending',
          ),
        )
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    : []

  const demoAccounts: DemoAccount[] = seedData.accounts.map((account) => ({
    businessName:
      seedData.businesses.find(
        (business) => business.id === account.businessId,
      )?.name ?? 'UMKM Demo',
    ownerName: account.fullName,
    email: account.email,
  }))

  // shortcut: kredensial demo disimpan apa adanya di localStorage browser;
  // diganti Supabase Auth dan validasi backend di Phase 3–5.
  function login(email: string, password: string): AuthResult {
    const normalizedEmail = email.trim().toLowerCase()
    const account = data.accounts.find(
      (item) =>
        item.email.toLowerCase() === normalizedEmail &&
        item.password === password,
    )
    if (!account) {
      return { ok: false, error: 'Email atau password salah.' }
    }
    setData((prev) => ({ ...prev, currentAccountId: account.id }))
    return { ok: true }
  }

  function logout() {
    setData((prev) => ({ ...prev, currentAccountId: null }))
  }

  function register(input: RegisterInput): AuthResult {
    const ownerName = input.ownerName.trim()
    const businessName = input.businessName.trim()
    const businessType = input.businessType.trim()
    const email = input.email.trim().toLowerCase()

    if (ownerName.length < 2) {
      return { ok: false, error: 'Nama pemilik minimal 2 karakter.' }
    }
    if (businessName.length < 2) {
      return { ok: false, error: 'Nama UMKM minimal 2 karakter.' }
    }
    if (!businessType) {
      return { ok: false, error: 'Pilih jenis usaha terlebih dahulu.' }
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { ok: false, error: 'Format email belum benar.' }
    }
    if (input.password.length < 8) {
      return { ok: false, error: 'Password minimal 8 karakter.' }
    }
    if (
      data.accounts.some(
        (account) => account.email.toLowerCase() === email,
      )
    ) {
      return {
        ok: false,
        error: 'Email sudah terdaftar. Gunakan email lain atau masuk.',
      }
    }

    const account: Account = {
      id: `acc-${crypto.randomUUID()}`,
      businessId: `biz-${crypto.randomUUID()}`,
      fullName: ownerName,
      email,
      password: input.password,
      role: 'owner',
    }
    const business: Business = {
      id: account.businessId,
      name: businessName,
      ownerName,
      businessType,
      address: '',
    }

    setData((prev) => ({
      ...prev,
      businesses: [...prev.businesses, business],
      accounts: [...prev.accounts, account],
      currentAccountId: account.id,
    }))
    return { ok: true }
  }

  function addNeed(input: AddNeedInput): AddNeedResult {
    if (!currentBusiness) {
      return { ok: false, error: 'Sesi UMKM tidak ditemukan. Silakan masuk kembali.' }
    }
    const product = data.products.find((item) => item.id === input.productId)
    if (!product) {
      return { ok: false, error: 'Produk tidak ditemukan di katalog.' }
    }
    if (
      !Number.isInteger(input.quantity) ||
      input.quantity < 1 ||
      input.quantity > 1_000_000
    ) {
      return {
        ok: false,
        error: 'Jumlah harus bilangan bulat antara 1 dan 1.000.000.',
      }
    }
    const note = input.note.trim()
    if (note.length > 500) {
      return { ok: false, error: 'Catatan tambahan maksimal 500 karakter.' }
    }

    const need: PurchaseNeed = {
      id: `need-${crypto.randomUUID()}`,
      businessId: currentBusiness.id,
      productId: product.id,
      quantity: input.quantity,
      specification: {
        category: product.category,
        size: product.size,
        material: product.material,
        unit: product.unit,
      },
      note,
      status: 'open',
      createdAt: new Date().toISOString(),
    }
    setData((prev) => ({ ...prev, needs: [...prev.needs, need] }))
    return { ok: true, needId: need.id }
  }

  function runAgent(input: RunAgentInput): AgentRunResult {
    if (!currentBusiness) {
      return {
        kind: 'warning',
        message: 'Sesi UMKM tidak ditemukan. Silakan masuk kembali.',
        steps: [
          {
            tool: 'get_business_needs',
            label: 'Mengambil kebutuhan UMKM',
            summary: 'Sesi UMKM tidak ditemukan.',
            status: 'failed',
          },
        ],
      }
    }

    const product = data.products.find((item) => item.id === input.productId)
    if (!product) {
      return {
        kind: 'warning',
        message: 'Produk yang dipilih tidak ditemukan di katalog.',
        steps: [
          {
            tool: 'find_matching_products',
            label: 'Mencocokkan produk & spesifikasi',
            summary: 'Produk tidak ditemukan di katalog.',
            status: 'failed',
          },
        ],
      }
    }

    const businessNameOf = (businessId: string) =>
      data.businesses.find((business) => business.id === businessId)?.name ??
      'UMKM'

    const allOpenNeeds = data.needs.filter((need) => need.status === 'open')
    const openBusinessCount = new Set(
      allOpenNeeds.map((need) => need.businessId),
    ).size
    const stepGetNeeds: AgentStep = {
      tool: 'get_business_needs',
      label: 'Mengambil kebutuhan UMKM',
      summary: allOpenNeeds.length
        ? `${allOpenNeeds.length} kebutuhan aktif dari ${openBusinessCount} UMKM terbaca.`
        : 'Belum ada kebutuhan aktif yang tercatat.',
      status: 'done',
    }

    const matchedNeeds = allOpenNeeds.filter((need) =>
      matchesProductSpec(need, product),
    )
    if (!matchedNeeds.length) {
      return {
        kind: 'warning',
        message: `Belum ada kebutuhan aktif yang cocok dengan ${product.name} (${product.size}, ${product.material}). Coba produk lain atau ajukan kebutuhan baru terlebih dahulu.`,
        steps: [
          stepGetNeeds,
          {
            tool: 'find_matching_products',
            label: 'Mencocokkan produk & spesifikasi',
            summary:
              'Tidak ada kebutuhan aktif yang cocok dengan spesifikasi produk ini.',
            status: 'failed',
          },
        ],
        productId: product.id,
      }
    }

    if (
      !matchedNeeds.some((need) => need.businessId === currentBusiness.id)
    ) {
      return {
        kind: 'warning',
        message: `UMKM Anda belum mengajukan kebutuhan untuk ${product.name}. Ajukan kebutuhan Anda terlebih dahulu agar bisa ikut dalam group order.`,
        steps: [
          stepGetNeeds,
          {
            tool: 'find_matching_products',
            label: 'Mencocokkan produk & spesifikasi',
            summary: `${matchedNeeds.length} kebutuhan cocok, tetapi UMKM Anda belum memiliki kebutuhan aktif untuk produk ini.`,
            status: 'failed',
          },
        ],
        productId: product.id,
      }
    }

    const stepMatch: AgentStep = {
      tool: 'find_matching_products',
      label: 'Mencocokkan produk & spesifikasi',
      summary: `${matchedNeeds.length} kebutuhan cocok: ${product.size}, ${product.material}, satuan ${product.unit}.`,
      status: 'done',
    }

    const quantities = new Map<string, number>()
    for (const need of matchedNeeds) {
      quantities.set(
        need.businessId,
        (quantities.get(need.businessId) ?? 0) + need.quantity,
      )
    }
    const participants = [...quantities.entries()].map(
      ([businessId, quantity]) => ({ businessId, quantity }),
    )
    const totalQuantity = participants.reduce(
      (sum, participant) => sum + participant.quantity,
      0,
    )
    const splitSummary = participants
      .map(
        (participant) =>
          `${businessNameOf(participant.businessId)} ${participant.quantity}`,
      )
      .join(', ')
    const stepCalculate: AgentStep = {
      tool: 'calculate_group_order',
      label: 'Menghitung kebutuhan kolektif',
      summary: `Total ${totalQuantity} ${product.unit} dari ${participants.length} UMKM: ${splitSummary}.`,
      status: 'done',
    }

    const quotes = getSupplierQuotes(
      data.supplierPrices,
      product.id,
      data.suppliers,
      totalQuantity,
    )
    const best = getBestQuote(quotes)

    if (!best || best.unitPrice === null) {
      const productPrices = data.supplierPrices.filter(
        (price) => price.productId === product.id,
      )
      let hint = 'Jumlah belum masuk rentang tier harga yang tersedia.'
      let compareSummary = `Tidak ada harga yang berlaku untuk ${totalQuantity} ${product.unit}.`
      if (!productPrices.length) {
        hint = 'Data harga supplier untuk produk ini belum tersedia.'
      } else {
        const minAvailable = Math.min(
          ...productPrices.map((price) => price.minQuantity),
        )
        const maxAvailable = Math.max(
          ...productPrices.map((price) => price.maxQuantity),
        )
        if (totalQuantity < minAvailable) {
          hint = `Minimum pembelian saat ini ${minAvailable} ${product.unit}; tambah ${minAvailable - totalQuantity} ${product.unit} lagi atau ubah jumlah kebutuhan.`
        } else if (totalQuantity > maxAvailable) {
          hint = `Jumlah di atas tier harga yang tersedia (maksimal ${maxAvailable} ${product.unit}). Hubungi supplier untuk negosiasi harga langsung.`
          compareSummary = `Tidak ada tier untuk ${totalQuantity} ${product.unit}; hubungi supplier untuk negosiasi langsung.`
        }
      }

      return {
        kind: 'warning',
        message: `Belum ada tier harga yang berlaku untuk ${totalQuantity} ${product.unit}, jadi draft tidak dibuat. ${hint}`,
        steps: [
          stepGetNeeds,
          stepMatch,
          stepCalculate,
          {
            tool: 'compare_supplier_prices',
            label: 'Membandingkan harga supplier',
            summary: compareSummary,
            status: 'failed',
          },
        ],
        productId: product.id,
        totalQuantity,
        quotes,
      }
    }

    const unitPrice = best.unitPrice
    const totalAmount = totalQuantity * unitPrice
    const tierRange = `${best.minQuantity}–${best.maxQuantity}`
    const stepCompare: AgentStep = {
      tool: 'compare_supplier_prices',
      label: 'Membandingkan harga supplier',
      summary: `${best.supplierName} terendah: ${formatRupiah(unitPrice)}/${product.unit} untuk tier ${tierRange} unit.`,
      status: 'done',
    }

    const now = new Date().toISOString()
    const prefix = `GO-${new Date().getFullYear()}-`
    const maxSequence = data.groupOrders.reduce((max, order) => {
      if (!order.orderNumber.startsWith(prefix)) return max
      const sequence = Number.parseInt(
        order.orderNumber.slice(prefix.length),
        10,
      )
      return Number.isFinite(sequence) ? Math.max(max, sequence) : max
    }, 0)
    const orderNumber = `${prefix}${String(maxSequence + 1).padStart(3, '0')}`
    const orderId = `order-${crypto.randomUUID()}`
    const items = buildOrderItems(participants, product.id, unitPrice)
    const approvals: Approval[] = participants.map((participant) => ({
      id: `approval-${crypto.randomUUID()}`,
      groupOrderId: orderId,
      businessId: participant.businessId,
      status: 'pending',
      createdAt: now,
    }))
    const recommendation = `${best.supplierName} dipilih karena menawarkan harga terendah ${formatRupiah(unitPrice)} per ${product.unit} untuk tier ${tierRange} ${product.unit}. Total ${totalQuantity} ${product.unit} menjadi ${formatRupiah(totalAmount)}.`

    const draftOrder: GroupOrder = {
      id: orderId,
      orderNumber,
      productId: product.id,
      supplierId: best.supplierId,
      status: 'pending_approval',
      totalQuantity,
      totalAmount,
      items,
      approvals,
      recommendation,
      createdAt: now,
      updatedAt: now,
    }

    const stepCreateDraft: AgentStep = {
      tool: 'create_order_draft',
      label: 'Membuat draft group order',
      summary: `Draft ${orderNumber} dibuat: ${totalQuantity} ${product.unit} × ${formatRupiah(unitPrice)} = ${formatRupiah(totalAmount)}. Menunggu persetujuan ${participants.length} UMKM.`,
      status: 'done',
    }

    const matchedIds = new Set(matchedNeeds.map((need) => need.id))
    setData((prev) => ({
      ...prev,
      needs: prev.needs.map((need): PurchaseNeed =>
        matchedIds.has(need.id)
          ? { ...need, status: 'drafted', groupOrderId: orderId }
          : need,
      ),
      groupOrders: [...prev.groupOrders, draftOrder],
    }))

    const ownApproval = approvals.find(
      (approval) => approval.businessId === currentBusiness.id,
    )

    return {
      kind: 'success',
      message: `Draft ${orderNumber} siap ditinjau. ${participants.length} UMKM perlu menyetujui sebelum pesanan dapat difinalisasi.`,
      steps: [
        stepGetNeeds,
        stepMatch,
        stepCalculate,
        stepCompare,
        stepCreateDraft,
      ],
      productId: product.id,
      draftOrderId: orderId,
      approvalId: ownApproval?.id,
      supplierId: best.supplierId,
      totalQuantity,
      unitPrice,
      totalAmount,
      quotes,
      items,
    }
  }

  function respondApproval(
    approvalId: string,
    decision: 'approved' | 'rejected',
    reason?: string,
  ): ActionResult {
    if (!currentBusiness) {
      return { ok: false, error: 'Sesi UMKM tidak ditemukan. Silakan masuk kembali.' }
    }
    const order = data.groupOrders.find((item) =>
      item.approvals.some((approval) => approval.id === approvalId),
    )
    if (!order) {
      return { ok: false, error: 'Persetujuan tidak ditemukan.' }
    }
    const approval = order.approvals.find((item) => item.id === approvalId)
    if (!approval) {
      return { ok: false, error: 'Persetujuan tidak ditemukan.' }
    }
    if (approval.businessId !== currentBusiness.id) {
      return {
        ok: false,
        error: 'Anda hanya dapat merespons persetujuan untuk UMKM Anda sendiri.',
      }
    }
    if (order.status !== 'pending_approval') {
      return {
        ok: false,
        error: 'Group order ini sudah tidak menunggu persetujuan.',
      }
    }
    if (approval.status !== 'pending') {
      return {
        ok: false,
        error: 'Persetujuan ini sudah diproses sebelumnya.',
      }
    }

    let rejectionReason: string | undefined
    if (decision === 'rejected') {
      rejectionReason = (reason ?? '').trim()
      if (!rejectionReason) {
        return { ok: false, error: 'Alasan penolakan wajib diisi.' }
      }
      if (rejectionReason.length > 500) {
        return {
          ok: false,
          error: 'Alasan penolakan maksimal 500 karakter.',
        }
      }
    }

    const now = new Date().toISOString()
    const nextApprovals: Approval[] = order.approvals.map((item) =>
      item.id === approvalId
        ? {
            ...item,
            status: decision,
            respondedAt: now,
            ...(decision === 'rejected' ? { rejectionReason } : {}),
          }
        : item,
    )
    const nextStatus: GroupOrderStatus = nextApprovals.some(
      (item) => item.status === 'rejected',
    )
      ? 'needs_revision'
      : nextApprovals.every((item) => item.status === 'approved')
        ? 'approved'
        : 'pending_approval'

    setData((prev) => ({
      ...prev,
      groupOrders: prev.groupOrders.map((item): GroupOrder =>
        item.id === order.id
          ? {
              ...item,
              approvals: nextApprovals,
              status: nextStatus,
              updatedAt: now,
            }
          : item,
      ),
    }))
    return { ok: true }
  }

  function finalizeOrder(orderId: string): ActionResult {
    if (!currentBusiness) {
      return { ok: false, error: 'Sesi UMKM tidak ditemukan. Silakan masuk kembali.' }
    }
    const order = data.groupOrders.find((item) => item.id === orderId)
    if (!order) {
      return { ok: false, error: 'Group order tidak ditemukan.' }
    }
    const isParticipant = order.items.some(
      (item) => item.businessId === currentBusiness.id,
    )
    if (!isParticipant) {
      return {
        ok: false,
        error: 'Hanya peserta group order yang dapat memfinalisasi pesanan ini.',
      }
    }
    if (order.status === 'finalized') {
      return { ok: false, error: 'Group order ini sudah difinalisasi.' }
    }
    if (
      order.status !== 'approved' ||
      order.approvals.some((approval) => approval.status !== 'approved')
    ) {
      return {
        ok: false,
        error:
          'Semua peserta harus menyetujui draft sebelum pesanan dapat difinalisasi.',
      }
    }

    const now = new Date().toISOString()
    setData((prev) => ({
      ...prev,
      groupOrders: prev.groupOrders.map((item): GroupOrder =>
        item.id === orderId
          ? { ...item, status: 'finalized', updatedAt: now }
          : item,
      ),
    }))
    return { ok: true }
  }

  return (
    <AppContext.Provider
      value={{
        businesses: data.businesses,
        products: data.products,
        suppliers: data.suppliers,
        supplierPrices: data.supplierPrices,
        needs: data.needs,
        groupOrders: data.groupOrders,
        currentAccount,
        currentBusiness,
        pendingApprovals,
        demoAccounts,
        login,
        logout,
        register,
        addNeed,
        runAgent,
        respondApproval,
        finalizeOrder,
      }}
    >
      {children}
    </AppContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components -- hook co-located with its provider
export function useApp(): AppContextValue {
  const context = useContext(AppContext)
  if (!context) {
    throw new Error('useApp harus dipakai di dalam AppProvider')
  }
  return context
}
