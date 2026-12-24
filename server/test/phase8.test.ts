import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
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
  recommendation: string | null
  updated_at: string
}

interface InvitationFixtureRow {
  id: string
  group_order_id: string
  inviter_business_id: string
  inviter_user_id: string
  invitee_business_id: string
  status: string
  message: string | null
  accepted_quantity: number | null
  responded_by_user_id: string | null
  responded_at: string | null
  created_at: string
  updated_at: string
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

async function expectAppError(
  action: () => Promise<unknown>,
  status: number,
  code: string,
): Promise<void> {
  await assert.rejects(action, (error: unknown) => {
    assert.ok(error instanceof AppError)
    assert.equal(error.status, status)
    assert.equal(error.code, code)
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
  draftVersion = 1,
): Promise<ApprovalFixtureRow[]> {
  const { rows } = await pg.query<ApprovalFixtureRow>(
    `select id, group_order_id, business_id, draft_version, approver_user_id,
            status, rejection_reason, responded_at::text as responded_at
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
            supplier_id, recommendation, updated_at::text as updated_at
     from public.group_orders
     where id = $1`,
    [orderId],
  )
  assert.equal(rows.length, 1)
  return rows[0]
}

async function itemSnapshot(orderId: string) {
  const { rows } = await pg.query<{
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
  return rows
}

async function approvalsSnapshot(orderId: string) {
  const { rows } = await pg.query<ApprovalFixtureRow>(
    `select id, group_order_id, business_id, draft_version, approver_user_id,
            status, rejection_reason, responded_at::text as responded_at
     from public.approvals
     where group_order_id = $1
     order by id`,
    [orderId],
  )
  return rows
}

async function getInvitation(invitationId: string): Promise<InvitationFixtureRow> {
  const { rows } = await pg.query<InvitationFixtureRow>(
    `select id, group_order_id, inviter_business_id, inviter_user_id,
            invitee_business_id, status, message, accepted_quantity,
            responded_by_user_id, responded_at::text as responded_at,
            created_at::text as created_at, updated_at::text as updated_at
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
): Promise<{ groupOrderStatus: string; draftVersion: number }> {
  const { rows } = await pg.query<{ result: unknown }>(
    `select public.respond_to_approval(
       $1::uuid, $2::uuid, $3::text, $4::text
     ) as result`,
    [approvalId, approverUserId, decision, rejectionReason],
  )
  return parseJson(rows[0].result)
}

async function finalizeOrder(orderId: string, actorUserId: string) {
  const { rows } = await pg.query<{ result: unknown }>(
    'select public.finalize_group_order($1::uuid, $2::uuid) as result',
    [orderId, actorUserId],
  )
  return parseJson<{
    status: string
    draft_version: number
    total_quantity: number
    total_amount: number
  }>(rows[0].result)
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

async function createNewAccount(label: string) {
  const { completeProfile } = await import('../src/services/profileService.js')
  const userId = randomUUID()
  const email = `${label.toLowerCase()}-${userId.slice(0, 8)}@test.local`
  const businessName = `UMKM ${label} ${userId.slice(0, 4)}`
  await pg.query('insert into auth.users (id, email) values ($1, $2)', [
    userId,
    email,
  ])
  const completed = await completeProfile(
    { id: userId, email },
    {
      ownerName: `Pemilik ${label}`,
      businessName,
      businessType: 'Kuliner',
      address: 'Alamat uji Phase 8',
    },
  )
  return {
    userId,
    businessName,
    profile: completed.profile,
    client: createPgSupabaseClient(pg, { userId }),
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
      ('${SUPPLIER_2}', '${PRODUCT_ID}', 100, 999, 820);
  `)

  process.env.SUPABASE_URL ??= 'http://localhost:54321'
  process.env.SUPABASE_ANON_KEY ??= 'test-anon-key'
  process.env.SUPABASE_SERVICE_ROLE_KEY ??= 'test-service-role-key'
  process.env.GEMINI_API_KEY ??= 'test-gemini-key'
  process.env.GEMINI_MODEL ??= 'test-gemini-model'
  const { getAdminClient } = await import('../src/config/supabase.js')
  Object.assign(getAdminClient(), createPgSupabaseClient(pg))
})

after(async () => {
  await pg?.close()
})

test('A. undangan pending terlihat oleh target dan peserta, kandidat tersaring, RLS select-only, workspace terkunci sebelum diterima', async () => {
  const {
    createInvitation,
    listIncomingInvitations,
    listInvitationCandidates,
    listOrderInvitations,
  } = await import('../src/services/invitationService.js')
  const { getGroupOrder } = await import('../src/services/orderService.js')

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
  const u1Client = createPgSupabaseClient(pg, { userId: U1 })
  const u2Client = createPgSupabaseClient(pg, { userId: U2 })
  const u3Client = createPgSupabaseClient(pg, { userId: U3 })
  const adminClient = createPgSupabaseClient(pg, { userId: UADMIN })

  const invitation = await createInvitation(u1Client, u1, orderId, {
    inviteeBusinessId: B3,
    message: '  Mohon bergabung untuk harga lebih baik.  ',
  })
  assert.equal(invitation.status, 'pending')
  assert.equal(invitation.groupOrderId, orderId)
  assert.equal(invitation.inviterBusinessId, B1)
  assert.equal(invitation.inviterBusinessName, 'UMKM Satu')
  assert.equal(invitation.inviterUserName, 'Pemilik Satu')
  assert.equal(invitation.inviteeBusinessId, B3)
  assert.equal(invitation.inviteeBusinessName, 'UMKM Tiga')
  assert.equal(invitation.productId, PRODUCT_ID)
  assert.equal(invitation.productName, 'Gelas Plastik 16 oz')
  assert.equal(invitation.productUnit, 'pcs')
  assert.equal(invitation.supplierId, SUPPLIER_2)
  assert.equal(invitation.supplierName, 'Supplier Dua')
  assert.equal(invitation.unitPrice, 820)
  assert.equal(invitation.totalQuantity, 250)
  assert.equal(invitation.totalAmount, 205000)
  assert.equal(invitation.draftVersion, 1)
  assert.equal(invitation.groupOrderStatus, 'pending_approval')
  assert.equal(invitation.message, 'Mohon bergabung untuk harga lebih baik.')
  assert.equal(invitation.acceptedQuantity, null)

  const outgoing = await listOrderInvitations(u1Client, u1, orderId)
  assert.equal(outgoing.length, 1)
  assert.equal(outgoing[0].id, invitation.id)
  const outgoingFromOtherParticipant = await listOrderInvitations(
    u2Client,
    u2,
    orderId,
  )
  assert.equal(outgoingFromOtherParticipant.length, 1)

  const incomingTarget = await listIncomingInvitations(u3)
  assert.equal(incomingTarget.length, 1)
  assert.equal(incomingTarget[0].id, invitation.id)
  assert.equal(incomingTarget[0].orderNumber, outgoing[0].orderNumber)
  assert.equal(incomingTarget[0].inviterBusinessName, 'UMKM Satu')
  assert.equal(incomingTarget[0].productName, 'Gelas Plastik 16 oz')
  assert.equal(incomingTarget[0].supplierName, 'Supplier Dua')
  assert.equal(incomingTarget[0].unitPrice, 820)
  assert.equal(incomingTarget[0].message, 'Mohon bergabung untuk harga lebih baik.')
  assert.equal((await listIncomingInvitations(u4)).length, 0)
  assert.equal((await listIncomingInvitations(u1)).length, 0)

  const candidates = await listInvitationCandidates(u1Client, u1, orderId, {})
  assert.ok(candidates.some((candidate) => candidate.id === B4))
  for (const excluded of [B1, B2, B3]) {
    assert.ok(!candidates.some((candidate) => candidate.id === excluded))
  }
  const searched = await listInvitationCandidates(u1Client, u1, orderId, {
    search: 'UMKM Empat',
  })
  assert.deepEqual(searched, [
    { id: B4, name: 'UMKM Empat', businessType: 'Kuliner' },
  ])

  // Target sees the invitation row but no order workspace before accepting.
  await asUser(U3, async () => {
    const invitationRows = await pg.query<{ count: number }>(
      'select count(*)::int as count from public.group_order_invitations where group_order_id = $1',
      [orderId],
    )
    assert.equal(invitationRows.rows[0].count, 1)
    const orderRows = await pg.query<{ count: number }>(
      'select count(*)::int as count from public.group_orders where id = $1',
      [orderId],
    )
    assert.equal(orderRows.rows[0].count, 0)
    const itemRows = await pg.query<{ count: number }>(
      'select count(*)::int as count from public.group_order_items where group_order_id = $1',
      [orderId],
    )
    assert.equal(itemRows.rows[0].count, 0)
    const approvalRows = await pg.query<{ count: number }>(
      'select count(*)::int as count from public.approvals where group_order_id = $1',
      [orderId],
    )
    assert.equal(approvalRows.rows[0].count, 0)
  })

  await expectAppError(
    () => getGroupOrder(u3Client, orderId),
    403,
    'FORBIDDEN',
  )

  await asUser(U4, async () => {
    const rows = await pg.query<{ count: number }>(
      'select count(*)::int as count from public.group_order_invitations where group_order_id = $1',
      [orderId],
    )
    assert.equal(rows.rows[0].count, 0)
  })
  await asUser(U1, async () => {
    const rows = await pg.query<{ count: number }>(
      'select count(*)::int as count from public.group_order_invitations where id = $1',
      [invitation.id],
    )
    assert.equal(rows.rows[0].count, 1)
  })
  await asUser(UADMIN, async () => {
    const rows = await pg.query<{ count: number }>(
      'select count(*)::int as count from public.group_order_invitations where id = $1',
      [invitation.id],
    )
    assert.equal(rows.rows[0].count, 1)
  })

  // Authenticated clients have select only; all mutations are backend-only.
  for (const actor of [U1, U3, UADMIN]) {
    await asUser(actor, async () => {
      await expectDbError(
        () =>
          pg.query(
            `update public.group_order_invitations
             set status = 'cancelled'
             where id = $1`,
            [invitation.id],
          ),
        /permission denied/i,
      )
      await expectDbError(
        () =>
          pg.query(
            `insert into public.group_order_invitations (
               group_order_id, inviter_business_id, inviter_user_id,
               invitee_business_id
             ) values ($1, $2, $3, $4)`,
            [orderId, B1, U1, B4],
          ),
        /permission denied/i,
      )
      await expectDbError(
        () =>
          pg.query(
            'delete from public.group_order_invitations where id = $1',
            [invitation.id],
          ),
        /permission denied/i,
      )
    })
  }
  assert.equal((await getInvitation(invitation.id)).status, 'pending')

  // Only active item participants may manage invitations, without admin bypass.
  await expectAppError(
    () => listInvitationCandidates(u3Client, u3, orderId, {}),
    403,
    'FORBIDDEN',
  )
  await expectAppError(
    () => listOrderInvitations(u3Client, u3, orderId),
    403,
    'FORBIDDEN',
  )
  await expectAppError(
    () =>
      createInvitation(u3Client, u3, orderId, {
        inviteeBusinessId: B4,
      }),
    403,
    'FORBIDDEN',
  )
  await expectAppError(
    () => listInvitationCandidates(adminClient, admin, orderId, {}),
    403,
    'FORBIDDEN',
  )
  await expectAppError(
    () => listOrderInvitations(adminClient, admin, orderId),
    403,
    'FORBIDDEN',
  )
  await expectAppError(
    () =>
      createInvitation(adminClient, admin, orderId, {
        inviteeBusinessId: B4,
      }),
    403,
    'FORBIDDEN',
  )
})

test('B. validasi pembuatan undangan: self, peserta, duplikat, non-peserta, dan UMKM tidak dikenal', async () => {
  const { createInvitation, listOrderInvitations } = await import(
    '../src/services/invitationService.js'
  )
  const orderId = await createPendingOrder(
    [
      { businessId: B1, quantity: 100 },
      { businessId: B2, quantity: 150 },
    ],
    820,
  )
  const [u1, u4] = await Promise.all([profileFor(U1), profileFor(U4)])
  const u1Client = createPgSupabaseClient(pg, { userId: U1 })
  const u4Client = createPgSupabaseClient(pg, { userId: U4 })

  await expectAppError(
    () =>
      createInvitation(u1Client, u1, orderId, {
        inviteeBusinessId: B1,
      }),
    409,
    'SELF_INVITATION',
  )
  await expectAppError(
    () =>
      createInvitation(u1Client, u1, orderId, {
        inviteeBusinessId: B2,
      }),
    409,
    'ALREADY_PARTICIPANT',
  )
  await expectAppError(
    () =>
      createInvitation(u4Client, u4, orderId, {
        inviteeBusinessId: B3,
      }),
    403,
    'FORBIDDEN',
  )
  await expectAppError(
    () =>
      createInvitation(u1Client, u1, orderId, {
        inviteeBusinessId: randomUUID(),
      }),
    404,
    'BUSINESS_NOT_FOUND',
  )

  const first = await createInvitation(u1Client, u1, orderId, {
    inviteeBusinessId: B3,
  })
  assert.equal(first.message, null)
  await expectAppError(
    () =>
      createInvitation(u1Client, u1, orderId, {
        inviteeBusinessId: B3,
      }),
    409,
    'INVITATION_ALREADY_PENDING',
  )

  // The database partial unique index enforces one pending row per draft+business.
  await expectDbError(
    () =>
      pg.query(
        `insert into public.group_order_invitations (
           group_order_id, inviter_business_id, inviter_user_id,
           invitee_business_id
         ) values ($1, $2, $3, $4)`,
        [orderId, B1, U1, B3],
      ),
    /duplicate key|unique/i,
  )
  // Self-invitation is also rejected by a database check constraint.
  await expectDbError(
    () =>
      pg.query(
        `insert into public.group_order_invitations (
           group_order_id, inviter_business_id, inviter_user_id,
           invitee_business_id
         ) values ($1, $2, $3, $4)`,
        [orderId, B1, U1, B1],
      ),
    /group_order_invitations_no_self|check constraint/i,
  )

  const outgoing = await listOrderInvitations(u1Client, u1, orderId)
  assert.equal(outgoing.length, 1)
})

test('C. draft finalized menolak undangan baru, kandidat, dan penerimaan undangan pending dengan 409', async () => {
  const {
    acceptInvitation,
    createInvitation,
    listIncomingInvitations,
    listInvitationCandidates,
  } = await import('../src/services/invitationService.js')
  const orderId = await createPendingOrder(
    [
      { businessId: B1, quantity: 100 },
      { businessId: B2, quantity: 150 },
    ],
    820,
  )
  const approvals = await approvalsFor(orderId)
  await respondToApproval(approvalFor(approvals, B1).id, U1, 'approved')
  await respondToApproval(approvalFor(approvals, B2).id, U2, 'approved')
  assert.equal((await getOrder(orderId)).status, 'approved')

  const u1 = await profileFor(U1)
  const u1Client = createPgSupabaseClient(pg, { userId: U1 })
  const u3 = await profileFor(U3)
  const u4 = await profileFor(U4)

  const pendingInvitation = await createInvitation(u1Client, u1, orderId, {
    inviteeBusinessId: B3,
  })
  const finalized = await finalizeOrder(orderId, U1)
  assert.equal(finalized.status, 'finalized')
  const before = await getOrder(orderId)
  const beforeItems = await itemSnapshot(orderId)
  const beforeApprovals = await approvalsSnapshot(orderId)

  await expectAppError(
    () =>
      createInvitation(u1Client, u1, orderId, {
        inviteeBusinessId: B4,
      }),
    409,
    'ORDER_ALREADY_FINALIZED',
  )
  await expectAppError(
    () => listInvitationCandidates(u1Client, u1, orderId, {}),
    409,
    'ORDER_ALREADY_FINALIZED',
  )
  await expectAppError(
    () =>
      acceptInvitation(u3, pendingInvitation.id, {
        quantity: 100,
      }),
    409,
    'ORDER_ALREADY_FINALIZED',
  )

  assert.deepEqual(await getOrder(orderId), before)
  assert.deepEqual(await itemSnapshot(orderId), beforeItems)
  assert.deepEqual(await approvalsSnapshot(orderId), beforeApprovals)
  assert.equal((await approvalsFor(orderId, 2)).length, 0)

  // Pending invitation remains visible so the target can decline it.
  const incoming = await listIncomingInvitations(u4)
  assert.equal(incoming.length, 0)
  const targetIncoming = (await listIncomingInvitations(u3)).filter(
    (item) => item.id === pendingInvitation.id,
  )
  assert.equal(targetIncoming.length, 1)
  assert.equal(targetIncoming[0].groupOrderStatus, 'finalized')
  assert.equal(targetIncoming[0].status, 'pending')
  await expectAppError(
    () =>
      acceptInvitation(u3, pendingInvitation.id, {
        quantity: 100,
      }),
    409,
    'ORDER_ALREADY_FINALIZED',
  )
})

test('D. respons salah penerima dan cancel non-peserta ditolak; decline/cancel tidak mengubah draft dan tidak dapat diulang', async () => {
  const {
    acceptInvitation,
    cancelInvitation,
    createInvitation,
    declineInvitation,
    listIncomingInvitations,
    listOrderInvitations,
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
  const u1Client = createPgSupabaseClient(pg, { userId: U1 })
  const u2Client = createPgSupabaseClient(pg, { userId: U2 })

  const beforeOrder = await getOrder(orderId)
  const beforeItems = await itemSnapshot(orderId)
  const beforeApprovals = await approvalsSnapshot(orderId)

  const invitation = await createInvitation(u1Client, u1, orderId, {
    inviteeBusinessId: B3,
    message: 'Silakan bergabung.',
  })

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
    () => declineInvitation(u4, invitation.id),
    403,
    'FORBIDDEN',
  )
  await expectAppError(
    () => declineInvitation(u1, invitation.id),
    403,
    'FORBIDDEN',
  )
  await expectAppError(
    () => cancelInvitation(u4, invitation.id),
    403,
    'FORBIDDEN',
  )
  await expectAppError(
    () => cancelInvitation(u3, invitation.id),
    403,
    'FORBIDDEN',
  )
  await expectAppError(
    () => cancelInvitation(admin, invitation.id),
    403,
    'FORBIDDEN',
  )
  await expectAppError(
    () => acceptInvitation(u3, randomUUID(), { quantity: 100 }),
    404,
    'INVITATION_NOT_FOUND',
  )
  await expectAppError(
    () => declineInvitation(u3, randomUUID()),
    404,
    'INVITATION_NOT_FOUND',
  )
  await expectAppError(
    () => cancelInvitation(u1, randomUUID()),
    404,
    'INVITATION_NOT_FOUND',
  )

  const declined = await declineInvitation(u3, invitation.id)
  assert.equal(declined.status, 'declined')
  assert.equal(declined.acceptedQuantity, null)
  assert.ok(declined.respondedAt)
  assert.equal((await getInvitation(invitation.id)).responded_by_user_id, U3)
  assert.deepEqual(await getOrder(orderId), beforeOrder)
  assert.deepEqual(await itemSnapshot(orderId), beforeItems)
  assert.deepEqual(await approvalsSnapshot(orderId), beforeApprovals)
  assert.ok(
    !(await listIncomingInvitations(u3)).some(
      (item) => item.id === invitation.id,
    ),
  )

  await expectAppError(
    () => declineInvitation(u3, invitation.id),
    409,
    'INVITATION_NOT_PENDING',
  )
  await expectAppError(
    () => acceptInvitation(u3, invitation.id, { quantity: 100 }),
    409,
    'INVITATION_NOT_PENDING',
  )
  await expectAppError(
    () => cancelInvitation(u1, invitation.id),
    409,
    'INVITATION_NOT_PENDING',
  )

  // Re-invite after decline is allowed; another active participant can cancel.
  const second = await createInvitation(u1Client, u1, orderId, {
    inviteeBusinessId: B3,
  })
  assert.notEqual(second.id, invitation.id)
  assert.equal(second.status, 'pending')
  const cancelled = await cancelInvitation(u2, second.id)
  assert.equal(cancelled.status, 'cancelled')
  assert.ok(cancelled.respondedAt)
  assert.equal((await getInvitation(second.id)).responded_by_user_id, U2)
  assert.deepEqual(await getOrder(orderId), beforeOrder)
  assert.deepEqual(await itemSnapshot(orderId), beforeItems)
  assert.deepEqual(await approvalsSnapshot(orderId), beforeApprovals)

  await expectAppError(
    () => cancelInvitation(u2, second.id),
    409,
    'INVITATION_NOT_PENDING',
  )
  await expectAppError(
    () => acceptInvitation(u3, second.id, { quantity: 100 }),
    409,
    'INVITATION_NOT_PENDING',
  )
  await expectAppError(
    () => declineInvitation(u3, second.id),
    409,
    'INVITATION_NOT_PENDING',
  )

  const outgoing = await listOrderInvitations(u2Client, u2, orderId)
  assert.deepEqual(
    outgoing.map((item) => item.status).sort(),
    ['cancelled', 'declined'],
  )
})

test('E. accept menghitung ulang tier/pembagian, menaikkan versi, membatalkan approval lama, dan memblokir finalisasi hingga disetujui ulang', async () => {
  const {
    acceptInvitation,
    createInvitation,
    listIncomingInvitations,
  } = await import('../src/services/invitationService.js')
  const { respondApproval } = await import('../src/services/approvalService.js')
  const { finalizeGroupOrder, getGroupOrder } = await import(
    '../src/services/orderService.js'
  )

  const orderId = await createPendingOrder(
    [
      { businessId: B1, quantity: 100 },
      { businessId: B2, quantity: 150 },
    ],
    820,
  )
  const v1 = await approvalsFor(orderId, 1)
  await respondToApproval(approvalFor(v1, B1).id, U1, 'approved')
  await respondToApproval(approvalFor(v1, B2).id, U2, 'approved')
  assert.equal((await getOrder(orderId)).status, 'approved')

  const [u1, u3] = await Promise.all([profileFor(U1), profileFor(U3)])
  const u1Client = createPgSupabaseClient(pg, { userId: U1 })
  const u3Client = createPgSupabaseClient(pg, { userId: U3 })
  const invitation = await createInvitation(u1Client, u1, orderId, {
    inviteeBusinessId: B3,
    message: 'Bergabung yuk.',
  })

  for (const quantity of [0, 1_000_001]) {
    await expectAppError(
      () => acceptInvitation(u3, invitation.id, { quantity }),
      400,
      'INVALID_DATA',
    )
  }
  assert.equal((await getInvitation(invitation.id)).status, 'pending')
  assert.equal((await getOrder(orderId)).draft_version, 1)

  const accepted = await acceptInvitation(u3, invitation.id, {
    quantity: 150,
  })
  assert.equal(accepted.invitation.status, 'accepted')
  assert.equal(accepted.invitation.acceptedQuantity, 150)
  assert.ok(accepted.invitation.respondedAt)
  assert.equal(accepted.invitation.draftVersion, 2)
  assert.equal(accepted.invitation.groupOrderStatus, 'pending_approval')
  assert.equal(accepted.invitation.supplierId, SUPPLIER_1)
  assert.equal(accepted.invitation.supplierName, 'Supplier Satu')
  assert.equal(accepted.invitation.unitPrice, 800)
  assert.equal(accepted.invitation.totalQuantity, 400)
  assert.equal(accepted.invitation.totalAmount, 320000)

  const order = accepted.order
  assert.equal(order.id, orderId)
  assert.equal(order.status, 'pending_approval')
  assert.equal(order.draftVersion, 2)
  assert.equal(order.supplierId, SUPPLIER_1)
  assert.equal(order.supplier?.name, 'Supplier Satu')
  assert.equal(order.totalQuantity, 400)
  assert.equal(order.totalAmount, 320000)
  assert.ok(order.recommendation)
  assert.equal(order.items.length, 3)
  const expectedItems = [
    { businessId: B1, businessName: 'UMKM Satu', quantity: 100, subtotal: 80000 },
    { businessId: B2, businessName: 'UMKM Dua', quantity: 150, subtotal: 120000 },
    { businessId: B3, businessName: 'UMKM Tiga', quantity: 150, subtotal: 120000 },
  ]
  for (const expected of expectedItems) {
    const item = order.items.find(
      (entry) => entry.businessId === expected.businessId,
    )
    assert.ok(item, `item ${expected.businessId} harus ada`)
    assert.equal(item.businessName, expected.businessName)
    assert.equal(item.productName, 'Gelas Plastik 16 oz')
    assert.equal(item.unit, 'pcs')
    assert.equal(item.quantity, expected.quantity)
    assert.equal(item.unitPrice, 800)
    assert.equal(item.subtotal, expected.subtotal)
  }
  assert.equal(order.approvals.length, 3)
  assert.deepEqual(
    order.approvals.map((approval) => approval.businessId).sort(),
    [B1, B2, B3],
  )
  for (const approval of order.approvals) {
    assert.equal(approval.draftVersion, 2)
    assert.equal(approval.status, 'pending')
    assert.equal(approval.approverUserId, null)
    assert.equal(approval.rejectionReason, null)
    assert.equal(approval.respondedAt, null)
  }

  const storedOrder = await getOrder(orderId)
  assert.equal(storedOrder.status, 'pending_approval')
  assert.equal(storedOrder.draft_version, 2)
  assert.equal(storedOrder.supplier_id, SUPPLIER_1)
  assert.equal(storedOrder.total_quantity, 400)
  assert.equal(storedOrder.total_amount, 320000)
  assert.ok(storedOrder.recommendation)

  const storedInvitation = await getInvitation(invitation.id)
  assert.equal(storedInvitation.status, 'accepted')
  assert.equal(storedInvitation.accepted_quantity, 150)
  assert.equal(storedInvitation.responded_by_user_id, U3)
  assert.ok(storedInvitation.responded_at)

  const v2 = await approvalsFor(orderId, 2)
  assert.equal(v2.length, 3)
  for (const row of v2) {
    assert.equal(row.status, 'pending')
    assert.equal(row.approver_user_id, null)
  }
  const v1After = await approvalsFor(orderId, 1)
  assert.equal(approvalFor(v1After, B1).status, 'approved')
  assert.equal(approvalFor(v1After, B2).status, 'approved')
  const v1Stored = approvalFor(await approvalsFor(orderId, 1), B1)
  await expectAppError(
    () =>
      respondApproval(u1, v1Stored.id, {
        decision: 'approved',
      }),
    409,
    'APPROVAL_STALE_VERSION',
  )

  // Newcomer now has workspace access.
  const orderForNewcomer = await getGroupOrder(u3Client, orderId)
  assert.equal(orderForNewcomer.id, orderId)
  assert.equal(orderForNewcomer.draftVersion, 2)
  assert.equal(orderForNewcomer.items.length, 3)

  await expectAppError(
    () => finalizeGroupOrder(u1Client, u1, orderId),
    409,
    'GROUP_ORDER_NOT_APPROVED',
  )
  assert.equal((await getOrder(orderId)).status, 'pending_approval')

  const firstApproval = await respondToApproval(
    approvalFor(v2, B1).id,
    U1,
    'approved',
  )
  assert.equal(firstApproval.groupOrderStatus, 'pending_approval')
  const secondApproval = await respondToApproval(
    approvalFor(v2, B2).id,
    U2,
    'approved',
  )
  assert.equal(secondApproval.groupOrderStatus, 'pending_approval')
  await expectAppError(
    () => finalizeGroupOrder(u1Client, u1, orderId),
    409,
    'GROUP_ORDER_NOT_APPROVED',
  )

  await expectAppError(
    () => acceptInvitation(u3, invitation.id, { quantity: 150 }),
    409,
    'INVITATION_NOT_PENDING',
  )
  await expectAppError(
    () => acceptInvitation(u3, invitation.id, { quantity: 200 }),
    409,
    'INVITATION_NOT_PENDING',
  )
  assert.ok(
    !(await listIncomingInvitations(u3)).some(
      (item) => item.id === invitation.id,
    ),
  )

  const thirdApproval = await respondToApproval(
    approvalFor(v2, B3).id,
    U3,
    'approved',
  )
  assert.equal(thirdApproval.groupOrderStatus, 'approved')
  assert.equal(thirdApproval.draftVersion, 2)

  const finalized = await finalizeGroupOrder(u1Client, u1, orderId)
  assert.equal(finalized.status, 'finalized')
  assert.equal(finalized.draftVersion, 2)
  assert.equal(finalized.totalQuantity, 400)
  assert.equal(finalized.totalAmount, 320000)
  await expectAppError(
    () => acceptInvitation(u3, invitation.id, { quantity: 150 }),
    409,
    'INVITATION_NOT_PENDING',
  )
})

test('F. E2E dua akun UMKM baru: draft 1 peserta, undangan, decline/undang ulang, accept, revisi setelah approved, persetujuan ulang, finalisasi', async () => {
  const { createNeed } = await import('../src/services/needService.js')
  const {
    createGroupOrderDraft,
    finalizeGroupOrder,
    getGroupOrder,
    listGroupOrders,
    reviseGroupOrder,
  } = await import('../src/services/orderService.js')
  const { listApprovals, respondApproval } = await import(
    '../src/services/approvalService.js'
  )
  const {
    acceptInvitation,
    createInvitation,
    declineInvitation,
    listIncomingInvitations,
    listInvitationCandidates,
  } = await import('../src/services/invitationService.js')

  const pa = await createNewAccount('Alfa')
  const pb = await createNewAccount('Beta')
  const u4Profile = await profileFor(U4)

  const need = await createNeed(pa.client, pa.profile, {
    productId: PRODUCT_ID,
    quantity: 150,
    note: 'Kebutuhan E2E akun baru.',
  })
  assert.equal(need.businessId, pa.profile.businessId)

  // Prasyarat: satu UMKM dapat membuat need + draft 1 peserta.
  const draft = await createGroupOrderDraft(pa.client, pa.profile, {
    productId: PRODUCT_ID,
    needIds: [need.id],
  })
  assert.equal(draft.status, 'pending_approval')
  assert.equal(draft.draftVersion, 1)
  assert.equal(draft.items.length, 1)
  assert.equal(draft.approvals.length, 1)
  assert.equal(draft.items[0].businessId, pa.profile.businessId)
  assert.equal(draft.items[0].quantity, 150)
  assert.equal(draft.items[0].unitPrice, 820)
  assert.equal(draft.items[0].subtotal, 123000)
  assert.equal(draft.totalQuantity, 150)
  assert.equal(draft.totalAmount, 123000)
  assert.equal(draft.supplierId, SUPPLIER_2)

  const ownApproved = await respondApproval(
    pa.profile,
    draft.approvals[0].id,
    { decision: 'approved' },
  )
  assert.equal(ownApproved.groupOrderStatus, 'approved')
  assert.equal(ownApproved.draftVersion, 1)
  assert.equal(
    (await getGroupOrder(pa.client, draft.id)).status,
    'approved',
  )

  const candidateList = await listInvitationCandidates(
    pa.client,
    pa.profile,
    draft.id,
    { search: pb.businessName },
  )
  assert.ok(candidateList.some((candidate) => candidate.id === pb.profile.businessId))

  const firstInvite = await createInvitation(pa.client, pa.profile, draft.id, {
    inviteeBusinessId: pb.profile.businessId,
    message: 'Gabung untuk tier lebih murah.',
  })
  const pbIncomingFirst = await listIncomingInvitations(pb.profile)
  assert.equal(pbIncomingFirst.length, 1)
  assert.equal(pbIncomingFirst[0].id, firstInvite.id)
  assert.equal(pbIncomingFirst[0].orderNumber, draft.orderNumber)
  assert.equal(pbIncomingFirst[0].productName, 'Gelas Plastik 16 oz')
  assert.equal(pbIncomingFirst[0].inviterBusinessName, pa.businessName)
  assert.equal(pbIncomingFirst[0].message, 'Gabung untuk tier lebih murah.')
  assert.equal(pbIncomingFirst[0].supplierName, 'Supplier Dua')
  assert.equal(pbIncomingFirst[0].unitPrice, 820)
  assert.equal(pbIncomingFirst[0].groupOrderStatus, 'approved')

  await expectAppError(
    () => getGroupOrder(pb.client, draft.id),
    403,
    'FORBIDDEN',
  )
  assert.ok(
    !(await listGroupOrders(pb.client)).some((order) => order.id === draft.id),
  )
  assert.equal((await listApprovals(pb.client)).length, 0)

  const beforeDeclineItems = await itemSnapshot(draft.id)
  const beforeDeclineApprovals = await approvalsSnapshot(draft.id)
  const declined = await declineInvitation(pb.profile, firstInvite.id)
  assert.equal(declined.status, 'declined')
  const afterDecline = await getOrder(draft.id)
  assert.equal(afterDecline.status, 'approved')
  assert.equal(afterDecline.draft_version, 1)
  assert.equal(afterDecline.total_quantity, 150)
  assert.equal(afterDecline.total_amount, 123000)
  assert.deepEqual(await itemSnapshot(draft.id), beforeDeclineItems)
  assert.deepEqual(await approvalsSnapshot(draft.id), beforeDeclineApprovals)
  assert.equal((await approvalsFor(draft.id, 1)).length, 1)
  assert.equal(
    approvalFor(await approvalsFor(draft.id, 1), pa.profile.businessId)
      .status,
    'approved',
  )
  assert.equal((await listIncomingInvitations(pb.profile)).length, 0)

  const secondInvite = await createInvitation(pa.client, pa.profile, draft.id, {
    inviteeBusinessId: pb.profile.businessId,
  })
  assert.equal(secondInvite.message, null)
  assert.equal((await listIncomingInvitations(pb.profile)).length, 1)

  const accepted = await acceptInvitation(pb.profile, secondInvite.id, {
    quantity: 250,
  })
  assert.equal(accepted.invitation.status, 'accepted')
  assert.equal(accepted.invitation.acceptedQuantity, 250)
  assert.equal(accepted.order.status, 'pending_approval')
  assert.equal(accepted.order.draftVersion, 2)
  assert.equal(accepted.order.supplierId, SUPPLIER_1)
  assert.equal(accepted.order.supplier?.name, 'Supplier Satu')
  assert.equal(accepted.order.totalQuantity, 400)
  assert.equal(accepted.order.totalAmount, 320000)
  assert.equal(accepted.order.items.length, 2)
  for (const item of accepted.order.items) {
    assert.equal(item.unitPrice, 800)
  }
  assert.equal(accepted.order.approvals.length, 2)
  for (const approval of accepted.order.approvals) {
    assert.equal(approval.draftVersion, 2)
    assert.equal(approval.status, 'pending')
    assert.equal(approval.approverUserId, null)
  }

  const paApprovalsV2 = await listApprovals(pa.client)
  assert.equal(paApprovalsV2.length, 1)
  assert.equal(paApprovalsV2[0].status, 'pending')
  assert.equal(paApprovalsV2[0].draftVersion, 2)
  assert.equal(paApprovalsV2[0].groupOrderId, draft.id)
  assert.equal(paApprovalsV2[0].groupOrder?.status, 'pending_approval')
  const pbApprovalsV2 = await listApprovals(pb.client)
  assert.equal(pbApprovalsV2.length, 1)
  assert.equal(pbApprovalsV2[0].status, 'pending')
  assert.equal(pbApprovalsV2[0].businessId, pb.profile.businessId)
  assert.equal(pbApprovalsV2[0].draftVersion, 2)

  const pbWorkspace = await getGroupOrder(pb.client, draft.id)
  assert.equal(pbWorkspace.id, draft.id)
  assert.equal(pbWorkspace.draftVersion, 2)
  assert.equal(pbWorkspace.items.length, 2)
  assert.ok(
    (await listGroupOrders(pb.client)).some((order) => order.id === draft.id),
  )
  await expectAppError(
    () => finalizeGroupOrder(pa.client, pa.profile, draft.id),
    409,
    'GROUP_ORDER_NOT_APPROVED',
  )

  const v2Approvals = await approvalsFor(draft.id, 2)
  const paV2 = await respondApproval(
    pa.profile,
    approvalFor(v2Approvals, pa.profile.businessId).id,
    { decision: 'approved' },
  )
  assert.equal(paV2.groupOrderStatus, 'pending_approval')
  const pbV2 = await respondApproval(
    pb.profile,
    approvalFor(v2Approvals, pb.profile.businessId).id,
    { decision: 'approved' },
  )
  assert.equal(pbV2.groupOrderStatus, 'approved')
  assert.equal(pbV2.draftVersion, 2)

  // Revisi setelah draft approved harus menginvalidasi persetujuan lama.
  const revised = await reviseGroupOrder(pa.client, pa.profile, draft.id, {
    items: [
      { businessId: pa.profile.businessId, quantity: 200 },
      { businessId: pb.profile.businessId, quantity: 250 },
    ],
  })
  assert.equal(revised.status, 'pending_approval')
  assert.equal(revised.draftVersion, 3)
  assert.equal(revised.supplierId, SUPPLIER_1)
  assert.equal(revised.totalQuantity, 450)
  assert.equal(revised.totalAmount, 360000)
  assert.equal(revised.items.length, 2)
  for (const item of revised.items) {
    assert.equal(item.unitPrice, 800)
  }
  assert.equal(
    revised.items.find((item) => item.businessId === pa.profile.businessId)
      ?.subtotal,
    160000,
  )
  assert.equal(
    revised.items.find((item) => item.businessId === pb.profile.businessId)
      ?.subtotal,
    200000,
  )
  assert.equal(revised.approvals.length, 2)
  for (const approval of revised.approvals) {
    assert.equal(approval.draftVersion, 3)
    assert.equal(approval.status, 'pending')
    assert.equal(approval.approverUserId, null)
  }

  const v2AfterRevision = await approvalsFor(draft.id, 2)
  assert.equal(approvalFor(v2AfterRevision, pa.profile.businessId).status, 'approved')
  assert.equal(approvalFor(v2AfterRevision, pb.profile.businessId).status, 'approved')

  const paApprovalsV3 = await listApprovals(pa.client)
  assert.equal(paApprovalsV3.length, 1)
  assert.equal(paApprovalsV3[0].draftVersion, 3)
  assert.equal(paApprovalsV3[0].status, 'pending')
  const pbApprovalsV3 = await listApprovals(pb.client)
  assert.equal(pbApprovalsV3.length, 1)
  assert.equal(pbApprovalsV3[0].draftVersion, 3)
  assert.equal(pbApprovalsV3[0].status, 'pending')
  assert.equal(
    (await getGroupOrder(pb.client, draft.id)).draftVersion,
    3,
  )

  await expectAppError(
    () => finalizeGroupOrder(pb.client, pb.profile, draft.id),
    409,
    'GROUP_ORDER_NOT_APPROVED',
  )

  const v3Approvals = await approvalsFor(draft.id, 3)
  await respondApproval(
    pa.profile,
    approvalFor(v3Approvals, pa.profile.businessId).id,
    { decision: 'approved' },
  )
  const pbV3 = await respondApproval(
    pb.profile,
    approvalFor(v3Approvals, pb.profile.businessId).id,
    { decision: 'approved' },
  )
  assert.equal(pbV3.groupOrderStatus, 'approved')
  assert.equal(pbV3.draftVersion, 3)

  // Undangan pending ke UMKM fixture tetap ada saat draft difinalisasi.
  const lateInvite = await createInvitation(pa.client, pa.profile, draft.id, {
    inviteeBusinessId: B4,
  })
  assert.equal(lateInvite.status, 'pending')

  const finalized = await finalizeGroupOrder(pb.client, pb.profile, draft.id)
  assert.equal(finalized.status, 'finalized')
  assert.equal(finalized.draftVersion, 3)
  assert.equal(finalized.totalQuantity, 450)
  assert.equal(finalized.totalAmount, 360000)
  assert.equal(
    (await getGroupOrder(pa.client, draft.id)).status,
    'finalized',
  )
  assert.equal(
    (await getGroupOrder(pb.client, draft.id)).status,
    'finalized',
  )

  await expectAppError(
    () =>
      createInvitation(pa.client, pa.profile, draft.id, {
        inviteeBusinessId: B3,
      }),
    409,
    'ORDER_ALREADY_FINALIZED',
  )
  await expectAppError(
    () => listInvitationCandidates(pa.client, pa.profile, draft.id, {}),
    409,
    'ORDER_ALREADY_FINALIZED',
  )

  const u4Incoming = await listIncomingInvitations(u4Profile)
  const finalizedInvite = u4Incoming.find((item) => item.id === lateInvite.id)
  assert.ok(finalizedInvite)
  assert.equal(finalizedInvite.groupOrderStatus, 'finalized')
  await expectAppError(
    () => acceptInvitation(u4Profile, lateInvite.id, { quantity: 100 }),
    409,
    'ORDER_ALREADY_FINALIZED',
  )
  assert.equal((await getOrder(draft.id)).status, 'finalized')
  assert.equal((await getOrder(draft.id)).draft_version, 3)
  assert.equal((await approvalsFor(draft.id, 4)).length, 0)

  const declinedLate = await declineInvitation(u4Profile, lateInvite.id)
  assert.equal(declinedLate.status, 'declined')
  assert.equal((await getOrder(draft.id)).status, 'finalized')
  assert.equal((await listIncomingInvitations(u4Profile)).length, 0)

  // Tidak ada regresi data item/approval setelah decline undangan finalized.
  assert.equal((await getOrder(draft.id)).total_quantity, 450)
  assert.equal((await getOrder(draft.id)).total_amount, 360000)
})
