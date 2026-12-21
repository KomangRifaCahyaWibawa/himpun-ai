-- ------------------------------------------------------------
-- 1. Tabel
-- ------------------------------------------------------------

create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 1 and 120),
  owner_name text not null check (length(btrim(owner_name)) between 1 and 120),
  business_type text not null check (length(btrim(business_type)) between 1 and 80),
  address text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  business_id uuid not null references public.businesses (id) on delete restrict,
  full_name text not null check (length(btrim(full_name)) between 1 and 120),
  email text not null unique check (length(btrim(email)) > 0),
  role text not null default 'owner' check (role in ('owner', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 1 and 160),
  category text not null check (length(btrim(category)) > 0),
  description text,
  size text,
  material text,
  unit text not null default 'pcs' check (length(btrim(unit)) > 0),
  image_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(btrim(name)) between 1 and 160),
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.supplier_prices (
  id uuid primary key default gen_random_uuid(),
  supplier_id uuid not null references public.suppliers (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  min_quantity integer not null check (min_quantity > 0),
  max_quantity integer not null check (max_quantity >= min_quantity),
  unit_price integer not null check (unit_price >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint supplier_prices_unique_tier unique (supplier_id, product_id, min_quantity)
);

create table public.group_orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique check (length(btrim(order_number)) > 0),
  status text not null default 'draft' check (
    status in (
      'draft',
      'pending_approval',
      'approved',
      'rejected',
      'needs_revision',
      'finalized'
    )
  ),
  total_quantity integer not null check (total_quantity > 0),
  total_amount integer not null check (total_amount >= 0),
  supplier_id uuid not null references public.suppliers (id) on delete restrict,
  recommendation text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.purchase_needs (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete restrict,
  quantity integer not null check (quantity > 0 and quantity <= 1000000),
  specification_snapshot jsonb not null check (jsonb_typeof(specification_snapshot) = 'object'),
  note text not null default '' check (char_length(note) <= 500),
  status text not null default 'open' check (
    status in ('open', 'matched', 'drafted', 'cancelled')
  ),
  group_order_id uuid references public.group_orders (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint purchase_needs_drafted_requires_order check (
    status <> 'drafted' or group_order_id is not null
  )
);

create table public.group_order_items (
  id uuid primary key default gen_random_uuid(),
  group_order_id uuid not null references public.group_orders (id) on delete cascade,
  business_id uuid not null references public.businesses (id) on delete restrict,
  product_id uuid not null references public.products (id) on delete restrict,
  quantity integer not null check (quantity > 0),
  unit_price integer not null check (unit_price >= 0),
  subtotal integer not null check (subtotal >= 0),
  created_at timestamptz not null default now(),
  constraint group_order_items_unique_participant unique (
    group_order_id,
    business_id,
    product_id
  ),
  constraint group_order_items_subtotal_matches check (subtotal = quantity * unit_price)
);

create table public.approvals (
  id uuid primary key default gen_random_uuid(),
  group_order_id uuid not null references public.group_orders (id) on delete cascade,
  business_id uuid not null references public.businesses (id) on delete restrict,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  rejection_reason text,
  responded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint approvals_unique_business unique (group_order_id, business_id),
  constraint approvals_response_consistency check (
    (status = 'pending' and responded_at is null and rejection_reason is null)
    or (status = 'approved' and responded_at is not null and rejection_reason is null)
    or (
      status = 'rejected'
      and responded_at is not null
      and rejection_reason is not null
      and length(btrim(rejection_reason)) between 1 and 500
    )
  )
);

-- ------------------------------------------------------------
-- 2. Index
-- ------------------------------------------------------------

create index businesses_name_idx on public.businesses (name);

create index users_business_id_idx on public.users (business_id);

create index products_category_idx on public.products (category);

create index supplier_prices_product_tier_idx
  on public.supplier_prices (product_id, min_quantity);
create index supplier_prices_supplier_id_idx on public.supplier_prices (supplier_id);

create index purchase_needs_business_id_idx on public.purchase_needs (business_id);
create index purchase_needs_product_status_idx
  on public.purchase_needs (product_id, status);
create index purchase_needs_group_order_id_idx on public.purchase_needs (group_order_id);

create index group_orders_supplier_id_idx on public.group_orders (supplier_id);
create index group_orders_status_idx on public.group_orders (status);
create index group_orders_created_at_idx on public.group_orders (created_at desc);

create index group_order_items_business_id_idx on public.group_order_items (business_id);
create index group_order_items_product_id_idx on public.group_order_items (product_id);

create index approvals_business_id_idx on public.approvals (business_id);
create index approvals_status_idx on public.approvals (status);

-- ------------------------------------------------------------
-- 3. Trigger updated_at
-- ------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke all on function public.set_updated_at() from public;

create trigger businesses_set_updated_at
  before update on public.businesses
  for each row execute function public.set_updated_at();

create trigger users_set_updated_at
  before update on public.users
  for each row execute function public.set_updated_at();

create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

create trigger suppliers_set_updated_at
  before update on public.suppliers
  for each row execute function public.set_updated_at();

create trigger supplier_prices_set_updated_at
  before update on public.supplier_prices
  for each row execute function public.set_updated_at();

create trigger purchase_needs_set_updated_at
  before update on public.purchase_needs
  for each row execute function public.set_updated_at();

create trigger group_orders_set_updated_at
  before update on public.group_orders
  for each row execute function public.set_updated_at();

create trigger approvals_set_updated_at
  before update on public.approvals
  for each row execute function public.set_updated_at();

-- ------------------------------------------------------------
-- 4. Helper RLS (schema private, tidak diekspos lewat API)
-- ------------------------------------------------------------

create schema if not exists private;

grant usage on schema private to authenticated;

create or replace function private.current_business_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select business_id
  from public.users
  where id = (select auth.uid());
$$;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.users
    where id = (select auth.uid())
      and role = 'admin'
  );
$$;

create or replace function private.is_group_order_participant(order_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    exists (
      select 1
      from public.group_order_items goi
      where goi.group_order_id = order_id
        and goi.business_id = (select private.current_business_id())
    )
    or exists (
      select 1
      from public.approvals a
      where a.group_order_id = order_id
        and a.business_id = (select private.current_business_id())
    );
$$;

revoke all on function private.current_business_id() from public;
revoke all on function private.is_admin() from public;
revoke all on function private.is_group_order_participant(uuid) from public;

grant execute on function private.current_business_id() to authenticated;
grant execute on function private.is_admin() to authenticated;
grant execute on function private.is_group_order_participant(uuid) to authenticated;

-- ------------------------------------------------------------
-- 5. Row Level Security
-- ------------------------------------------------------------

alter table public.businesses enable row level security;
alter table public.users enable row level security;
alter table public.products enable row level security;
alter table public.suppliers enable row level security;
alter table public.supplier_prices enable row level security;
alter table public.purchase_needs enable row level security;
alter table public.group_orders enable row level security;
alter table public.group_order_items enable row level security;
alter table public.approvals enable row level security;

-- businesses: owner hanya membaca UMKM sendiri
create policy "businesses_select_own"
  on public.businesses
  for select
  to authenticated
  using (id = (select private.current_business_id()) or (select private.is_admin()));

create policy "businesses_admin_all"
  on public.businesses
  for all
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- users: pemilik hanya membaca profil sendiri
create policy "users_select_own"
  on public.users
  for select
  to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()));

create policy "users_admin_all"
  on public.users
  for all
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- products: katalog dapat dibaca semua pengguna terautentikasi
create policy "products_select_authenticated"
  on public.products
  for select
  to authenticated
  using (true);

create policy "products_admin_all"
  on public.products
  for all
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- suppliers: daftar supplier dapat dibaca semua pengguna terautentikasi
create policy "suppliers_select_authenticated"
  on public.suppliers
  for select
  to authenticated
  using (true);

create policy "suppliers_admin_all"
  on public.suppliers
  for all
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- supplier_prices: harga supplier dapat dibaca semua pengguna terautentikasi
create policy "supplier_prices_select_authenticated"
  on public.supplier_prices
  for select
  to authenticated
  using (true);

create policy "supplier_prices_admin_all"
  on public.supplier_prices
  for all
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- purchase_needs: UMKM hanya membaca kebutuhan miliknya sendiri
create policy "purchase_needs_select_own"
  on public.purchase_needs
  for select
  to authenticated
  using (
    business_id = (select private.current_business_id())
    or (select private.is_admin())
  );

create policy "purchase_needs_admin_all"
  on public.purchase_needs
  for all
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- group_orders: hanya peserta order atau admin
create policy "group_orders_select_participant"
  on public.group_orders
  for select
  to authenticated
  using (
    (select private.is_group_order_participant(id))
    or (select private.is_admin())
  );

create policy "group_orders_admin_all"
  on public.group_orders
  for all
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- group_order_items: item milik sendiri atau item order yang diikuti
create policy "group_order_items_select_participant"
  on public.group_order_items
  for select
  to authenticated
  using (
    business_id = (select private.current_business_id())
    or (select private.is_group_order_participant(group_order_id))
    or (select private.is_admin())
  );

create policy "group_order_items_admin_all"
  on public.group_order_items
  for all
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- approvals: UMKM hanya membaca approval miliknya sendiri
create policy "approvals_select_own"
  on public.approvals
  for select
  to authenticated
  using (
    business_id = (select private.current_business_id())
    or (select private.is_admin())
  );

create policy "approvals_admin_all"
  on public.approvals
  for all
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- ------------------------------------------------------------
-- 6. Hak akses tabel
-- Semua mutasi aplikasi lewat backend (service_role) setelah validasi.
-- ------------------------------------------------------------

revoke all on table
  public.businesses,
  public.users,
  public.products,
  public.suppliers,
  public.supplier_prices,
  public.purchase_needs,
  public.group_orders,
  public.group_order_items,
  public.approvals
from anon;

grant select, insert, update, delete on table
  public.businesses,
  public.users,
  public.products,
  public.suppliers,
  public.supplier_prices,
  public.purchase_needs,
  public.group_orders,
  public.group_order_items,
  public.approvals
to authenticated;

grant all on table
  public.businesses,
  public.users,
  public.products,
  public.suppliers,
  public.supplier_prices,
  public.purchase_needs,
  public.group_orders,
  public.group_order_items,
  public.approvals
to service_role;

-- ------------------------------------------------------------
-- 7. Fungsi finalisasi aman (dipanggil backend dengan service_role)
-- ------------------------------------------------------------

create or replace function public.finalize_group_order(order_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.group_orders;
  v_items_count integer;
  v_items_total_quantity bigint;
  v_items_total_amount bigint;
begin
  select *
  into v_order
  from public.group_orders
  where id = order_id
  for update;

  if not found then
    raise exception 'GROUP_ORDER_NOT_FOUND' using errcode = 'P0002';
  end if;

  if v_order.status <> 'approved' then
    raise exception 'GROUP_ORDER_NOT_APPROVED' using errcode = 'P0001';
  end if;

  select
    count(*),
    coalesce(sum(quantity), 0),
    coalesce(sum(subtotal), 0)
  into v_items_count, v_items_total_quantity, v_items_total_amount
  from public.group_order_items
  where group_order_id = order_id;

  if v_items_count = 0 then
    raise exception 'GROUP_ORDER_EMPTY' using errcode = 'P0001';
  end if;

  if
    v_items_total_quantity <> v_order.total_quantity
    or v_items_total_amount <> v_order.total_amount
  then
    raise exception 'GROUP_ORDER_TOTALS_MISMATCH' using errcode = 'P0001';
  end if;

  if exists (
    select 1
    from (
      select distinct business_id
      from public.group_order_items
      where group_order_id = order_id
    ) participants
    where not exists (
      select 1
      from public.approvals a
      where a.group_order_id = order_id
        and a.business_id = participants.business_id
        and a.status = 'approved'
    )
  ) then
    raise exception 'APPROVALS_INCOMPLETE' using errcode = 'P0001';
  end if;

  if exists (
    select 1
    from public.approvals
    where group_order_id = order_id
      and status <> 'approved'
  ) then
    raise exception 'APPROVALS_INCOMPLETE' using errcode = 'P0001';
  end if;

  update public.group_orders
  set status = 'finalized'
  where id = order_id
  returning * into v_order;

  return to_jsonb(v_order);
end;
$$;

revoke all on function public.finalize_group_order(uuid) from public, anon, authenticated;
grant execute on function public.finalize_group_order(uuid) to service_role;
