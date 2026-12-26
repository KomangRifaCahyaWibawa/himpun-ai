import type { SupabaseClient } from '@supabase/supabase-js'
import type { PGlite } from '@electric-sql/pglite'

type Row = Record<string, unknown>
type Filter = { type: 'eq' | 'in' | 'like'; column: string; value: unknown }
type OrderBy = { column: string; ascending: boolean }
type Action = 'select' | 'insert' | 'update' | 'delete'

interface PgError {
  message: string
  code: string | null
  details?: string | null
  hint?: string | null
}

interface QueryResult<T = unknown> {
  data: T
  error: PgError | null
}

const IDENTIFIER = /^[a-z_][a-z0-9_]*$/

function assertIdentifier(value: string): string {
  if (!IDENTIFIER.test(value)) {
    throw new Error(`Unsupported identifier: ${value}`)
  }
  return value
}

function normalizeError(error: unknown): PgError {
  const value = error as {
    message?: string
    code?: string
    detail?: string
    details?: string
    hint?: string
  }
  return {
    message: value?.message ?? String(error),
    code: value?.code ?? null,
    details: value?.details ?? value?.detail ?? null,
    hint: value?.hint ?? null,
  }
}

function parseJsonIfNeeded(value: unknown): unknown {
  if (typeof value !== 'string') return value
  try {
    return JSON.parse(value)
  } catch {
    return value
  }
}

function normalizeRow(row: Row): Row {
  const normalized: Row = {}
  for (const [key, value] of Object.entries(row)) {
    if (value instanceof Date) {
      normalized[key] = value.toISOString()
    } else if (typeof value === 'bigint') {
      normalized[key] = Number(value)
    } else if (key === 'specification_snapshot') {
      normalized[key] = parseJsonIfNeeded(value)
    } else {
      normalized[key] = value
    }
  }
  return normalized
}

const RPC_ARGS: Record<string, Array<{ name: string; type: string }>> = {
  respond_to_approval: [
    { name: 'p_approval_id', type: 'uuid' },
    { name: 'p_approver_user_id', type: 'uuid' },
    { name: 'p_decision', type: 'text' },
    { name: 'p_rejection_reason', type: 'text' },
  ],
  revise_group_order: [
    { name: 'p_order_id', type: 'uuid' },
    { name: 'p_actor_user_id', type: 'uuid' },
    { name: 'p_supplier_id', type: 'uuid' },
    { name: 'p_product_id', type: 'uuid' },
    { name: 'p_total_quantity', type: 'integer' },
    { name: 'p_total_amount', type: 'integer' },
    { name: 'p_recommendation', type: 'text' },
    { name: 'p_items', type: 'jsonb' },
  ],
  finalize_group_order: [
    { name: 'order_id', type: 'uuid' },
    { name: 'p_actor_user_id', type: 'uuid' },
  ],
  create_group_order_invitation: [
    { name: 'p_order_id', type: 'uuid' },
    { name: 'p_actor_user_id', type: 'uuid' },
    { name: 'p_mode', type: 'text' },
    { name: 'p_invitee_email', type: 'text' },
    { name: 'p_token_hash', type: 'text' },
    { name: 'p_message', type: 'text' },
  ],
  accept_group_order_invitation: [
    { name: 'p_invitation_id', type: 'uuid' },
    { name: 'p_actor_user_id', type: 'uuid' },
    { name: 'p_quantity', type: 'integer' },
  ],
  accept_group_order_invitation_by_token: [
    { name: 'p_token_hash', type: 'text' },
    { name: 'p_actor_user_id', type: 'uuid' },
    { name: 'p_quantity', type: 'integer' },
  ],
  decline_group_order_invitation: [
    { name: 'p_invitation_id', type: 'uuid' },
    { name: 'p_actor_user_id', type: 'uuid' },
    { name: 'p_reason', type: 'text' },
  ],
  decline_group_order_invitation_by_token: [
    { name: 'p_token_hash', type: 'text' },
    { name: 'p_actor_user_id', type: 'uuid' },
    { name: 'p_reason', type: 'text' },
  ],
  cancel_group_order_invitation: [
    { name: 'p_invitation_id', type: 'uuid' },
    { name: 'p_actor_user_id', type: 'uuid' },
  ],
}

export function createPgSupabaseClient(
  pg: PGlite,
  options: { userId?: string } = {},
): SupabaseClient {
  const userId = options.userId

  async function runSql(sql: string, params: unknown[] = []): Promise<Row[]> {
    if (!userId) {
      const result = await pg.query<Row>(sql, params)
      return result.rows.map(normalizeRow)
    }

    await pg.exec('begin')
    try {
      await pg.query(
        "select set_config('request.jwt.claim.sub', $1, true)",
        [userId],
      )
      await pg.exec('set local role authenticated')
      const result = await pg.query<Row>(sql, params)
      await pg.exec('commit')
      return result.rows.map(normalizeRow)
    } catch (error) {
      try {
        await pg.exec('rollback')
      } catch {
        // Preserve the original query error.
      }
      throw error
    }
  }

  async function hydrateRows(
    table: string,
    selectColumns: string,
    rows: Row[],
  ): Promise<Row[]> {
    if (table === 'group_orders' && selectColumns.includes('items:group_order_items')) {
      for (const row of rows) {
        const supplierId = row.supplier_id
        row.supplier = supplierId
          ? ((await runSql('select * from public.suppliers where id = $1', [supplierId]))[0] ?? null)
          : null

        const items = await runSql(
          'select * from public.group_order_items where group_order_id = $1 order by created_at asc, id asc',
          [row.id],
        )
        for (const item of items) {
          const business = (
            await runSql('select * from public.businesses where id = $1', [item.business_id])
          )[0]
          const product = (
            await runSql('select * from public.products where id = $1', [item.product_id])
          )[0]
          item.business = business ? { name: business.name } : null
          item.product = product
            ? { name: product.name, unit: product.unit }
            : null
        }
        row.items = items

        const approvals = await runSql(
          'select * from public.approvals where group_order_id = $1 order by created_at asc, id asc',
          [row.id],
        )
        for (const approval of approvals) {
          const business = (
            await runSql('select * from public.businesses where id = $1', [approval.business_id])
          )[0]
          approval.business = business ? { name: business.name } : null
        }
        row.approvals = approvals
      }
    }

    if (table === 'users' && selectColumns.includes('business:businesses')) {
      for (const row of rows) {
        row.business = row.business_id
          ? ((await runSql('select * from public.businesses where id = $1', [row.business_id]))[0] ?? null)
          : null
      }
    }

    if (table === 'supplier_prices' && selectColumns.includes('supplier:suppliers')) {
      for (const row of rows) {
        const supplier = (
          await runSql('select id, name from public.suppliers where id = $1', [row.supplier_id])
        )[0]
        row.supplier = supplier ?? null
      }
    }

    if (table === 'purchase_needs') {
      for (const row of rows) {
        row.specification_snapshot = parseJsonIfNeeded(row.specification_snapshot)
      }
    }

    return rows
  }

  class QueryBuilder implements PromiseLike<QueryResult<unknown>> {
    private action: Action = 'select'
    private selectColumns = '*'
    private payload: Row | Row[] | null = null
    private filters: Filter[] = []
    private orders: OrderBy[] = []
    private limitCount: number | null = null
    private singleMode: 'many' | 'single' | 'maybeSingle' = 'many'

    constructor(private readonly table: string) {
      assertIdentifier(table)
    }

    select(columns = '*'): this {
      if (this.action === 'select') {
        this.selectColumns = columns
      }
      return this
    }

    insert(values: Row | Row[]): this {
      this.action = 'insert'
      this.payload = values
      return this
    }

    update(values: Row): this {
      this.action = 'update'
      this.payload = values
      return this
    }

    delete(): this {
      this.action = 'delete'
      return this
    }

    eq(column: string, value: unknown): this {
      this.filters.push({ type: 'eq', column: assertIdentifier(column), value })
      return this
    }

    in(column: string, values: unknown[]): this {
      this.filters.push({ type: 'in', column: assertIdentifier(column), value: values })
      return this
    }

    like(column: string, pattern: string): this {
      this.filters.push({ type: 'like', column: assertIdentifier(column), value: pattern })
      return this
    }

    order(column: string, options?: { ascending?: boolean }): this {
      this.orders.push({
        column: assertIdentifier(column),
        ascending: options?.ascending ?? true,
      })
      return this
    }

    limit(count: number): this {
      this.limitCount = count
      return this
    }

    single(): this {
      this.singleMode = 'single'
      return this
    }

    maybeSingle(): this {
      this.singleMode = 'maybeSingle'
      return this
    }

    then<TResult1 = QueryResult<unknown>, TResult2 = never>(
      onfulfilled?: ((value: QueryResult<unknown>) => TResult1 | PromiseLike<TResult1>) | null,
      onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
    ): Promise<TResult1 | TResult2> {
      return this.execute().then(onfulfilled, onrejected)
    }

    private buildWhere(params: unknown[]): string {
      if (!this.filters.length) return ''
      const clauses = this.filters.map((filter) => {
        if (filter.type === 'eq') {
          params.push(filter.value)
          return `"${filter.column}" = $${params.length}`
        }
        if (filter.type === 'like') {
          params.push(filter.value)
          return `"${filter.column}" like $${params.length}`
        }
        const values = filter.value as unknown[]
        if (!values.length) return 'false'
        const placeholders = values.map((value) => {
          params.push(value)
          return `$${params.length}`
        })
        return `"${filter.column}" in (${placeholders.join(', ')})`
      })
      return ` where ${clauses.join(' and ')}`
    }

    private async execute(): Promise<QueryResult<unknown>> {
      try {
        if (this.action === 'select') {
          const params: unknown[] = []
          let sql = `select * from public."${this.table}"${this.buildWhere(params)}`
          if (this.orders.length) {
            sql += ` order by ${this.orders
              .map((order) => `"${order.column}" ${order.ascending ? 'asc' : 'desc'}`)
              .join(', ')}`
          }
          if (this.limitCount !== null) {
            sql += ` limit ${Math.max(0, Math.trunc(this.limitCount))}`
          }
          let rows = await runSql(sql, params)
          rows = await hydrateRows(this.table, this.selectColumns, rows)
          const data =
            this.singleMode === 'many' ? rows : (rows[0] ?? null)
          return { data, error: null }
        }

        if (this.action === 'insert') {
          const rows = Array.isArray(this.payload) ? this.payload : [this.payload ?? {}]
          const inserted: Row[] = []
          for (const row of rows) {
            const columns = Object.keys(row).map(assertIdentifier)
            const values = Object.values(row).map((value, index) => {
              if (
                this.table === 'purchase_needs' &&
                columns[index] === 'specification_snapshot' &&
                value !== null &&
                typeof value === 'object'
              ) {
                return JSON.stringify(value)
              }
              return value
            })
            const params = [...values]
            const placeholders = params.map((_, index) => `$${index + 1}`)
            const sql = `insert into public."${this.table}" (${columns
              .map((column) => `"${column}"`)
              .join(', ')}) values (${placeholders.join(', ')}) returning *`
            const result = await runSql(sql, params)
            inserted.push(...result)
          }
          const data = this.singleMode === 'many' ? inserted : (inserted[0] ?? null)
          return { data, error: null }
        }

        if (this.action === 'update') {
          const payload = (this.payload ?? {}) as Row
          const params: unknown[] = []
          const assignments = Object.entries(payload).map(([column, value]) => {
            assertIdentifier(column)
            let normalized = value
            if (
              this.table === 'purchase_needs' &&
              column === 'specification_snapshot' &&
              value !== null &&
              typeof value === 'object'
            ) {
              normalized = JSON.stringify(value)
            }
            params.push(normalized)
            return `"${column}" = $${params.length}`
          })
          const sql = `update public."${this.table}" set ${assignments.join(', ')}${this.buildWhere(params)} returning *`
          const rows = await runSql(sql, params)
          const data = this.singleMode === 'many' ? rows : (rows[0] ?? null)
          return { data, error: null }
        }

        const params: unknown[] = []
        const sql = `delete from public."${this.table}"${this.buildWhere(params)} returning *`
        const rows = await runSql(sql, params)
        const data = this.singleMode === 'many' ? rows : (rows[0] ?? null)
        return { data, error: null }
      } catch (error) {
        return { data: null, error: normalizeError(error) }
      }
    }
  }

  const client = {
    from(table: string) {
      return new QueryBuilder(table)
    },
    async rpc(name: string, params: Record<string, unknown> = {}) {
      const args = RPC_ARGS[name]
      if (!args) {
        return {
          data: null,
          error: { message: `RPC_NOT_SUPPORTED:${name}`, code: null },
        }
      }
      try {
        const values = args.map((arg) => {
          const value = params[arg.name] ?? null
          return arg.type === 'jsonb' && value !== null && typeof value !== 'string'
            ? JSON.stringify(value)
            : value
        })
        const placeholders = args.map(
          (arg, index) => `$${index + 1}::${arg.type}`,
        )
        const sql = `select public.${assertIdentifier(name)}(${placeholders.join(', ')}) as result`
        const rows = await runSql(sql, values)
        const raw = rows[0]?.result ?? null
        return { data: parseJsonIfNeeded(raw), error: null }
      } catch (error) {
        return { data: null, error: normalizeError(error) }
      }
    },
  }

  return client as unknown as SupabaseClient
}
