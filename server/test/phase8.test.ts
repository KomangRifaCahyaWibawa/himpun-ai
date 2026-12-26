import assert from 'node:assert/strict'
import { createHash, randomUUID } from 'node:crypto'
import { readFile, readdir } from 'node:fs/promises'
import test, { after, before } from 'node:test'
import { PGlite } from '@electric-sql/pglite'
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto'
import { AppError } from '../src/utils/errors.js'
import type { ProfileDto } from '../src/utils/mappers.js'
import { createPgSupabaseClient } from './pgSupabaseClient.js'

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

interface ApprovalFixtureRow {
  id: string
  group_order_id: string
  business_id: string
  draft_version: number
  approver_user_id: string | null
  status: string
  rejection_reason: string | null
  responded_at: string | Date | null
}

interface OrderFixtureRow {
  id: string
  status: string
  draft_version: number
  total_quantity: number
  total_amount: number
  supplier_id: string
  recommendation: string | null
  updated_at: string | Date
}

interface InvitationRow {
  id: string
  group_order_id: string
  inviter_business_id: string
  inviter_user_id: string
  invitee_business_id: string | null
  mode: string
  invitee_email: string | null
  token_hash: string | null
  status: string
  message: string | null
  accepted_quantity: number | null
  decline_reason: string | null
  responded_by_user_id: string | null
  responded_at: string | Date | null
  expires_at: string | Date
  created_at: string | Date
  updated_at: string | Date
}

let pg: PGlite

function parseJson<T>(value: unknown): T {
  return (typeof value === 'string' ? JSON.parse(value) : value) as T
}

function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex')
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

async function expectAppError(
  action: () => Promise<unknown>,
  status: number,
  code: string,
  messagePattern?: RegExp,
): Promise<void> {
  await assert.rejects(action, (error: unknown) => {
    assert.ok(error instanceof AppError, `expected AppError, got ${String(error)}`)
    assert.equal(error.status, status)
    assert.equal(error.code, code)
    if (messagePattern) assert.match(error.message, messagePattern)
    return true
  })
}

async function createPendingOrder(
  participants: Array<{ businessId: string; quantity: number }>,
  unitPrice: number,
  supplierId = SUPPLIER_2,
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
      `TEST8-${orderId.slice(0, 8)}`,
      totalQuantity,
      totalAmount,
      supplierId,
      'Rekomendasi uji Phase 8.',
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
  draftVersion: number,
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

async function approvalIdFor(
  orderId: string,
  businessId: string,
  draftVersion = 1,
): Promise<string> {
  const rows = await approvalsFor(orderId, draftVersion)
  const row = rows.find((item) => item.business_id === businessId)
  assert.ok(row, `approval for ${businessId} v${draftVersion} should exist`)
  return row.id
}

async function getOrder(orderId: string): Promise<OrderFixtureRow> {
  const { rows } = await pg.query<OrderFixtureRow>(
    `select id, status, draft_version, total_quantity, total_amount,
            supplier_id, recommendation, updated_at
     from public.group_orders
     where id = $1`,
    [orderId],
  )
  assert.equal(rows.length, 1)
  return rows[0]
}

async function orderCoreSnapshot(orderId: string) {
  const order = await getOrder(orderId)
  return {
    status: order.status,
    draft_version: order.draft_version,
    total_quantity: order.total_quantity,
    total_amount: order.total_amount,
    supplier_id: order.supplier_id,
    recommendation: order.recommendation,
    items: (
      await pg.query<{
        id: string
        business_id: string
        product_id: string
        quantity: number
        unit_price: number
        subtotal: number
      }>(
        `select id, business_id, product_id, quantity, unit_price, subtotal
         from public.group_order_items
         where group_order_id = $1
         order by id`,
        [orderId],
      )
    ).rows,
    approvals: (
      await pg.query<ApprovalFixtureRow>(
        `select id, group_order_id, business_id, draft_version, approver_user_id,
                status, rejection_reason, responded_at
         from public.approvals
         where group_order_id = $1
         order by id`,
        [orderId],
      )
    ).rows,
  }
}

async function getInvitation(invitationId: string): Promise<InvitationRow> {
  const { rows } = await pg.query<InvitationRow>(
    `select id, group_order_id, inviter_business_id, inviter_user_id,
            invitee_business_id, mode, invitee_email, token_hash, status,
            message, accepted_quantity, decline_reason, responded_by_user_id,
            responded_at, expires_at, created_at, updated_at
     from public.group_order_invitations
     where id = $1`,
    [invitationId],
  )
  assert.equal(rows.length, 1)
  return rows[0]
}

async function respondToApproval(
  approvalId: string,
  approverUserId: string,
  decision: 'approved' | 'rejected',
  rejectionReason: string | null = null,
) {
  const { rows } = await pg.query<{ result: unknown }>(
    `select public.respond_to_approval(
       $1::uuid, $2::uuid, $3::text, $4::text
     ) as result`,
    [approvalId, approverUserId, decision, rejectionReason],
  )
  return parseJson<{ groupOrderStatus: string; draftVersion: number }>(
    rows[0].result,
  )
}

async function finalizeOrder(orderId: string, actorUserId: string) {
  const { rows } = await pg.query<{ result: unknown }>(
    'select public.finalize_group_order($1::uuid, $2::uuid) as result',
    [orderId, actorUserId],
  )
  return parseJson<{ status: string }>(rows[0].result)
}

async function profileFor(userId: string): Promise<ProfileDto> {
  const { rows } = await pg.query<{
    id: string
    email: string
    full_name: string
    role: ProfileDto['role']
    business_id: string
    created_at: string | Date
    updated_at: string | Date
  }>(
    `select id, email, full_name, role, business_id, created_at, updated_at
     from public.users
     where id = $1`,
    [userId],
  )
  assert.equal(rows.length, 1)
  const row = rows[0]
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    role: row.role,
    businessId: row.business_id,
    business: null,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  }
}

async function asUser<T>(
  userId: string,
  action: () => Promise<T>,
): Promise<T> {
  await pg.query("select set_config('request.jwt.claim.sub', $1, false)", [
    userId,
  ])
  await pg.exec('set role authenticated')
  try {
    return await action()
  } finally {
    await pg.exec('reset role')
    await pg.query("select set_config('request.jwt.claim.sub', '', false)")
  }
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

  const migrationsUrl = new URL('../../supabase/migrations/', import.meta.url)
  const migrationFiles = (await readdir(migrationsUrl))
    .filter((name) => name.endsWith('.sql'))
    .sort()
  assert.ok(
    migrationFiles.includes('20261225000001_phase8_manual_invitations.sql'),
    'migrasi undangan manual Phase 8 harus dimuat',
  )
  for (const file of migrationFiles) {
    await pg.exec(await readFile(new URL(file, migrationsUrl), 'utf8'))
  }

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
      'Produk uji Phase 8', '16 oz', 'PET', 'pcs'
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
      ('${SUPPLIER_2}', '${PRODUCT_ID}', 100, 599, 820);
  `)

  process.env.SUPABASE_URL ??= 'http://localhost:54321'
  process.env.SUPABASE_ANON_KEY ??= 'test-anon-key'
  process.env.SUPABASE_SERVICE_ROLE_KEY ??= 'test-service-role-key'
  process.env.GEMINI_API_KEY ??= 'test-gemini-key'
  process.env.GEMINI_MODEL ??= 'test-gemini-model'
  process.env.CLIENT_ORIGIN ??= 'http://localhost:5173'
  const { getAdminClient } = await import('../src/config/supabase.js')
  Object.assign(getAdminClient(), createPgSupabaseClient(pg))
})

after(async () => {
  await pg?.close()
})

test('A. undangan email: validasi target, daftar masuk/keluar, RLS & hak akses, terima atomik dengan approval baru', async () => {
  const {
    acceptInvitation,
    createInvitation,
    listIncomingInvitations,
    listOutgoingInvitations,
  } = await import('../src/services/invitationService.js')

  const orderId = await createPendingOrder(
    [
      { businessId: B1, quantity: 100 },
      { businessId: B2, quantity: 150 },
    ],
    820,
  )
  const [u1, u2, u3, u4, admin] = await Promise.all([
    profileFor(U1),
    profileFor(U2),
    profileFor(U3),
    profileFor(U4),
    profileFor(UADMIN),
  ])

  const created = await createInvitation(u1, {
    mode: 'email',
    groupOrderId: orderId,
    email: 'TIGA@TEST.LOCAL',
    message: '  Mohon bergabung untuk harga lebih baik.  ',
  })
  assert.equal(created.inviteUrl, undefined)
  assert.equal(created.token, undefined)
  assert.equal('inviteUrl' in created, false)
  assert.equal('token' in created, false)

  const invitation = created.invitation
  assert.equal(invitation.mode, 'email')
  assert.equal(invitation.status, 'pending')
  assert.equal(invitation.groupOrderId, orderId)
  assert.equal(invitation.inviterBusinessId, B1)
  assert.equal(invitation.inviterBusinessName, 'UMKM Satu')
  assert.equal(invitation.inviterUserName, 'Pemilik Satu')
  assert.equal(invitation.inviteeBusinessId, B3)
  assert.equal(invitation.inviteeBusinessName, 'UMKM Tiga')
  assert.equal(invitation.inviteeEmail, 'tiga@test.local')
  assert.equal(invitation.productId, PRODUCT_ID)
  assert.equal(invitation.productName, 'Gelas Plastik 16 oz')
  assert.equal(invitation.productUnit, 'pcs')
  assert.equal(invitation.message, 'Mohon bergabung untuk harga lebih baik.')
  assert.equal(invitation.acceptedQuantity, null)
  assert.equal(invitation.declineReason, null)
  assert.equal(invitation.groupOrderStatus, 'pending_approval')
  assert.equal('tokenHash' in invitation, false)
  assert.equal('unitPrice' in invitation, false)
  assert.equal('totalAmount' in invitation, false)

  const stored = await getInvitation(invitation.id)
  assert.equal(stored.mode, 'email')
  assert.equal(stored.token_hash, null)
  assert.equal(stored.invitee_email, 'tiga@test.local')
  assert.equal(stored.invitee_business_id, B3)
  const { rows: ttlRows } = await pg.query<{ ttl: number }>(
    `select extract(epoch from (expires_at - created_at))::int as ttl
     from public.group_order_invitations where id = $1`,
    [invitation.id],
  )
  assert.ok(ttlRows[0].ttl >= 259_190 && ttlRows[0].ttl <= 259_210)

  await expectAppError(
    () =>
      createInvitation(u1, {
        mode: 'email',
        groupOrderId: orderId,
        email: 'tidak-ada@test.local',
      }),
    404,
    'EMAIL_NOT_REGISTERED',
  )
  await expectAppError(
    () =>
      createInvitation(u1, {
        mode: 'email',
        groupOrderId: orderId,
        email: 'satu@test.local',
      }),
    409,
    'SELF_INVITATION',
  )
  await expectAppError(
    () =>
      createInvitation(u1, {
        mode: 'email',
        groupOrderId: orderId,
        email: 'dua@test.local',
      }),
    409,
    'ALREADY_PARTICIPANT',
  )
  await expectAppError(
    () =>
      createInvitation(u1, {
        mode: 'email',
        groupOrderId: orderId,
        email: 'tiga@test.local',
      }),
    409,
    'INVITATION_ALREADY_PENDING',
  )
  await expectAppError(
    () =>
      createInvitation(u4, {
        mode: 'email',
        groupOrderId: orderId,
        email: 'tiga@test.local',
      }),
    403,
    'FORBIDDEN',
  )
  await expectAppError(
    () =>
      createInvitation(admin, {
        mode: 'email',
        groupOrderId: orderId,
        email: 'tiga@test.local',
      }),
    403,
    'FORBIDDEN',
  )
  await expectAppError(
    () =>
      createInvitation(u1, {
        mode: 'email',
        groupOrderId: randomUUID(),
        email: 'tiga@test.local',
      }),
    404,
    'GROUP_ORDER_NOT_FOUND',
  )
  await expectAppError(
    () =>
      createInvitation(u1, {
        mode: 'email',
        groupOrderId: orderId,
        email: 'bukan-email',
      }),
    400,
    'VALIDATION_ERROR',
  )
  await expectAppError(
    () =>
      createInvitation(u1, {
        mode: 'email',
        groupOrderId: orderId,
        email: 'empat@test.local',
        message: 'x'.repeat(501),
      }),
    400,
    'VALIDATION_ERROR',
  )

  const incomingU3 = await listIncomingInvitations(u3)
  assert.ok(incomingU3.some((item) => item.id === invitation.id))
  assert.equal((await listIncomingInvitations(u4)).length, 0)
  const outgoingU1 = await listOutgoingInvitations(u1)
  assert.equal(outgoingU1.length, 1)
  assert.equal(outgoingU1[0].id, invitation.id)
  assert.equal(outgoingU1[0].inviteeEmail, 'tiga@test.local')
  assert.equal((await listOutgoingInvitations(u2)).length, 0)
  assert.equal((await listOutgoingInvitations(admin)).length, 0)

  // RLS: target and inviter can read the allowed columns only.
  await asUser(U3, async () => {
    const visible = await pg.query<{ id: string }>(
      'select id, mode, status from public.group_order_invitations where id = $1',
      [invitation.id],
    )
    assert.equal(visible.rows.length, 1)
  })
  await asUser(U1, async () => {
    const visible = await pg.query<{ id: string }>(
      'select id, mode, status from public.group_order_invitations where id = $1',
      [invitation.id],
    )
    assert.equal(visible.rows.length, 1)
  })
  for (const outsider of [U4, UADMIN]) {
    await asUser(outsider, async () => {
      const visible = await pg.query<{ id: string }>(
        'select id, mode, status from public.group_order_invitations where id = $1',
        [invitation.id],
      )
      assert.equal(visible.rows.length, 0)
    })
  }
  await asUser(U3, async () => {
    await expectDbError(
      () =>
        pg.query(
          'select token_hash from public.group_order_invitations where id = $1',
          [invitation.id],
        ),
      /permission denied/i,
    )
    await expectDbError(
      () =>
        pg.query(
          `update public.group_order_invitations set status = 'cancelled' where id = $1`,
          [invitation.id],
        ),
      /permission denied/i,
    )
    await expectDbError(
      () =>
        pg.query(
          `insert into public.group_order_invitations (
             group_order_id, inviter_business_id, inviter_user_id,
             invitee_business_id, mode, invitee_email
           ) values ($1, $2, $3, $4, 'email', 'empat@test.local')`,
          [orderId, B1, U1, B4],
        ),
      /permission denied/i,
    )
    await expectDbError(
      () =>
        pg.query('delete from public.group_order_invitations where id = $1', [
          invitation.id,
        ]),
      /permission denied/i,
    )
    await expectDbError(
      () =>
        pg.query(
          `select public.accept_group_order_invitation($1::uuid, $2::uuid, 10)`,
          [invitation.id, U3],
        ),
      /permission denied/i,
    )
    await expectDbError(
      () =>
        pg.query(
          `select public.create_group_order_invitation(
             $1::uuid, $2::uuid, 'link', null, $3::text, null
           )`,
          [orderId, U1, sha256('x')],
        ),
      /permission denied/i,
    )
  })
  assert.equal((await getInvitation(invitation.id)).status, 'pending')

  await expectAppError(
    () => acceptInvitation(u4, invitation.id, { quantity: 100 }),
    403,
    'FORBIDDEN',
  )
  await expectAppError(
    () => acceptInvitation(u1, invitation.id, { quantity: 100 }),
    403,
    'FORBIDDEN',
  )
  await expectAppError(
    () => acceptInvitation(u3, randomUUID(), { quantity: 100 }),
    404,
    'INVITATION_NOT_FOUND',
  )
  assert.equal((await getInvitation(invitation.id)).status, 'pending')

  // Previous draft approvals are answered first; acceptance must reset them.
  await respondToApproval(await approvalIdFor(orderId, B1), U1, 'approved')
  const approved = await respondToApproval(
    await approvalIdFor(orderId, B2),
    U2,
    'approved',
  )
  assert.equal(approved.groupOrderStatus, 'approved')
  assert.equal((await getOrder(orderId)).status, 'approved')

  const accepted = await acceptInvitation(u3, invitation.id, { quantity: 150 })
  assert.equal(accepted.invitation.status, 'accepted')
  assert.equal(accepted.invitation.acceptedQuantity, 150)
  assert.ok(accepted.invitation.respondedAt)
  assert.equal(accepted.order.status, 'pending_approval')
  assert.equal(accepted.order.draftVersion, 2)
  assert.equal(accepted.order.totalQuantity, 400)
  assert.equal(accepted.order.totalAmount, 320_000)
  assert.equal(accepted.order.supplierId, SUPPLIER_1)

  const order = await getOrder(orderId)
  assert.equal(order.status, 'pending_approval')
  assert.equal(order.draft_version, 2)
  assert.equal(order.total_quantity, 400)
  assert.equal(order.total_amount, 320_000)
  assert.equal(order.supplier_id, SUPPLIER_1)
  assert.match(order.recommendation ?? '', /Supplier Satu/)
  assert.match(order.recommendation ?? '', /800/)
  assert.match(order.recommendation ?? '', /400 pcs/)

  const { rows: items } = await pg.query<{
    business_id: string
    quantity: number
    unit_price: number
    subtotal: number
  }>(
    `select business_id, quantity, unit_price, subtotal
     from public.group_order_items
     where group_order_id = $1
     order by business_id`,
    [orderId],
  )
  assert.deepEqual(
    items.map((item) => ({
      businessId: item.business_id,
      quantity: item.quantity,
      unitPrice: item.unit_price,
      subtotal: item.subtotal,
    })),
    [
      { businessId: B1, quantity: 100, unitPrice: 800, subtotal: 80_000 },
      { businessId: B2, quantity: 150, unitPrice: 800, subtotal: 120_000 },
      { businessId: B3, quantity: 150, unitPrice: 800, subtotal: 120_000 },
    ],
  )

  const v1 = await approvalsFor(orderId, 1)
  assert.equal(v1.length, 2)
  assert.ok(v1.every((row) => row.status === 'approved'))
  assert.ok(v1.every((row) => row.responded_at !== null))
  const v2 = await approvalsFor(orderId, 2)
  assert.deepEqual(
    v2.map((row) => ({
      businessId: row.business_id,
      status: row.status,
      approverUserId: row.approver_user_id,
      respondedAt: row.responded_at,
      rejectionReason: row.rejection_reason,
    })),
    [B1, B2, B3].map((businessId) => ({
      businessId,
      status: 'pending',
      approverUserId: null,
      respondedAt: null,
      rejectionReason: null,
    })),
  )

  const storedAccepted = await getInvitation(invitation.id)
  assert.equal(storedAccepted.status, 'accepted')
  assert.equal(storedAccepted.accepted_quantity, 150)
  assert.equal(storedAccepted.responded_by_user_id, U3)
  assert.ok(storedAccepted.responded_at)
  assert.equal(storedAccepted.decline_reason, null)

  await expectAppError(
    () => acceptInvitation(u3, invitation.id, { quantity: 50 }),
    409,
    'INVITATION_NOT_PENDING',
  )
})

test('B. tolak email, alasan opsional, validasi jumlah, dan rollback saat total melebihi tier harga', async () => {
  const {
    acceptInvitation,
    createInvitation,
    declineInvitation,
  } = await import('../src/services/invitationService.js')

  const orderId = await createPendingOrder(
    [
      { businessId: B1, quantity: 250 },
      { businessId: B2, quantity: 250 },
    ],
    800,
    SUPPLIER_1,
  )
  const [u1, u3, u4] = await Promise.all([
    profileFor(U1),
    profileFor(U3),
    profileFor(U4),
  ])

  const created = await createInvitation(u1, {
    mode: 'email',
    groupOrderId: orderId,
    email: 'tiga@test.local',
  })
  const invitationId = created.invitation.id

  const before = await orderCoreSnapshot(orderId)
  for (const quantity of [0, -5, 1.5, 1_000_001]) {
    await expectAppError(
      () => acceptInvitation(u3, invitationId, { quantity }),
      422,
      'INVALID_QUANTITY',
    )
  }

  // 500 existing + 150 = 650 > highest tier (599).
  await expectAppError(
    () => acceptInvitation(u3, invitationId, { quantity: 150 }),
    422,
    'SUPPLIER_CONTACT_REQUIRED',
    /hubungi supplier/i,
  )
  assert.deepEqual(await orderCoreSnapshot(orderId), before)
  const stillPending = await getInvitation(invitationId)
  assert.equal(stillPending.status, 'pending')
  assert.equal(stillPending.accepted_quantity, null)
  assert.equal(stillPending.responded_by_user_id, null)
  assert.equal(stillPending.responded_at, null)
  assert.equal((await approvalsFor(orderId, 2)).length, 0)

  await expectAppError(
    () =>
      declineInvitation(u3, invitationId, {
        reason: 'x'.repeat(501),
      }),
    422,
    'INVALID_DECLINE_REASON',
  )
  await expectAppError(
    () => declineInvitation(u4, invitationId, { reason: 'bukan target' }),
    403,
    'FORBIDDEN',
  )
  await expectAppError(
    () => declineInvitation(u1, invitationId, {}),
    403,
    'FORBIDDEN',
  )
  assert.equal((await getInvitation(invitationId)).status, 'pending')

  const declined = await declineInvitation(u3, invitationId, {
    reason: '  Tidak sesuai kebutuhan  ',
  })
  assert.equal(declined.status, 'declined')
  assert.equal(declined.declineReason, 'Tidak sesuai kebutuhan')
  assert.equal(declined.acceptedQuantity, null)
  assert.ok(declined.respondedAt)
  assert.deepEqual(await orderCoreSnapshot(orderId), before)
  const storedDeclined = await getInvitation(invitationId)
  assert.equal(storedDeclined.status, 'declined')
  assert.equal(storedDeclined.decline_reason, 'Tidak sesuai kebutuhan')
  assert.equal(storedDeclined.responded_by_user_id, U3)

  await expectAppError(
    () => declineInvitation(u3, invitationId, {}),
    409,
    'INVITATION_NOT_PENDING',
  )
  await expectAppError(
    () => acceptInvitation(u3, invitationId, { quantity: 10 }),
    409,
    'INVITATION_NOT_PENDING',
  )
  await expectAppError(
    () => declineInvitation(u3, randomUUID(), {}),
    404,
    'INVITATION_NOT_FOUND',
  )

  const second = await createInvitation(u1, {
    mode: 'email',
    groupOrderId: orderId,
    email: 'tiga@test.local',
  })
  const declinedNoReason = await declineInvitation(u3, second.invitation.id)
  assert.equal(declinedNoReason.status, 'declined')
  assert.equal(declinedNoReason.declineReason, null)
  assert.deepEqual(await orderCoreSnapshot(orderId), before)
})

test('C. tautan undangan: token acak hanya hash tersimpan, pratinjau aman, single-use dan recalculate tier', async () => {
  const {
    acceptInvitation,
    acceptInvitationByToken,
    cancelInvitation,
    createInvitation,
    declineInvitationByToken,
    listIncomingInvitations,
    listOutgoingInvitations,
    previewInvitationLink,
  } = await import('../src/services/invitationService.js')

  const orderId = await createPendingOrder(
    [
      { businessId: B1, quantity: 100 },
      { businessId: B2, quantity: 150 },
    ],
    820,
  )
  const [u1, u2, u3, u4, admin] = await Promise.all([
    profileFor(U1),
    profileFor(U2),
    profileFor(U3),
    profileFor(U4),
    profileFor(UADMIN),
  ])

  const created = await createInvitation(u1, {
    mode: 'link',
    groupOrderId: orderId,
    message: '  Ayo gabung lewat tautan.  ',
  })
  const token = created.token
  assert.ok(token && token.length >= 40)
  assert.equal(created.inviteUrl, `http://localhost:5173/invite/${encodeURIComponent(token)}`)
  assert.equal(created.invitation.mode, 'link')
  assert.equal(created.invitation.status, 'pending')
  assert.equal(created.invitation.inviteeBusinessId, null)
  assert.equal(created.invitation.inviteeEmail, null)
  assert.equal(created.invitation.message, 'Ayo gabung lewat tautan.')
  assert.equal("tokenHash" in created.invitation, false)

  const stored = await getInvitation(created.invitation.id)
  assert.equal(stored.mode, 'link')
  assert.equal(stored.invitee_business_id, null)
  assert.equal(stored.invitee_email, null)
  assert.equal(stored.token_hash, sha256(token))
  assert.notEqual(stored.token_hash, token)
  assert.match(stored.token_hash ?? '', /^[0-9a-f]{64}$/)
  const { rows: rawLeakRows } = await pg.query<{ rowtext: string }>(
    'select to_jsonb(i)::text as rowtext from public.group_order_invitations i where id = $1',
    [created.invitation.id],
  )
  assert.equal(rawLeakRows[0].rowtext.includes(token), false)

  const outgoing = await listOutgoingInvitations(u1)
  const outItem = outgoing.find((item) => item.id === created.invitation.id)
  assert.ok(outItem)
  assert.equal(outItem.status, 'pending')
  assert.equal('token' in outItem, false)
  assert.equal('tokenHash' in outItem, false)
  assert.equal('inviteUrl' in outItem, false)
  assert.equal(
    (await listIncomingInvitations(u3)).some(
      (item) => item.id === created.invitation.id,
    ),
    false,
  )

  // Logged-out and incomplete-profile previews leak nothing about the draft.
  const loggedOut = await previewInvitationLink(token, null, null)
  assert.deepEqual(loggedOut, {
    status: 'valid',
    requiresLogin: true,
    canRespond: false,
  })
  const loggedOutText = JSON.stringify(loggedOut)
  for (const sensitive of [
    'Gelas',
    'UMKM Satu',
    '820',
    '205',
    'orderNumber',
    'invitation',
    'satu@test.local',
  ]) {
    assert.equal(loggedOutText.includes(sensitive), false)
  }
  const incomplete = await previewInvitationLink(
    token,
    { id: randomUUID(), email: 'belum-lengkap@test.local' },
    null,
  )
  assert.deepEqual(incomplete, {
    status: 'valid',
    requiresProfile: true,
    canRespond: false,
  })
  assert.equal('invitation' in incomplete, false)

  await expectAppError(
    () => previewInvitationLink('token-tidak-dikenal', null, null),
    404,
    'INVITATION_NOT_FOUND',
  )

  const eligible = await previewInvitationLink(
    token,
    { id: U3, email: 'tiga@test.local' },
    u3,
  )
  assert.equal(eligible.status, 'valid')
  assert.equal(eligible.canRespond, true)
  assert.ok(eligible.invitation)
  assert.deepEqual(Object.keys(eligible.invitation).sort(), [
    'expiresAt',
    'inviterBusinessName',
    'orderNumber',
    'productName',
    'productUnit',
  ])
  assert.equal(eligible.invitation.productName, 'Gelas Plastik 16 oz')
  assert.equal(eligible.invitation.productUnit, 'pcs')
  assert.equal(eligible.invitation.inviterBusinessName, 'UMKM Satu')
  assert.equal(
    eligible.invitation.expiresAt,
    new Date(stored.expires_at).toISOString(),
  )

  const selfPreview = await previewInvitationLink(
    token,
    { id: U1, email: 'satu@test.local' },
    u1,
  )
  assert.equal(selfPreview.status, 'valid')
  assert.equal(selfPreview.canRespond, false)
  assert.equal(selfPreview.reason, 'self')
  assert.equal('invitation' in selfPreview, false)
  const participantPreview = await previewInvitationLink(
    token,
    { id: U2, email: 'dua@test.local' },
    u2,
  )
  assert.equal(participantPreview.canRespond, false)
  assert.equal(participantPreview.reason, 'already_participant')

  // Only draft participants (not admin, not outsiders/invitee) can cancel.
  await expectAppError(
    () => cancelInvitation(u4, created.invitation.id),
    403,
    'FORBIDDEN',
  )
  await expectAppError(
    () => cancelInvitation(admin, created.invitation.id),
    403,
    'FORBIDDEN',
  )
  await expectAppError(
    () => cancelInvitation(u3, created.invitation.id),
    403,
    'FORBIDDEN',
  )
  await expectAppError(
    () => acceptInvitationByToken(u1, token, { quantity: 100 }),
    403,
    'FORBIDDEN',
  )
  await expectAppError(
    () => acceptInvitationByToken(u2, token, { quantity: 100 }),
    409,
    'ALREADY_PARTICIPANT',
  )
  assert.equal((await getInvitation(created.invitation.id)).status, 'pending')

  const beforeAccept = await orderCoreSnapshot(orderId)
  const accepted = await acceptInvitationByToken(u3, token, { quantity: 100 })
  assert.equal(accepted.invitation.status, 'accepted')
  assert.equal(accepted.invitation.acceptedQuantity, 100)
  assert.equal(accepted.invitation.inviteeBusinessId, B3)
  assert.equal(accepted.invitation.inviteeBusinessName, 'UMKM Tiga')
  assert.notDeepEqual(await orderCoreSnapshot(orderId), beforeAccept)

  const order = await getOrder(orderId)
  assert.equal(order.status, 'pending_approval')
  assert.equal(order.draft_version, 2)
  assert.equal(order.total_quantity, 350)
  assert.equal(order.total_amount, 287_000)
  assert.equal(order.supplier_id, SUPPLIER_2)
  const { rows: items } = await pg.query<{
    business_id: string
    quantity: number
    unit_price: number
    subtotal: number
  }>(
    `select business_id, quantity, unit_price, subtotal
     from public.group_order_items
     where group_order_id = $1
     order by business_id`,
    [orderId],
  )
  assert.deepEqual(
    items.map((item) => ({
      businessId: item.business_id,
      quantity: item.quantity,
      unitPrice: item.unit_price,
      subtotal: item.subtotal,
    })),
    [
      { businessId: B1, quantity: 100, unitPrice: 820, subtotal: 82_000 },
      { businessId: B2, quantity: 150, unitPrice: 820, subtotal: 123_000 },
      { businessId: B3, quantity: 100, unitPrice: 820, subtotal: 82_000 },
    ],
  )
  assert.equal((await approvalsFor(orderId, 1)).length, 2)
  const v2 = await approvalsFor(orderId, 2)
  assert.deepEqual(
    v2.map((row) => [row.business_id, row.status]),
    [B1, B2, B3].map((businessId) => [businessId, 'pending']),
  )
  const storedAccepted = await getInvitation(created.invitation.id)
  assert.equal(storedAccepted.status, 'accepted')
  assert.equal(storedAccepted.accepted_quantity, 100)
  assert.equal(storedAccepted.responded_by_user_id, U3)

  // Single-use: second attempts fail and do not mutate the order again.
  const afterAccept = await orderCoreSnapshot(orderId)
  await expectAppError(
    () => acceptInvitationByToken(u3, token, { quantity: 10 }),
    409,
    'INVITATION_NOT_PENDING',
  )
  await expectAppError(
    () => acceptInvitationByToken(u4, token, { quantity: 10 }),
    409,
    'INVITATION_NOT_PENDING',
  )
  await expectAppError(
    () => declineInvitationByToken(u4, token, {}),
    409,
    'INVITATION_NOT_PENDING',
  )
  assert.deepEqual(await orderCoreSnapshot(orderId), afterAccept)
  assert.deepEqual(await previewInvitationLink(token, null, null), {
    status: 'used',
    requiresLogin: true,
    canRespond: false,
  })
  const usedPreview = await previewInvitationLink(
    token,
    { id: U4, email: 'empat@test.local' },
    u4,
  )
  assert.deepEqual(usedPreview, { status: 'used', canRespond: false })

  // Admin/non-participants cannot create link invitations either.
  await expectAppError(
    () =>
      createInvitation(u4, {
        mode: 'link',
        groupOrderId: orderId,
      }),
    403,
    'FORBIDDEN',
  )
  await expectAppError(
    () =>
      createInvitation(admin, {
        mode: 'link',
        groupOrderId: orderId,
      }),
    403,
    'FORBIDDEN',
  )
  await expectAppError(
    () =>
      createInvitation(u1, {
        mode: 'link',
        groupOrderId: randomUUID(),
      }),
    404,
    'GROUP_ORDER_NOT_FOUND',
  )
})

test('D. tolak dan batalkan tautan: status, alasan, hak akses, dan penolakan ulang', async () => {
  const {
    acceptInvitation,
    acceptInvitationByToken,
    cancelInvitation,
    createInvitation,
    declineInvitationByToken,
    previewInvitationLink,
  } = await import('../src/services/invitationService.js')

  const orderId = await createPendingOrder(
    [
      { businessId: B1, quantity: 100 },
      { businessId: B2, quantity: 150 },
    ],
    820,
  )
  const [u1, u2, u3, u4, admin] = await Promise.all([
    profileFor(U1),
    profileFor(U2),
    profileFor(U3),
    profileFor(U4),
    profileFor(UADMIN),
  ])
  const before = await orderCoreSnapshot(orderId)

  const linkA = await createInvitation(u1, {
    mode: 'link',
    groupOrderId: orderId,
  })
  await expectAppError(
    () => declineInvitationByToken(u1, linkA.token!, { reason: 'diri sendiri' }),
    403,
    'FORBIDDEN',
  )
  assert.equal((await getInvitation(linkA.invitation.id)).status, 'pending')

  const declined = await declineInvitationByToken(u3, linkA.token!, {
    reason: '  Tidak minat  ',
  })
  assert.equal(declined.status, 'declined')
  assert.equal(declined.declineReason, 'Tidak minat')
  assert.equal(declined.inviteeBusinessId, B3)
  assert.ok(declined.respondedAt)
  assert.deepEqual(await previewInvitationLink(linkA.token!, null, null), {
    status: 'used',
    requiresLogin: true,
    canRespond: false,
  })
  await expectAppError(
    () => acceptInvitationByToken(u4, linkA.token!, { quantity: 10 }),
    409,
    'INVITATION_NOT_PENDING',
  )
  await expectAppError(
    () => declineInvitationByToken(u4, linkA.token!, {}),
    409,
    'INVITATION_NOT_PENDING',
  )
  assert.deepEqual(await orderCoreSnapshot(orderId), before)

  const linkB = await createInvitation(u1, {
    mode: 'link',
    groupOrderId: orderId,
  })
  await expectAppError(
    () => cancelInvitation(u4, linkB.invitation.id),
    403,
    'FORBIDDEN',
  )
  await expectAppError(
    () => cancelInvitation(admin, linkB.invitation.id),
    403,
    'FORBIDDEN',
  )
  const cancelled = await cancelInvitation(u2, linkB.invitation.id)
  assert.equal(cancelled.status, 'cancelled')
  assert.ok(cancelled.respondedAt)
  assert.equal(cancelled.inviteeBusinessId, null)
  assert.deepEqual(await previewInvitationLink(linkB.token!, null, null), {
    status: 'cancelled',
    requiresLogin: true,
    canRespond: false,
  })
  await expectAppError(
    () => acceptInvitationByToken(u3, linkB.token!, { quantity: 10 }),
    409,
    'INVITATION_NOT_PENDING',
  )
  await expectAppError(
    () => declineInvitationByToken(u3, linkB.token!, {}),
    409,
    'INVITATION_NOT_PENDING',
  )
  await expectAppError(
    () => cancelInvitation(u1, linkB.invitation.id),
    409,
    'INVITATION_NOT_PENDING',
  )
  assert.deepEqual(await orderCoreSnapshot(orderId), before)

  // Active participant can accept a link; email endpoint still rejects links.
  const linkC = await createInvitation(u1, {
    mode: 'link',
    groupOrderId: orderId,
  })
  await expectAppError(
    () => acceptInvitation(u3, linkC.invitation.id, { quantity: 10 }),
    409,
    'INVITATION_MODE_MISMATCH',
  )
})

test('E. tautan dan email kedaluwarsa: status turunan, 410, dan tidak mengubah draft', async () => {
  const {
    acceptInvitation,
    acceptInvitationByToken,
    cancelInvitation,
    createInvitation,
    declineInvitation,
    declineInvitationByToken,
    listIncomingInvitations,
    listOutgoingInvitations,
    previewInvitationLink,
  } = await import('../src/services/invitationService.js')

  const orderId = await createPendingOrder(
    [
      { businessId: B1, quantity: 100 },
      { businessId: B2, quantity: 150 },
    ],
    820,
  )
  const [u1, u3] = await Promise.all([profileFor(U1), profileFor(U3)])
  const before = await orderCoreSnapshot(orderId)

  const link = await createInvitation(u1, {
    mode: 'link',
    groupOrderId: orderId,
  })
  const email = await createInvitation(u1, {
    mode: 'email',
    groupOrderId: orderId,
    email: 'tiga@test.local',
  })

  for (const id of [link.invitation.id, email.invitation.id]) {
    await pg.query(
      `update public.group_order_invitations
       set expires_at = now() - interval '1 hour'
       where id = $1`,
      [id],
    )
  }

  assert.deepEqual(await previewInvitationLink(link.token!, null, null), {
    status: 'expired',
    requiresLogin: true,
    canRespond: false,
  })
  assert.deepEqual(
    await previewInvitationLink(
      link.token!,
      { id: U3, email: 'tiga@test.local' },
      u3,
    ),
    { status: 'expired', canRespond: false },
  )

  await expectAppError(
    () => acceptInvitationByToken(u3, link.token!, { quantity: 10 }),
    410,
    'INVITATION_EXPIRED',
  )
  await expectAppError(
    () => declineInvitationByToken(u3, link.token!, {}),
    410,
    'INVITATION_EXPIRED',
  )
  await expectAppError(
    () => cancelInvitation(u1, link.invitation.id),
    410,
    'INVITATION_EXPIRED',
  )
  await expectAppError(
    () => acceptInvitation(u3, email.invitation.id, { quantity: 10 }),
    410,
    'INVITATION_EXPIRED',
  )
  await expectAppError(
    () => declineInvitation(u3, email.invitation.id, {}),
    410,
    'INVITATION_EXPIRED',
  )
  assert.deepEqual(await orderCoreSnapshot(orderId), before)

  const incoming = await listIncomingInvitations(u3)
  assert.equal(
    incoming.find((item) => item.id === email.invitation.id)?.status,
    'expired',
  )
  const outgoing = await listOutgoingInvitations(u1)
  assert.equal(
    outgoing.find((item) => item.id === link.invitation.id)?.status,
    'expired',
  )

  // Expired pending rows no longer block a fresh email invitation.
  const fresh = await createInvitation(u1, {
    mode: 'email',
    groupOrderId: orderId,
    email: 'tiga@test.local',
  })
  assert.equal(fresh.invitation.status, 'pending')
  assert.notEqual(fresh.invitation.id, email.invitation.id)
})

test('F. group order finalized: pratinjau ramah, terima/buat/batalkan ditolak 409', async () => {
  const {
    acceptInvitationByToken,
    cancelInvitation,
    createInvitation,
    previewInvitationLink,
  } = await import('../src/services/invitationService.js')

  const orderId = await createPendingOrder(
    [
      { businessId: B1, quantity: 100 },
      { businessId: B2, quantity: 150 },
    ],
    820,
  )
  const [u1, u2, u3] = await Promise.all([
    profileFor(U1),
    profileFor(U2),
    profileFor(U3),
  ])
  const link = await createInvitation(u1, {
    mode: 'link',
    groupOrderId: orderId,
  })
  await respondToApproval(await approvalIdFor(orderId, B1), U1, 'approved')
  await respondToApproval(await approvalIdFor(orderId, B2), U2, 'approved')
  const finalized = await finalizeOrder(orderId, U1)
  assert.equal(finalized.status, 'finalized')

  const preview = await previewInvitationLink(
    link.token!,
    { id: U3, email: 'tiga@test.local' },
    u3,
  )
  assert.deepEqual(preview, {
    status: 'valid',
    canRespond: false,
    reason: 'order_finalized',
  })

  const before = await orderCoreSnapshot(orderId)
  await expectAppError(
    () => acceptInvitationByToken(u3, link.token!, { quantity: 10 }),
    409,
    'ORDER_ALREADY_FINALIZED',
  )
  await expectAppError(
    () => cancelInvitation(u1, link.invitation.id),
    409,
    'ORDER_ALREADY_FINALIZED',
  )
  await expectAppError(
    () =>
      createInvitation(u1, {
        mode: 'email',
        groupOrderId: orderId,
        email: 'tiga@test.local',
      }),
    409,
    'ORDER_ALREADY_FINALIZED',
  )
  await expectAppError(
    () =>
      createInvitation(u1, {
        mode: 'link',
        groupOrderId: orderId,
      }),
    409,
    'ORDER_ALREADY_FINALIZED',
  )
  assert.deepEqual(await orderCoreSnapshot(orderId), before)
})

test('G. middleware auth: 401 tanpa token, profil belum lengkap 403, optional auth tetap anonim', async () => {
  const { authenticate, optionalAuthenticate, requireCompleteProfile } =
    await import('../src/middleware/auth.js')

  function runMiddleware(
    middleware: (
      req: never,
      res: never,
      next: (error?: unknown) => void,
    ) => unknown,
    req: Record<string, unknown>,
  ): Promise<unknown> {
    return new Promise((resolve) => {
      void middleware(req as never, {} as never, (error?: unknown) =>
        resolve(error),
      )
    })
  }

  const noHeaderReq = { header: () => undefined }
  const authError = await runMiddleware(authenticate, noHeaderReq)
  assert.ok(authError instanceof AppError)
  assert.equal(authError.status, 401)
  assert.equal(authError.code, 'UNAUTHORIZED')

  const optionalError = await runMiddleware(optionalAuthenticate, noHeaderReq)
  assert.equal(optionalError, undefined)

  const profileError = await runMiddleware(requireCompleteProfile, {})
  assert.ok(profileError instanceof AppError)
  assert.equal(profileError.status, 403)
  assert.equal(profileError.code, 'PROFILE_INCOMPLETE')
})
