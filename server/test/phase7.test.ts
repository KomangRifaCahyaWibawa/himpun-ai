import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import test, { after, before } from 'node:test'
import type { SupabaseClient } from '@supabase/supabase-js'
import { PGlite } from '@electric-sql/pglite'
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto'
import { mapGroupOrder, type ProfileDto } from '../src/utils/mappers.js'
import type { ApprovalRow, GroupOrderRow } from '../src/types/index.js'

const B1 = '11111111-0000-4000-8000-000000000001'
const B2 = '11111111-0000-4000-8000-000000000002'
const B3 = '11111111-0000-4000-8000-000000000003'
const B4 = '11111111-0000-4000-8000-000000000004'
const U1 = 'aaaaaaaa-0000-4000-8000-000000000001'
const U2 = 'aaaaaaaa-0000-4000-8000-000000000002'
const U3 = 'aaaaaaaa-0000-4000-8000-000000000003'
const U4 = 'aaaaaaaa-0000-4000-8000-000000000004'
const UADMIN = 'aaaaaaaa-0000-4000-8000-000000000005'
const PRODUCT_ID = 'cccccccc-0000-4000-8000-000000000001'
const SUPPLIER_1 = 'dddddddd-0000-4000-8000-000000000001'
const SUPPLIER_2 = 'dddddddd-0000-4000-8000-000000000002'

const USER_BY_BUSINESS: Record<string, string> = {
  [B1]: U1,
  [B2]: U2,
  [B3]: U3,
  [B4]: U4,
}

interface ApprovalFixtureRow {
  id: string
  group_order_id: string
  business_id: string
  draft_version: number
  approver_user_id: string | null
  status: string
  rejection_reason: string | null
  responded_at: string | null
}

interface OrderFixtureRow {
  id: string
  status: string
  draft_version: number
  total_quantity: number
  total_amount: number
  supplier_id: string
  updated_at: string
}

interface ReviseItem {
  businessId: string
  productId: string
  quantity: number
  unitPrice: number
  subtotal: number
}

let pg: PGlite

function parseJson<T>(value: unknown): T {
  return (typeof value === 'string' ? JSON.parse(value) : value) as T
}

async function expectDbError(
  action: () => Promise<unknown>,
  pattern: RegExp,
): Promise<void> {
  await assert.rejects(action, (error: unknown) => {
    const message = error instanceof Error ? error.message : String(error)
    assert.match(message, pattern)
    return true
  })
}

async function createPendingOrder(
  participants: Array<{ businessId: string; quantity: number }>,
  unitPrice: number,
): Promise<string> {
  const orderId = randomUUID()
  const totalQuantity = participants.reduce((sum, item) => sum + item.quantity, 0)
  const totalAmount = totalQuantity * unitPrice

  await pg.query(
    `insert into public.group_orders (
       id, order_number, status, draft_version, total_quantity, total_amount,
       supplier_id, recommendation
     ) values ($1, $2, 'pending_approval', 1, $3, $4, $5, $6)`,
    [
      orderId,
      `TEST-${orderId.slice(0, 8)}`,
      totalQuantity,
      totalAmount,
      SUPPLIER_1,
      'Rekomendasi uji Phase 7.',
    ],
  )

  for (const participant of participants) {
    await pg.query(
      `insert into public.group_order_items (
         group_order_id, business_id, product_id, quantity, unit_price, subtotal
       ) values ($1, $2, $3, $4, $5, $6)`,
      [
        orderId,
        participant.businessId,
        PRODUCT_ID,
        participant.quantity,
        unitPrice,
        participant.quantity * unitPrice,
      ],
    )
    await pg.query(
      `insert into public.approvals (
         group_order_id, business_id, draft_version, status
       ) values ($1, $2, 1, 'pending')`,
      [orderId, participant.businessId],
    )
  }

  return orderId
}

async function approvalsFor(
  orderId: string,
  draftVersion = 1,
): Promise<ApprovalFixtureRow[]> {
  const { rows } = await pg.query<ApprovalFixtureRow>(
    `select id, group_order_id, business_id, draft_version, approver_user_id,
            status, rejection_reason, responded_at
     from public.approvals
     where group_order_id = $1 and draft_version = $2
     order by business_id`,
    [orderId, draftVersion],
  )
  return rows
}

function approvalFor(
  rows: ApprovalFixtureRow[],
  businessId: string,
): ApprovalFixtureRow {
  const row = rows.find((item) => item.business_id === businessId)
  assert.ok(row, `approval for ${businessId} should exist`)
  return row
}

async function getOrder(orderId: string): Promise<OrderFixtureRow> {
  const { rows } = await pg.query<OrderFixtureRow>(
    `select id, status, draft_version, total_quantity, total_amount,
            supplier_id, updated_at::text as updated_at
     from public.group_orders
     where id = $1`,
    [orderId],
  )
  assert.equal(rows.length, 1)
  return rows[0]
}

async function respondToApproval(
  approvalId: string,
  approverUserId: string,
  decision: 'approved' | 'rejected',
  rejectionReason: string | null = null,
): Promise<{
  approval: ApprovalRow
  groupOrderStatus: string
  draftVersion: number
}> {
  const { rows } = await pg.query<{ result: unknown }>(
    `select public.respond_to_approval(
       $1::uuid, $2::uuid, $3::text, $4::text
     ) as result`,
    [approvalId, approverUserId, decision, rejectionReason],
  )
  return parseJson(rows[0].result)
}

async function finalizeOrder(orderId: string): Promise<GroupOrderRow> {
  const { rows } = await pg.query<{ result: unknown }>(
    'select public.finalize_group_order($1::uuid) as result',
    [orderId],
  )
  return parseJson(rows[0].result)
}

async function reviseOrder(
  orderId: string,
  actorUserId: string,
  supplierId: string,
  totalQuantity: number,
  totalAmount: number,
  items: ReviseItem[],
): Promise<OrderFixtureRow> {
  const { rows } = await pg.query<{ result: unknown }>(
    `select public.revise_group_order(
       $1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::integer, $6::integer,
       $7::text, $8::jsonb
     ) as result`,
    [
      orderId,
      actorUserId,
      supplierId,
      PRODUCT_ID,
      totalQuantity,
      totalAmount,
      'Revisi uji Phase 7.',
      JSON.stringify(items),
    ],
  )
  return parseJson(rows[0].result)
}

before(async () => {
  pg = await PGlite.create({ extensions: { pgcrypto } })

  await pg.exec(`
    create schema auth;
    create table auth.users (
      id uuid primary key,
      email text
    );
    create or replace function auth.uid()
    returns uuid
    language sql
    stable
    as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
    $$;
    create role anon;
    create role authenticated;
    create role service_role;
    create extension if not exists pgcrypto;
  `)

  const baseMigration = await readFile(
    new URL(
      '../../supabase/migrations/20261221000001_himpun_schema.sql',
      import.meta.url,
    ),
    'utf8',
  )
  const phase7Migration = await readFile(
    new URL(
      '../../supabase/migrations/20261223000001_phase7_approval_loop.sql',
      import.meta.url,
    ),
    'utf8',
  )
  await pg.exec(baseMigration)
  await pg.exec(phase7Migration)

  await pg.exec(`
    insert into public.businesses (id, name, owner_name, business_type, address)
    values
      ('${B1}', 'UMKM Satu', 'Pemilik Satu', 'Kuliner', 'Alamat 1'),
      ('${B2}', 'UMKM Dua', 'Pemilik Dua', 'Kuliner', 'Alamat 2'),
      ('${B3}', 'UMKM Tiga', 'Pemilik Tiga', 'Kuliner', 'Alamat 3'),
      ('${B4}', 'UMKM Empat', 'Pemilik Empat', 'Kuliner', 'Alamat 4');

    insert into auth.users (id, email)
    values
      ('${U1}', 'satu@test.local'),
      ('${U2}', 'dua@test.local'),
      ('${U3}', 'tiga@test.local'),
      ('${U4}', 'empat@test.local'),
      ('${UADMIN}', 'admin@test.local');

    insert into public.users (id, business_id, full_name, email, role)
    values
      ('${U1}', '${B1}', 'Pemilik Satu', 'satu@test.local', 'owner'),
      ('${U2}', '${B2}', 'Pemilik Dua', 'dua@test.local', 'owner'),
      ('${U3}', '${B3}', 'Pemilik Tiga', 'tiga@test.local', 'owner'),
      ('${U4}', '${B4}', 'Pemilik Empat', 'empat@test.local', 'owner'),
      ('${UADMIN}', '${B4}', 'Admin Uji', 'admin@test.local', 'admin');

    insert into public.products (
      id, name, category, description, size, material, unit
    ) values (
      '${PRODUCT_ID}', 'Gelas Plastik 16 oz', 'Gelas Plastik',
      'Produk uji Phase 7', '16 oz', 'PET', 'pcs'
    );

    insert into public.suppliers (id, name, description)
    values
      ('${SUPPLIER_1}', 'Supplier Satu', 'Supplier uji pertama'),
      ('${SUPPLIER_2}', 'Supplier Dua', 'Supplier uji kedua');

    insert into public.supplier_prices (
      supplier_id, product_id, min_quantity, max_quantity, unit_price
    ) values
      ('${SUPPLIER_1}', '${PRODUCT_ID}', 100, 199, 1000),
      ('${SUPPLIER_1}', '${PRODUCT_ID}', 200, 399, 900),
      ('${SUPPLIER_1}', '${PRODUCT_ID}', 400, 599, 800),
      ('${SUPPLIER_2}', '${PRODUCT_ID}', 100, 999, 820);
  `)
})

after(async () => {
  await pg?.close()
})

test('A. semua peserta setuju -> approved dan dapat difinalisasi', async () => {
  const orderId = await createPendingOrder(
    [
      { businessId: B1, quantity: 200 },
      { businessId: B2, quantity: 150 },
      { businessId: B3, quantity: 150 },
    ],
    800,
  )
  const approvals = await approvalsFor(orderId)

  const first = await respondToApproval(
    approvalFor(approvals, B1).id,
    U1,
    'approved',
  )
  assert.equal(first.groupOrderStatus, 'pending_approval')

  const second = await respondToApproval(
    approvalFor(approvals, B2).id,
    U2,
    'approved',
  )
  assert.equal(second.groupOrderStatus, 'pending_approval')

  const third = await respondToApproval(
    approvalFor(approvals, B3).id,
    U3,
    'approved',
  )
  assert.equal(third.groupOrderStatus, 'approved')
  assert.equal(third.draftVersion, 1)
  assert.equal((await getOrder(orderId)).status, 'approved')

  const finalized = await finalizeOrder(orderId)
  assert.equal(finalized.status, 'finalized')
  assert.equal((await getOrder(orderId)).status, 'finalized')

  const stored = await approvalsFor(orderId)
  for (const row of stored) {
    assert.equal(row.status, 'approved')
    assert.equal(row.approver_user_id, USER_BY_BUSINESS[row.business_id])
    assert.ok(row.responded_at)
  }
})

test('B. 2/3 peserta setuju -> tetap pending_approval dan finalisasi ditolak', async () => {
  const orderId = await createPendingOrder(
    [
      { businessId: B1, quantity: 200 },
      { businessId: B2, quantity: 150 },
      { businessId: B3, quantity: 150 },
    ],
    800,
  )
  const approvals = await approvalsFor(orderId)

  await respondToApproval(approvalFor(approvals, B1).id, U1, 'approved')
  const result = await respondToApproval(
    approvalFor(approvals, B2).id,
    U2,
    'approved',
  )
  assert.equal(result.groupOrderStatus, 'pending_approval')
  assert.equal((await getOrder(orderId)).status, 'pending_approval')

  await expectDbError(() => finalizeOrder(orderId), /GROUP_ORDER_NOT_APPROVED/)
  assert.equal((await getOrder(orderId)).status, 'pending_approval')

  const stored = await approvalsFor(orderId)
  assert.equal(
    stored.filter((row) => row.status === 'approved').length,
    2,
  )
  assert.equal(stored.filter((row) => row.status === 'pending').length, 1)
})

test('C. penolakan -> rejected, alasan tersimpan, finalisasi diblokir', async () => {
  const orderId = await createPendingOrder(
    [
      { businessId: B1, quantity: 200 },
      { businessId: B2, quantity: 150 },
      { businessId: B3, quantity: 150 },
    ],
    800,
  )
  const approvals = await approvalsFor(orderId)
  await respondToApproval(approvalFor(approvals, B1).id, U1, 'approved')

  const reason = 'Jumlah kebutuhan saya berubah, mohon revisi draft.'
  const rejected = await respondToApproval(
    approvalFor(approvals, B2).id,
    U2,
    'rejected',
    reason,
  )
  assert.equal(rejected.groupOrderStatus, 'rejected')
  assert.equal((await getOrder(orderId)).status, 'rejected')

  const stored = await approvalsFor(orderId)
  const rejectedRow = approvalFor(stored, B2)
  assert.equal(rejectedRow.status, 'rejected')
  assert.equal(rejectedRow.rejection_reason, reason)
  assert.equal(rejectedRow.approver_user_id, U2)
  assert.ok(rejectedRow.responded_at)

  await expectDbError(() => finalizeOrder(orderId), /GROUP_ORDER_NOT_APPROVED/)
  assert.equal((await getOrder(orderId)).status, 'rejected')

  await expectDbError(
    () => respondToApproval(approvalFor(stored, B3).id, U3, 'approved'),
    /ORDER_NOT_PENDING/,
  )
  assert.equal(approvalFor(await approvalsFor(orderId), B3).status, 'pending')
})

test('D. UMKM lain tidak dapat merespons, duplikat ditolak, dan RLS membatasi baca', async () => {
  const orderId = await createPendingOrder(
    [
      { businessId: B1, quantity: 200 },
      { businessId: B2, quantity: 150 },
      { businessId: B3, quantity: 150 },
    ],
    800,
  )
  const approvals = await approvalsFor(orderId)
  const approvalB1 = approvalFor(approvals, B1)

  await expectDbError(
    () => respondToApproval(approvalB1.id, U2, 'approved'),
    /APPROVAL_FORBIDDEN/,
  )
  await expectDbError(
    () => respondToApproval(approvalB1.id, U4, 'approved'),
    /APPROVAL_FORBIDDEN/,
  )
  await expectDbError(
    () => respondToApproval(approvalB1.id, UADMIN, 'approved'),
    /APPROVAL_FORBIDDEN/,
  )
  const untouched = approvalFor(await approvalsFor(orderId), B1)
  assert.equal(untouched.status, 'pending')
  assert.equal(untouched.approver_user_id, null)

  const accepted = await respondToApproval(approvalB1.id, U1, 'approved')
  assert.equal(accepted.approval.status, 'approved')
  await expectDbError(
    () => respondToApproval(approvalB1.id, U1, 'approved'),
    /APPROVAL_ALREADY_RESPONDED/,
  )

  // Outsider sees neither approvals nor the order through RLS.
  try {
    await pg.query("select set_config('request.jwt.claim.sub', $1, false)", [
      U4,
    ])
    await pg.exec('set role authenticated')
    const approvalCount = await pg.query<{ count: number }>(
      'select count(*)::int as count from public.approvals where group_order_id = $1',
      [orderId],
    )
    assert.equal(approvalCount.rows[0].count, 0)
    const orderCount = await pg.query<{ count: number }>(
      'select count(*)::int as count from public.group_orders where id = $1',
      [orderId],
    )
    assert.equal(orderCount.rows[0].count, 0)
  } finally {
    await pg.exec('reset role')
    await pg.query("select set_config('request.jwt.claim.sub', '', false)")
  }
})

test('E. revisi draft menginvalidasi persetujuan lama dan semua harus menyetujui versi baru', async () => {
  const orderId = await createPendingOrder(
    [
      { businessId: B1, quantity: 200 },
      { businessId: B2, quantity: 150 },
      { businessId: B3, quantity: 150 },
    ],
    800,
  )
  const v1 = await approvalsFor(orderId, 1)
  await respondToApproval(approvalFor(v1, B1).id, U1, 'approved')
  await respondToApproval(approvalFor(v1, B2).id, U2, 'approved')
  assert.equal((await getOrder(orderId)).status, 'pending_approval')

  const revisionItems: ReviseItem[] = [B1, B2, B3].map((businessId) => ({
    businessId,
    productId: PRODUCT_ID,
    quantity: 100,
    unitPrice: 820,
    subtotal: 82000,
  }))

  await expectDbError(
    () =>
      reviseOrder(orderId, U4, SUPPLIER_2, 300, 246000, revisionItems),
    /FORBIDDEN/,
  )
  assert.equal((await getOrder(orderId)).draft_version, 1)

  const revised = await reviseOrder(
    orderId,
    U1,
    SUPPLIER_2,
    300,
    246000,
    revisionItems,
  )
  assert.equal(revised.draft_version, 2)
  assert.equal(revised.status, 'pending_approval')
  assert.equal(revised.total_quantity, 300)
  assert.equal(revised.total_amount, 246000)
  assert.equal(revised.supplier_id, SUPPLIER_2)

  const v1After = await approvalsFor(orderId, 1)
  assert.equal(v1After.length, 3)
  assert.equal(approvalFor(v1After, B1).status, 'approved')
  assert.equal(approvalFor(v1After, B2).status, 'approved')
  assert.equal(approvalFor(v1After, B3).status, 'pending')

  const v2 = await approvalsFor(orderId, 2)
  assert.equal(v2.length, 3)
  for (const row of v2) {
    assert.equal(row.status, 'pending')
    assert.equal(row.approver_user_id, null)
  }

  const { rows: items } = await pg.query<{
    business_id: string
    quantity: number
    unit_price: number
  }>(
    `select business_id, quantity, unit_price
     from public.group_order_items
     where group_order_id = $1
     order by business_id`,
    [orderId],
  )
  assert.equal(items.length, 3)
  assert.ok(items.every((item) => item.quantity === 100 && item.unit_price === 820))

  // Approvals from the previous draft version cannot be used anymore.
  await expectDbError(
    () => respondToApproval(approvalFor(v1, B3).id, U3, 'approved'),
    /APPROVAL_STALE_VERSION/,
  )
  await expectDbError(
    () => respondToApproval(approvalFor(v1, B1).id, U1, 'approved'),
    /APPROVAL_STALE_VERSION/,
  )

  let next = await respondToApproval(
    approvalFor(v2, B1).id,
    U1,
    'approved',
  )
  assert.equal(next.groupOrderStatus, 'pending_approval')
  assert.equal(next.draftVersion, 2)

  next = await respondToApproval(approvalFor(v2, B2).id, U2, 'approved')
  assert.equal(next.groupOrderStatus, 'pending_approval')
  await expectDbError(() => finalizeOrder(orderId), /GROUP_ORDER_NOT_APPROVED/)

  next = await respondToApproval(approvalFor(v2, B3).id, U3, 'approved')
  assert.equal(next.groupOrderStatus, 'approved')

  const finalized = await finalizeOrder(orderId)
  assert.equal(finalized.status, 'finalized')
  assert.equal(finalized.draft_version, 2)

  await expectDbError(
    () =>
      reviseOrder(orderId, U1, SUPPLIER_2, 300, 246000, revisionItems),
    /ORDER_ALREADY_FINALIZED/,
  )
})

test('F. finalisasi berulang tidak membuat finalisasi atau data ganda', async () => {
  const orderId = await createPendingOrder(
    [
      { businessId: B1, quantity: 200 },
      { businessId: B2, quantity: 150 },
      { businessId: B3, quantity: 150 },
    ],
    800,
  )
  const approvals = await approvalsFor(orderId)
  for (const businessId of [B1, B2, B3]) {
    await respondToApproval(
      approvalFor(approvals, businessId).id,
      USER_BY_BUSINESS[businessId],
      'approved',
    )
  }

  const first = await finalizeOrder(orderId)
  assert.equal(first.status, 'finalized')
  const afterFirst = await getOrder(orderId)

  await expectDbError(
    () => finalizeOrder(orderId),
    /GROUP_ORDER_ALREADY_FINALIZED/,
  )
  const afterSecond = await getOrder(orderId)
  assert.equal(afterSecond.status, 'finalized')
  assert.equal(afterSecond.updated_at, afterFirst.updated_at)

  const { rows } = await pg.query<{ count: number }>(
    'select count(*)::int as count from public.group_orders where id = $1',
    [orderId],
  )
  assert.equal(rows[0].count, 1)
})

test('G. Agent ditolak saat mencoba bypass persetujuan/finalisasi', async () => {
  process.env.SUPABASE_URL ??= 'http://localhost:54321'
  process.env.SUPABASE_ANON_KEY ??= 'test-anon-key'
  process.env.SUPABASE_SERVICE_ROLE_KEY ??= 'test-service-role-key'
  process.env.GEMINI_API_KEY ??= 'test-gemini-key'
  process.env.GEMINI_MODEL ??= 'test-gemini-model'
  const { executeTools, toolDeclarations } = await import(
    '../src/tools/procurementTools.js'
  )

  assert.deepEqual(
    toolDeclarations.map((tool) => tool.name),
    [
      'get_business_needs',
      'find_matching_products',
      'compare_supplier_prices',
      'calculate_group_order',
      'create_order_draft',
    ],
  )

  const dummyClient = {} as SupabaseClient
  const profile: ProfileDto = {
    id: U1,
    email: 'satu@test.local',
    fullName: 'Pemilik Satu',
    role: 'owner',
    businessId: B1,
    business: null,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  }

  const forbiddenNames = [
    'finalize_group_order',
    'approve_approval',
    'reject_approval',
    'respond_to_approval',
    'revise_group_order',
    'update_status',
    'set_status',
  ]

  for (const name of forbiddenNames) {
    const [result] = await executeTools(
      [{ name, args: {} }],
      dummyClient,
      profile,
    )
    assert.equal(result.success, false)
    assert.equal(result.errorCode, 'APPROVAL_BYPASS_ATTEMPT')
    assert.equal(result.errorStatus, 403)
    assert.equal(result.stepSummary.status, 'failed')
  }
})

test('mapper hanya menampilkan approval versi draft saat ini', () => {
  const orderRow: GroupOrderRow = {
    id: randomUUID(),
    order_number: 'GO-TEST-001',
    status: 'rejected',
    draft_version: 1,
    total_quantity: 300,
    total_amount: 246000,
    supplier_id: SUPPLIER_2,
    recommendation: null,
    created_at: '2026-12-20T00:00:00.000Z',
    updated_at: '2026-12-20T00:00:00.000Z',
  }
  const approvalV1 = {
    id: randomUUID(),
    group_order_id: orderRow.id,
    business_id: B1,
    draft_version: 1,
    approver_user_id: U1,
    status: 'rejected',
    rejection_reason: 'Harga perlu dicek ulang.',
    responded_at: '2026-12-20T01:00:00.000Z',
    created_at: '2026-12-20T00:00:00.000Z',
    updated_at: '2026-12-20T01:00:00.000Z',
  } satisfies ApprovalRow
  const approvalV2 = {
    id: randomUUID(),
    group_order_id: orderRow.id,
    business_id: B1,
    draft_version: 2,
    approver_user_id: U2,
    status: 'pending',
    rejection_reason: null,
    responded_at: null,
    created_at: '2026-12-20T02:00:00.000Z',
    updated_at: '2026-12-20T02:00:00.000Z',
  } satisfies ApprovalRow
  const order = mapGroupOrder({
    ...orderRow,
    draft_version: 2,
    approvals: [
      { ...approvalV1, business: { name: 'UMKM Satu' } },
      { ...approvalV2, business: { name: 'UMKM Satu' } },
    ],
    items: [],
    supplier: null,
  })

  assert.equal(order.draftVersion, 2)
  assert.deepEqual(order.approvals.map((item) => item.id), [approvalV2.id])
  assert.equal(order.approvals[0].draftVersion, 2)
  assert.equal(order.approvals[0].approverUserId, U2)
})
