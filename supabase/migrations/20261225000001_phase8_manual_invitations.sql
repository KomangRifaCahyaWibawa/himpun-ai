-- ------------------------------------------------------------
-- Phase 8: manual UMKM invitations into existing group order drafts
-- Email invitations bind to a registered Himpun UMKM; link invitations
-- store only a SHA-256 token hash and are redeemable once.
-- ------------------------------------------------------------

create table if not exists public.group_order_invitations (
  id uuid primary key default gen_random_uuid(),
  group_order_id uuid not null references public.group_orders (id) on delete cascade,
  inviter_business_id uuid not null references public.businesses (id) on delete restrict,
  inviter_user_id uuid not null references public.users (id) on delete restrict,
  invitee_business_id uuid references public.businesses (id) on delete restrict,
  mode text not null default 'email',
  invitee_email text,
  token_hash text,
  status text not null default 'pending',
  message text,
  accepted_quantity integer,
  decline_reason text,
  responded_by_user_id uuid references public.users (id) on delete restrict,
  responded_at timestamptz,
  expires_at timestamptz not null default now() + interval '72 hours',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Upgrade a table created by the earlier Phase 8 draft in place.
alter table public.group_order_invitations
  alter column invitee_business_id drop not null;

alter table public.group_order_invitations
  add column if not exists mode text not null default 'email',
  add column if not exists invitee_email text,
  add column if not exists token_hash text,
  add column if not exists decline_reason text,
  add column if not exists expires_at timestamptz not null default now() + interval '72 hours';

drop index if exists public.group_order_invitations_pending_unique;

alter table public.group_order_invitations
  drop constraint if exists group_order_invitations_no_self,
  drop constraint if exists group_order_invitations_response_consistency,
  drop constraint if exists group_order_invitations_mode_check,
  drop constraint if exists group_order_invitations_status_check,
  drop constraint if exists group_order_invitations_message_check,
  drop constraint if exists group_order_invitations_invitee_email_check,
  drop constraint if exists group_order_invitations_token_hash_check,
  drop constraint if exists group_order_invitations_accepted_quantity_check,
  drop constraint if exists group_order_invitations_decline_reason_check,
  drop constraint if exists group_order_invitations_mode_fields_check;

-- Backfill the email target for any draft-version email rows.
update public.group_order_invitations i
set invitee_email = (
  select lower(btrim(u.email))
  from public.users u
  where u.business_id = i.invitee_business_id
  order by (u.role = 'owner') desc, u.created_at, u.id
  limit 1
)
where i.mode = 'email'
  and i.invitee_email is null
  and i.invitee_business_id is not null;

alter table public.group_order_invitations
  add constraint group_order_invitations_mode_check
    check (mode in ('email', 'link')),
  add constraint group_order_invitations_status_check
    check (status in ('pending', 'accepted', 'declined', 'cancelled')),
  add constraint group_order_invitations_message_check
    check (message is null or char_length(btrim(message)) between 1 and 500),
  add constraint group_order_invitations_invitee_email_check
    check (
      invitee_email is null
      or char_length(btrim(invitee_email)) between 3 and 254
    ),
  add constraint group_order_invitations_token_hash_check
    check (token_hash is null or token_hash ~ '^[0-9a-f]{64}$'),
  add constraint group_order_invitations_accepted_quantity_check
    check (
      accepted_quantity is null
      or (accepted_quantity > 0 and accepted_quantity <= 1000000)
    ),
  add constraint group_order_invitations_decline_reason_check
    check (
      decline_reason is null
      or char_length(btrim(decline_reason)) between 1 and 500
    ),
  add constraint group_order_invitations_no_self
    check (
      invitee_business_id is null
      or invitee_business_id <> inviter_business_id
    ),
  add constraint group_order_invitations_mode_fields_check
    check (
      (
        mode = 'email'
        and invitee_business_id is not null
        and invitee_email is not null
        and token_hash is null
      )
      or (
        mode = 'link'
        and invitee_email is null
        and token_hash is not null
      )
    ),
  add constraint group_order_invitations_response_consistency
    check (
      (
        status = 'pending'
        and accepted_quantity is null
        and decline_reason is null
        and responded_by_user_id is null
        and responded_at is null
        and (mode = 'email' or invitee_business_id is null)
      )
      or (
        status = 'accepted'
        and accepted_quantity is not null
        and decline_reason is null
        and responded_by_user_id is not null
        and responded_at is not null
        and invitee_business_id is not null
      )
      or (
        status = 'declined'
        and accepted_quantity is null
        and responded_by_user_id is not null
        and responded_at is not null
        and invitee_business_id is not null
      )
      or (
        status = 'cancelled'
        and accepted_quantity is null
        and decline_reason is null
        and responded_by_user_id is not null
        and responded_at is not null
      )
    );

create index if not exists group_order_invitations_group_order_id_idx
  on public.group_order_invitations (group_order_id);
create index if not exists group_order_invitations_inviter_business_id_idx
  on public.group_order_invitations (inviter_business_id);
create index if not exists group_order_invitations_invitee_business_id_idx
  on public.group_order_invitations (invitee_business_id);
create index if not exists group_order_invitations_created_at_idx
  on public.group_order_invitations (created_at desc);
create unique index if not exists group_order_invitations_token_hash_unique
  on public.group_order_invitations (token_hash)
  where token_hash is not null;

drop trigger if exists group_order_invitations_set_updated_at
  on public.group_order_invitations;
create trigger group_order_invitations_set_updated_at
  before update on public.group_order_invitations
  for each row execute function public.set_updated_at();

alter table public.group_order_invitations enable row level security;

drop policy if exists "group_order_invitations_select_related"
  on public.group_order_invitations;
create policy "group_order_invitations_select_related"
  on public.group_order_invitations
  for select
  to authenticated
  using (
    invitee_business_id = (select private.current_business_id())
    or inviter_business_id = (select private.current_business_id())
  );

revoke all on table public.group_order_invitations
  from public, anon, authenticated;
grant select (
  id,
  group_order_id,
  inviter_business_id,
  inviter_user_id,
  invitee_business_id,
  mode,
  invitee_email,
  status,
  message,
  accepted_quantity,
  decline_reason,
  responded_by_user_id,
  responded_at,
  expires_at,
  created_at,
  updated_at
) on table public.group_order_invitations to authenticated;
grant all on table public.group_order_invitations to service_role;

-- ------------------------------------------------------------
-- Private cores: callers must be service_role RPCs only.
-- Lock order first, then invitation, to keep lock ordering consistent.
-- ------------------------------------------------------------

create or replace function private.accept_group_order_invitation_core(
  p_invitation_id uuid,
  p_actor_user_id uuid,
  p_expected_mode text,
  p_quantity integer
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_invitation public.group_order_invitations;
  v_order public.group_orders;
  v_actor public.users;
  v_order_id uuid;
  v_product_id uuid;
  v_product_unit text;
  v_item_count integer;
  v_product_count integer;
  v_existing_quantity bigint;
  v_total_quantity bigint;
  v_tier_count integer;
  v_min_available integer;
  v_max_available integer;
  v_tier public.supplier_prices;
  v_supplier_name text;
  v_unit_price integer;
  v_existing_subtotal bigint;
  v_new_subtotal bigint;
  v_total_amount bigint;
  v_recommendation text;
  v_int_max constant bigint := 2147483647;
begin
  if p_invitation_id is null then
    raise exception 'INVITATION_NOT_FOUND' using errcode = 'P0002';
  end if;

  select group_order_id
  into v_order_id
  from public.group_order_invitations
  where id = p_invitation_id;

  if not found then
    raise exception 'INVITATION_NOT_FOUND' using errcode = 'P0002';
  end if;

  select *
  into v_order
  from public.group_orders
  where id = v_order_id
  for update;

  if not found then
    raise exception 'GROUP_ORDER_NOT_FOUND' using errcode = 'P0002';
  end if;

  select *
  into v_invitation
  from public.group_order_invitations
  where id = p_invitation_id
  for update;

  if not found then
    raise exception 'INVITATION_NOT_FOUND' using errcode = 'P0002';
  end if;

  if v_invitation.mode <> p_expected_mode then
    raise exception 'INVITATION_MODE_MISMATCH' using errcode = 'P0001';
  end if;

  if p_actor_user_id is null then
    raise exception 'INVITATION_FORBIDDEN' using errcode = '42501';
  end if;

  select *
  into v_actor
  from public.users
  where id = p_actor_user_id;

  if not found then
    raise exception 'INVITATION_FORBIDDEN' using errcode = '42501';
  end if;

  if p_expected_mode = 'email' then
    if v_actor.business_id <> v_invitation.invitee_business_id then
      raise exception 'INVITATION_FORBIDDEN' using errcode = '42501';
    end if;
  elsif v_actor.business_id = v_invitation.inviter_business_id then
    raise exception 'SELF_INVITATION_FORBIDDEN' using errcode = '42501';
  end if;

  if v_invitation.status <> 'pending' then
    raise exception 'INVITATION_NOT_PENDING' using errcode = 'P0001';
  end if;

  if v_invitation.expires_at <= now() then
    raise exception 'INVITATION_EXPIRED' using errcode = 'P0001';
  end if;

  if v_order.status = 'finalized' then
    raise exception 'ORDER_ALREADY_FINALIZED' using errcode = 'P0001';
  end if;

  if p_quantity is null or p_quantity < 1 or p_quantity > 1000000 then
    raise exception 'INVALID_QUANTITY' using errcode = '22023';
  end if;

  if exists (
    select 1
    from public.group_order_items i
    where i.group_order_id = v_order.id
      and i.business_id = v_actor.business_id
  ) then
    raise exception 'ALREADY_PARTICIPANT' using errcode = 'P0001';
  end if;

  select
    count(*)::integer,
    count(distinct i.product_id)::integer,
    (array_agg(i.product_id))[1],
    coalesce(sum(i.quantity), 0)::bigint
  into v_item_count, v_product_count, v_product_id, v_existing_quantity
  from public.group_order_items i
  where i.group_order_id = v_order.id;

  if v_item_count = 0 then
    raise exception 'GROUP_ORDER_EMPTY' using errcode = 'P0001';
  end if;

  if v_product_count <> 1 then
    raise exception 'GROUP_ORDER_MIXED_PRODUCTS' using errcode = 'P0001';
  end if;

  select p.unit
  into v_product_unit
  from public.products p
  where p.id = v_product_id;

  if not found then
    raise exception 'PRODUCT_NOT_FOUND' using errcode = 'P0002';
  end if;

  v_total_quantity := v_existing_quantity + p_quantity;
  if v_total_quantity > v_int_max then
    raise exception 'ORDER_TOTAL_TOO_LARGE' using errcode = 'P0001';
  end if;

  select
    count(*)::integer,
    min(sp.min_quantity),
    max(sp.max_quantity)
  into v_tier_count, v_min_available, v_max_available
  from public.supplier_prices sp
  where sp.product_id = v_product_id;

  if coalesce(v_tier_count, 0) = 0 then
    raise exception 'PRICE_UNAVAILABLE' using errcode = 'P0001';
  end if;

  select sp.*
  into v_tier
  from public.supplier_prices sp
  where sp.product_id = v_product_id
    and v_total_quantity >= sp.min_quantity
    and v_total_quantity <= sp.max_quantity
  order by sp.unit_price asc, sp.min_quantity asc, sp.supplier_id asc, sp.id asc
  limit 1;

  if not found then
    if v_total_quantity < v_min_available then
      raise exception 'MINIMUM_QUANTITY_NOT_MET' using errcode = 'P0001';
    elsif v_total_quantity > v_max_available then
      raise exception 'SUPPLIER_CONTACT_REQUIRED' using errcode = 'P0001';
    else
      raise exception 'PRICE_UNAVAILABLE' using errcode = 'P0001';
    end if;
  end if;

  v_unit_price := v_tier.unit_price;

  select s.name
  into v_supplier_name
  from public.suppliers s
  where s.id = v_tier.supplier_id;

  if not found then
    raise exception 'SUPPLIER_NOT_FOUND' using errcode = 'P0002';
  end if;

  select coalesce(sum(i.quantity::bigint * v_unit_price::bigint), 0)::bigint
  into v_existing_subtotal
  from public.group_order_items i
  where i.group_order_id = v_order.id;

  v_new_subtotal := p_quantity::bigint * v_unit_price::bigint;
  v_total_amount := v_existing_subtotal + v_new_subtotal;

  if v_new_subtotal > v_int_max or v_total_amount > v_int_max then
    raise exception 'ORDER_TOTAL_TOO_LARGE' using errcode = 'P0001';
  end if;

  v_recommendation := format(
    '%s dipilih karena menawarkan harga terendah Rp%s per %s untuk tier %s-%s %s. Total %s %s menjadi Rp%s.',
    v_supplier_name,
    replace(to_char(v_unit_price, 'FM999,999,999,999'), ',', '.'),
    v_product_unit,
    v_tier.min_quantity,
    v_tier.max_quantity,
    v_product_unit,
    v_total_quantity,
    v_product_unit,
    replace(to_char(v_total_amount, 'FM999,999,999,999'), ',', '.')
  );

  update public.group_orders
  set
    draft_version = v_order.draft_version + 1,
    status = 'pending_approval',
    total_quantity = v_total_quantity::integer,
    total_amount = v_total_amount::integer,
    supplier_id = v_tier.supplier_id,
    recommendation = v_recommendation
  where id = v_order.id
  returning * into v_order;

  update public.group_order_items
  set
    unit_price = v_unit_price,
    subtotal = quantity * v_unit_price
  where group_order_id = v_order.id;

  insert into public.group_order_items (
    group_order_id,
    business_id,
    product_id,
    quantity,
    unit_price,
    subtotal
  )
  values (
    v_order.id,
    v_actor.business_id,
    v_product_id,
    p_quantity,
    v_unit_price,
    v_new_subtotal::integer
  );

  insert into public.approvals (
    group_order_id,
    business_id,
    draft_version,
    status
  )
  select
    v_order.id,
    participants.business_id,
    v_order.draft_version,
    'pending'
  from (
    select distinct i.business_id
    from public.group_order_items i
    where i.group_order_id = v_order.id
  ) participants;

  update public.group_order_invitations
  set
    status = 'accepted',
    accepted_quantity = p_quantity,
    decline_reason = null,
    invitee_business_id = v_actor.business_id,
    responded_by_user_id = p_actor_user_id,
    responded_at = now()
  where id = v_invitation.id
  returning * into v_invitation;

  return jsonb_build_object(
    'invitation', to_jsonb(v_invitation) - 'token_hash',
    'order', to_jsonb(v_order)
  );
end;
$$;

revoke all on function private.accept_group_order_invitation_core(
  uuid, uuid, text, integer
) from public, anon, authenticated;

create or replace function private.decline_group_order_invitation_core(
  p_invitation_id uuid,
  p_actor_user_id uuid,
  p_expected_mode text,
  p_reason text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_invitation public.group_order_invitations;
  v_order public.group_orders;
  v_actor public.users;
  v_order_id uuid;
  v_reason text;
begin
  if p_invitation_id is null then
    raise exception 'INVITATION_NOT_FOUND' using errcode = 'P0002';
  end if;

  select group_order_id
  into v_order_id
  from public.group_order_invitations
  where id = p_invitation_id;

  if not found then
    raise exception 'INVITATION_NOT_FOUND' using errcode = 'P0002';
  end if;

  select *
  into v_order
  from public.group_orders
  where id = v_order_id
  for update;

  if not found then
    raise exception 'GROUP_ORDER_NOT_FOUND' using errcode = 'P0002';
  end if;

  select *
  into v_invitation
  from public.group_order_invitations
  where id = p_invitation_id
  for update;

  if not found then
    raise exception 'INVITATION_NOT_FOUND' using errcode = 'P0002';
  end if;

  if v_invitation.mode <> p_expected_mode then
    raise exception 'INVITATION_MODE_MISMATCH' using errcode = 'P0001';
  end if;

  if p_actor_user_id is null then
    raise exception 'INVITATION_FORBIDDEN' using errcode = '42501';
  end if;

  select *
  into v_actor
  from public.users
  where id = p_actor_user_id;

  if not found then
    raise exception 'INVITATION_FORBIDDEN' using errcode = '42501';
  end if;

  if p_expected_mode = 'email' then
    if v_actor.business_id <> v_invitation.invitee_business_id then
      raise exception 'INVITATION_FORBIDDEN' using errcode = '42501';
    end if;
  elsif v_actor.business_id = v_invitation.inviter_business_id then
    raise exception 'SELF_INVITATION_FORBIDDEN' using errcode = '42501';
  end if;

  if v_invitation.status <> 'pending' then
    raise exception 'INVITATION_NOT_PENDING' using errcode = 'P0001';
  end if;

  if v_invitation.expires_at <= now() then
    raise exception 'INVITATION_EXPIRED' using errcode = 'P0001';
  end if;

  v_reason := nullif(btrim(coalesce(p_reason, '')), '');
  if v_reason is not null and char_length(v_reason) > 500 then
    raise exception 'INVALID_DECLINE_REASON' using errcode = '22023';
  end if;

  update public.group_order_invitations
  set
    status = 'declined',
    accepted_quantity = null,
    decline_reason = v_reason,
    invitee_business_id = v_actor.business_id,
    responded_by_user_id = p_actor_user_id,
    responded_at = now()
  where id = v_invitation.id
  returning * into v_invitation;

  return jsonb_build_object(
    'invitation', to_jsonb(v_invitation) - 'token_hash'
  );
end;
$$;

revoke all on function private.decline_group_order_invitation_core(
  uuid, uuid, text, text
) from public, anon, authenticated;

-- ------------------------------------------------------------
-- Public service_role RPCs
-- ------------------------------------------------------------

create or replace function public.create_group_order_invitation(
  p_order_id uuid,
  p_actor_user_id uuid,
  p_mode text,
  p_invitee_email text,
  p_token_hash text,
  p_message text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.group_orders;
  v_actor public.users;
  v_invitation public.group_order_invitations;
  v_invitee_business_id uuid;
  v_email text;
  v_message text;
  v_token_hash text;
  v_expires_at timestamptz;
begin
  select *
  into v_order
  from public.group_orders
  where id = p_order_id
  for update;

  if not found then
    raise exception 'GROUP_ORDER_NOT_FOUND' using errcode = 'P0002';
  end if;

  if p_actor_user_id is null then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;

  select *
  into v_actor
  from public.users
  where id = p_actor_user_id;

  if not found then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.group_order_items i
    where i.group_order_id = p_order_id
      and i.business_id = v_actor.business_id
  ) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;

  if v_order.status = 'finalized' then
    raise exception 'ORDER_ALREADY_FINALIZED' using errcode = 'P0001';
  end if;

  if p_mode is null or p_mode not in ('email', 'link') then
    raise exception 'INVALID_INVITATION' using errcode = '22023';
  end if;

  v_message := nullif(btrim(coalesce(p_message, '')), '');
  if v_message is not null and char_length(v_message) > 500 then
    raise exception 'INVALID_INVITATION' using errcode = '22023';
  end if;

  v_expires_at := now() + interval '72 hours';

  if p_mode = 'email' then
    v_email := lower(btrim(coalesce(p_invitee_email, '')));
    if
      v_email = ''
      or char_length(v_email) > 254
      or v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
    then
      raise exception 'INVALID_INVITATION' using errcode = '22023';
    end if;

    if p_token_hash is not null and p_token_hash <> '' then
      raise exception 'INVALID_INVITATION' using errcode = '22023';
    end if;

    select u.business_id
    into v_invitee_business_id
    from public.users u
    where lower(btrim(u.email)) = v_email
    order by u.created_at asc, u.id asc
    limit 1;

    if not found then
      raise exception 'EMAIL_NOT_REGISTERED' using errcode = 'P0002';
    end if;

    if v_invitee_business_id = v_actor.business_id then
      raise exception 'SELF_INVITATION' using errcode = 'P0001';
    end if;

    if exists (
      select 1
      from public.group_order_items i
      where i.group_order_id = p_order_id
        and i.business_id = v_invitee_business_id
    ) then
      raise exception 'ALREADY_PARTICIPANT' using errcode = 'P0001';
    end if;

    if exists (
      select 1
      from public.group_order_invitations i
      where i.group_order_id = p_order_id
        and i.mode = 'email'
        and i.status = 'pending'
        and i.invitee_business_id = v_invitee_business_id
        and i.expires_at > now()
    ) then
      raise exception 'INVITATION_ALREADY_PENDING' using errcode = 'P0001';
    end if;

    insert into public.group_order_invitations (
      group_order_id,
      inviter_business_id,
      inviter_user_id,
      invitee_business_id,
      mode,
      invitee_email,
      token_hash,
      status,
      message,
      expires_at
    )
    values (
      p_order_id,
      v_actor.business_id,
      p_actor_user_id,
      v_invitee_business_id,
      'email',
      v_email,
      null,
      'pending',
      v_message,
      v_expires_at
    )
    returning * into v_invitation;
  else
    if p_invitee_email is not null and btrim(p_invitee_email) <> '' then
      raise exception 'INVALID_INVITATION' using errcode = '22023';
    end if;

    v_token_hash := nullif(btrim(coalesce(p_token_hash, '')), '');
    if v_token_hash is null or v_token_hash !~ '^[0-9a-f]{64}$' then
      raise exception 'INVALID_INVITATION' using errcode = '22023';
    end if;

    insert into public.group_order_invitations (
      group_order_id,
      inviter_business_id,
      inviter_user_id,
      invitee_business_id,
      mode,
      invitee_email,
      token_hash,
      status,
      message,
      expires_at
    )
    values (
      p_order_id,
      v_actor.business_id,
      p_actor_user_id,
      null,
      'link',
      null,
      v_token_hash,
      'pending',
      v_message,
      v_expires_at
    )
    returning * into v_invitation;
  end if;

  return jsonb_build_object(
    'invitation', to_jsonb(v_invitation) - 'token_hash'
  );
end;
$$;

revoke all on function public.create_group_order_invitation(
  uuid, uuid, text, text, text, text
) from public, anon, authenticated;
grant execute on function public.create_group_order_invitation(
  uuid, uuid, text, text, text, text
) to service_role;

drop function if exists public.accept_group_order_invitation(
  uuid, uuid, integer, uuid, uuid, integer, integer, text, jsonb
);

create or replace function public.accept_group_order_invitation(
  p_invitation_id uuid,
  p_actor_user_id uuid,
  p_quantity integer
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  return private.accept_group_order_invitation_core(
    p_invitation_id,
    p_actor_user_id,
    'email',
    p_quantity
  );
end;
$$;

revoke all on function public.accept_group_order_invitation(
  uuid, uuid, integer
) from public, anon, authenticated;
grant execute on function public.accept_group_order_invitation(
  uuid, uuid, integer
) to service_role;

create or replace function public.accept_group_order_invitation_by_token(
  p_token_hash text,
  p_actor_user_id uuid,
  p_quantity integer
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_invitation_id uuid;
begin
  if p_token_hash is null or p_token_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'INVITATION_NOT_FOUND' using errcode = 'P0002';
  end if;

  select id
  into v_invitation_id
  from public.group_order_invitations
  where token_hash = p_token_hash
    and mode = 'link';

  if not found then
    raise exception 'INVITATION_NOT_FOUND' using errcode = 'P0002';
  end if;

  return private.accept_group_order_invitation_core(
    v_invitation_id,
    p_actor_user_id,
    'link',
    p_quantity
  );
end;
$$;

revoke all on function public.accept_group_order_invitation_by_token(
  text, uuid, integer
) from public, anon, authenticated;
grant execute on function public.accept_group_order_invitation_by_token(
  text, uuid, integer
) to service_role;

create or replace function public.decline_group_order_invitation(
  p_invitation_id uuid,
  p_actor_user_id uuid,
  p_reason text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  return private.decline_group_order_invitation_core(
    p_invitation_id,
    p_actor_user_id,
    'email',
    p_reason
  );
end;
$$;

revoke all on function public.decline_group_order_invitation(
  uuid, uuid, text
) from public, anon, authenticated;
grant execute on function public.decline_group_order_invitation(
  uuid, uuid, text
) to service_role;

create or replace function public.decline_group_order_invitation_by_token(
  p_token_hash text,
  p_actor_user_id uuid,
  p_reason text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_invitation_id uuid;
begin
  if p_token_hash is null or p_token_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'INVITATION_NOT_FOUND' using errcode = 'P0002';
  end if;

  select id
  into v_invitation_id
  from public.group_order_invitations
  where token_hash = p_token_hash
    and mode = 'link';

  if not found then
    raise exception 'INVITATION_NOT_FOUND' using errcode = 'P0002';
  end if;

  return private.decline_group_order_invitation_core(
    v_invitation_id,
    p_actor_user_id,
    'link',
    p_reason
  );
end;
$$;

revoke all on function public.decline_group_order_invitation_by_token(
  text, uuid, text
) from public, anon, authenticated;
grant execute on function public.decline_group_order_invitation_by_token(
  text, uuid, text
) to service_role;

create or replace function public.cancel_group_order_invitation(
  p_invitation_id uuid,
  p_actor_user_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_invitation public.group_order_invitations;
  v_order public.group_orders;
  v_actor public.users;
  v_order_id uuid;
begin
  if p_invitation_id is null then
    raise exception 'INVITATION_NOT_FOUND' using errcode = 'P0002';
  end if;

  select group_order_id
  into v_order_id
  from public.group_order_invitations
  where id = p_invitation_id;

  if not found then
    raise exception 'INVITATION_NOT_FOUND' using errcode = 'P0002';
  end if;

  select *
  into v_order
  from public.group_orders
  where id = v_order_id
  for update;

  if not found then
    raise exception 'GROUP_ORDER_NOT_FOUND' using errcode = 'P0002';
  end if;

  select *
  into v_invitation
  from public.group_order_invitations
  where id = p_invitation_id
  for update;

  if not found then
    raise exception 'INVITATION_NOT_FOUND' using errcode = 'P0002';
  end if;

  if p_actor_user_id is null then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;

  select *
  into v_actor
  from public.users
  where id = p_actor_user_id;

  if not found then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.group_order_items i
    where i.group_order_id = v_order.id
      and i.business_id = v_actor.business_id
  ) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;

  if v_order.status = 'finalized' then
    raise exception 'ORDER_ALREADY_FINALIZED' using errcode = 'P0001';
  end if;

  if v_invitation.status <> 'pending' then
    raise exception 'INVITATION_NOT_PENDING' using errcode = 'P0001';
  end if;

  if v_invitation.expires_at <= now() then
    raise exception 'INVITATION_EXPIRED' using errcode = 'P0001';
  end if;

  update public.group_order_invitations
  set
    status = 'cancelled',
    accepted_quantity = null,
    decline_reason = null,
    responded_by_user_id = p_actor_user_id,
    responded_at = now()
  where id = v_invitation.id
  returning * into v_invitation;

  return jsonb_build_object(
    'invitation', to_jsonb(v_invitation) - 'token_hash'
  );
end;
$$;

revoke all on function public.cancel_group_order_invitation(
  uuid, uuid
) from public, anon, authenticated;
grant execute on function public.cancel_group_order_invitation(
  uuid, uuid
) to service_role;
