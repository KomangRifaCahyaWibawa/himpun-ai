-- ------------------------------------------------------------
-- Phase 8: manual UMKM invitations into existing group order drafts
-- ------------------------------------------------------------

create table public.group_order_invitations (
  id uuid primary key default gen_random_uuid(),
  group_order_id uuid not null references public.group_orders (id) on delete cascade,
  inviter_business_id uuid not null references public.businesses (id) on delete restrict,
  inviter_user_id uuid not null references public.users (id) on delete restrict,
  invitee_business_id uuid not null references public.businesses (id) on delete restrict,
  status text not null default 'pending' check (
    status in ('pending', 'accepted', 'declined', 'cancelled')
  ),
  message text check (
    message is null or char_length(btrim(message)) between 1 and 500
  ),
  accepted_quantity integer check (
    accepted_quantity is null
    or (accepted_quantity > 0 and accepted_quantity <= 1000000)
  ),
  responded_by_user_id uuid references public.users (id) on delete restrict,
  responded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint group_order_invitations_no_self check (
    inviter_business_id <> invitee_business_id
  ),
  constraint group_order_invitations_response_consistency check (
    (
      status = 'pending'
      and accepted_quantity is null
      and responded_by_user_id is null
      and responded_at is null
    )
    or (
      status = 'accepted'
      and accepted_quantity is not null
      and responded_by_user_id is not null
      and responded_at is not null
    )
    or (
      status in ('declined', 'cancelled')
      and accepted_quantity is null
      and responded_by_user_id is not null
      and responded_at is not null
    )
  )
);

create index group_order_invitations_group_order_id_idx
  on public.group_order_invitations (group_order_id);
create index group_order_invitations_inviter_business_id_idx
  on public.group_order_invitations (inviter_business_id);
create index group_order_invitations_invitee_business_id_idx
  on public.group_order_invitations (invitee_business_id);
create unique index group_order_invitations_pending_unique
  on public.group_order_invitations (group_order_id, invitee_business_id)
  where status = 'pending';

create trigger group_order_invitations_set_updated_at
  before update on public.group_order_invitations
  for each row execute function public.set_updated_at();

alter table public.group_order_invitations enable row level security;

create policy "group_order_invitations_select_related"
  on public.group_order_invitations
  for select
  to authenticated
  using (
    invitee_business_id = (select private.current_business_id())
    or (select private.is_group_order_participant(group_order_id))
    or (select private.is_admin())
  );

-- Reads are RLS-scoped; all mutations are backend-validated via service_role.
revoke all on table public.group_order_invitations
  from public, anon, authenticated;
grant select on table public.group_order_invitations to authenticated;
grant all on table public.group_order_invitations to service_role;

-- ------------------------------------------------------------
-- Atomic invitation acceptance: add participant, reprice, bump version,
-- and create fresh pending approvals for every participant.
-- ------------------------------------------------------------

create or replace function public.accept_group_order_invitation(
  p_invitation_id uuid,
  p_actor_user_id uuid,
  p_expected_draft_version integer,
  p_supplier_id uuid,
  p_product_id uuid,
  p_total_quantity integer,
  p_total_amount integer,
  p_recommendation text,
  p_items jsonb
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
  v_item jsonb;
  v_count integer;
  v_business_count integer;
  v_unit_price integer;
  v_max_unit_price integer;
  v_sum_quantity bigint;
  v_sum_subtotal bigint;
  v_current_participant_count integer;
  v_invitee_quantity integer;
begin
  select *
  into v_invitation
  from public.group_order_invitations
  where id = p_invitation_id
  for update;

  if not found then
    raise exception 'INVITATION_NOT_FOUND' using errcode = 'P0002';
  end if;

  select *
  into v_order
  from public.group_orders
  where id = v_invitation.group_order_id
  for update;

  if not found then
    raise exception 'GROUP_ORDER_NOT_FOUND' using errcode = 'P0002';
  end if;

  if p_actor_user_id is null then
    raise exception 'INVITATION_FORBIDDEN' using errcode = '42501';
  end if;

  select *
  into v_actor
  from public.users
  where id = p_actor_user_id;

  if not found or v_actor.business_id <> v_invitation.invitee_business_id then
    raise exception 'INVITATION_FORBIDDEN' using errcode = '42501';
  end if;

  if v_invitation.status <> 'pending' then
    raise exception 'INVITATION_NOT_PENDING' using errcode = 'P0001';
  end if;

  if v_order.status = 'finalized' then
    raise exception 'ORDER_ALREADY_FINALIZED' using errcode = 'P0001';
  end if;

  if
    p_expected_draft_version is null
    or p_expected_draft_version <> v_order.draft_version
  then
    raise exception 'INVITATION_STALE_VERSION' using errcode = 'P0001';
  end if;

  if
    p_total_quantity is null
    or p_total_quantity <= 0
    or p_total_amount is null
    or p_total_amount < 0
    or p_items is null
    or jsonb_typeof(p_items) <> 'array'
    or jsonb_array_length(p_items) = 0
  then
    raise exception 'INVALID_INVITATION' using errcode = '22023';
  end if;

  if not exists (select 1 from public.products where id = p_product_id) then
    raise exception 'PRODUCT_NOT_FOUND' using errcode = 'P0002';
  end if;

  if not exists (select 1 from public.suppliers where id = p_supplier_id) then
    raise exception 'SUPPLIER_NOT_FOUND' using errcode = 'P0002';
  end if;

  for v_item in
    select value from jsonb_array_elements(p_items)
  loop
    if jsonb_typeof(v_item) <> 'object' then
      raise exception 'INVALID_INVITATION' using errcode = '22023';
    end if;

    if
      coalesce(v_item ->> 'businessId', '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      or coalesce(v_item ->> 'productId', '') <> p_product_id::text
      or coalesce(v_item ->> 'quantity', '') !~ '^[1-9][0-9]*$'
      or coalesce(v_item ->> 'unitPrice', '') !~ '^(0|[1-9][0-9]*)$'
      or coalesce(v_item ->> 'subtotal', '') !~ '^(0|[1-9][0-9]*)$'
      or (v_item ->> 'quantity')::integer > 1000000
      or (v_item ->> 'subtotal')::integer
        <> (v_item ->> 'quantity')::integer * (v_item ->> 'unitPrice')::integer
    then
      raise exception 'INVALID_INVITATION' using errcode = '22023';
    end if;
  end loop;

  select
    count(*),
    count(distinct item ->> 'businessId'),
    min((item ->> 'unitPrice')::integer),
    max((item ->> 'unitPrice')::integer),
    sum((item ->> 'quantity')::integer),
    sum((item ->> 'subtotal')::integer)
  into
    v_count,
    v_business_count,
    v_unit_price,
    v_max_unit_price,
    v_sum_quantity,
    v_sum_subtotal
  from jsonb_array_elements(p_items) item;

  if
    v_count <> v_business_count
    or v_unit_price <> v_max_unit_price
    or v_sum_quantity <> p_total_quantity
    or v_sum_subtotal <> p_total_amount
  then
    raise exception 'INVALID_INVITATION' using errcode = '22023';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_items) item
    where not exists (
      select 1
      from public.businesses b
      where b.id = (item ->> 'businessId')::uuid
    )
  ) then
    raise exception 'INVALID_INVITATION' using errcode = '22023';
  end if;

  if exists (
    select 1
    from public.group_order_items i
    where i.group_order_id = v_invitation.group_order_id
      and i.business_id = v_invitation.invitee_business_id
  ) then
    raise exception 'ALREADY_PARTICIPANT' using errcode = 'P0001';
  end if;

  select count(distinct i.business_id)
  into v_current_participant_count
  from public.group_order_items i
  where i.group_order_id = v_invitation.group_order_id;

  if v_current_participant_count = 0 then
    raise exception 'GROUP_ORDER_EMPTY' using errcode = 'P0001';
  end if;

  if exists (
    select 1
    from public.group_order_items i
    where i.group_order_id = v_invitation.group_order_id
      and (
        i.product_id <> p_product_id
        or not exists (
          select 1
          from jsonb_array_elements(p_items) item
          where (item ->> 'businessId')::uuid = i.business_id
            and (item ->> 'productId')::uuid = i.product_id
            and (item ->> 'quantity')::integer = i.quantity
        )
      )
  ) then
    raise exception 'INVALID_INVITATION' using errcode = '22023';
  end if;

  if
    v_business_count <> v_current_participant_count + 1
    or not exists (
      select 1
      from jsonb_array_elements(p_items) item
      where (item ->> 'businessId')::uuid = v_invitation.invitee_business_id
    )
  then
    raise exception 'INVALID_INVITATION' using errcode = '22023';
  end if;

  select (item ->> 'quantity')::integer
  into v_invitee_quantity
  from jsonb_array_elements(p_items) item
  where (item ->> 'businessId')::uuid = v_invitation.invitee_business_id
  limit 1;

  if v_invitee_quantity is null or v_invitee_quantity <= 0 then
    raise exception 'INVALID_INVITATION' using errcode = '22023';
  end if;

  update public.group_orders
  set
    draft_version = v_order.draft_version + 1,
    status = 'pending_approval',
    total_quantity = p_total_quantity,
    total_amount = p_total_amount,
    supplier_id = p_supplier_id,
    recommendation = p_recommendation
  where id = v_order.id
  returning * into v_order;

  delete from public.group_order_items
  where group_order_id = v_order.id;

  insert into public.group_order_items (
    group_order_id,
    business_id,
    product_id,
    quantity,
    unit_price,
    subtotal
  )
  select
    v_order.id,
    (item ->> 'businessId')::uuid,
    p_product_id,
    (item ->> 'quantity')::integer,
    (item ->> 'unitPrice')::integer,
    (item ->> 'subtotal')::integer
  from jsonb_array_elements(p_items) item;

  insert into public.approvals (
    group_order_id,
    business_id,
    draft_version,
    status
  )
  select
    v_order.id,
    (item ->> 'businessId')::uuid,
    v_order.draft_version,
    'pending'
  from jsonb_array_elements(p_items) item;

  update public.group_order_invitations
  set
    status = 'accepted',
    accepted_quantity = v_invitee_quantity,
    responded_by_user_id = p_actor_user_id,
    responded_at = now()
  where id = v_invitation.id
  returning * into v_invitation;

  return jsonb_build_object(
    'invitation', to_jsonb(v_invitation),
    'order', to_jsonb(v_order)
  );
end;
$$;

revoke all on function public.accept_group_order_invitation(
  uuid, uuid, integer, uuid, uuid, integer, integer, text, jsonb
) from public, anon, authenticated;
grant execute on function public.accept_group_order_invitation(
  uuid, uuid, integer, uuid, uuid, integer, integer, text, jsonb
) to service_role;
