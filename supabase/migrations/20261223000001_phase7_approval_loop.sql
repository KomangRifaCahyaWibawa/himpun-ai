-- ------------------------------------------------------------
-- Phase 7: versioned human-in-the-loop approval
-- ------------------------------------------------------------

alter table public.group_orders
  add column if not exists draft_version integer not null default 1
  check (draft_version > 0);

alter table public.approvals
  add column if not exists draft_version integer not null default 1
  check (draft_version > 0),
  add column if not exists approver_user_id uuid references public.users (id) on delete restrict;

-- Existing orders are version 1. Backfill identity for historical decisions
-- from the user that belongs to the approving business.
alter table public.approvals disable trigger approvals_set_updated_at;

update public.approvals a
set
  draft_version = go.draft_version,
  approver_user_id = case
    when a.status = 'pending' then null
    else coalesce(
      a.approver_user_id,
      (
        select u.id
        from public.users u
        where u.business_id = a.business_id
        order by (u.role = 'owner') desc, u.created_at, u.id
        limit 1
      )
    )
  end
from public.group_orders go
where go.id = a.group_order_id;

alter table public.approvals enable trigger approvals_set_updated_at;

alter table public.approvals
  drop constraint if exists approvals_unique_business;

alter table public.approvals
  add constraint approvals_unique_business_version
  unique (group_order_id, business_id, draft_version);

alter table public.approvals
  drop constraint if exists approvals_response_consistency;

alter table public.approvals
  add constraint approvals_response_consistency check (
    (
      status = 'pending'
      and responded_at is null
      and rejection_reason is null
      and approver_user_id is null
    )
    or (
      status = 'approved'
      and responded_at is not null
      and rejection_reason is null
      and approver_user_id is not null
    )
    or (
      status = 'rejected'
      and responded_at is not null
      and rejection_reason is not null
      and length(btrim(rejection_reason)) between 1 and 500
      and approver_user_id is not null
    )
  );

create index if not exists approvals_group_order_version_idx
  on public.approvals (group_order_id, draft_version);

-- Only current-version approvals count toward order participation.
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
      join public.group_orders go
        on go.id = a.group_order_id
      where a.group_order_id = order_id
        and a.business_id = (select private.current_business_id())
        and a.draft_version = go.draft_version
    );
$$;

revoke all on function private.is_group_order_participant(uuid) from public;
grant execute on function private.is_group_order_participant(uuid) to authenticated;

-- ------------------------------------------------------------
-- Atomic participant response (approve / reject)
-- ------------------------------------------------------------

create or replace function public.respond_to_approval(
  p_approval_id uuid,
  p_approver_user_id uuid,
  p_decision text,
  p_rejection_reason text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_approval public.approvals;
  v_order public.group_orders;
  v_user public.users;
  v_rejection_reason text;
  v_pending_count integer;
  v_approved_count integer;
  v_rejected_count integer;
  v_approval_count integer;
  v_participant_count integer;
  v_next_status text;
begin
  if p_decision not in ('approved', 'rejected') then
    raise exception 'INVALID_APPROVAL_DECISION' using errcode = '22023';
  end if;

  v_rejection_reason := nullif(btrim(coalesce(p_rejection_reason, '')), '');
  if p_decision = 'rejected' then
    if v_rejection_reason is null or char_length(v_rejection_reason) > 500 then
      raise exception 'INVALID_REJECTION_REASON' using errcode = '22023';
    end if;
  else
    v_rejection_reason := null;
  end if;

  select *
  into v_approval
  from public.approvals
  where id = p_approval_id
  for update;

  if not found then
    raise exception 'APPROVAL_NOT_FOUND' using errcode = 'P0002';
  end if;

  select *
  into v_order
  from public.group_orders
  where id = v_approval.group_order_id
  for update;

  if not found then
    raise exception 'GROUP_ORDER_NOT_FOUND' using errcode = 'P0002';
  end if;

  select *
  into v_user
  from public.users
  where id = p_approver_user_id;

  if not found or v_user.business_id <> v_approval.business_id then
    raise exception 'APPROVAL_FORBIDDEN' using errcode = '42501';
  end if;

  if v_approval.draft_version <> v_order.draft_version then
    raise exception 'APPROVAL_STALE_VERSION' using errcode = 'P0001';
  end if;

  if v_order.status <> 'pending_approval' then
    raise exception 'ORDER_NOT_PENDING' using errcode = 'P0001';
  end if;

  if v_approval.status <> 'pending' then
    raise exception 'APPROVAL_ALREADY_RESPONDED' using errcode = 'P0001';
  end if;

  if not exists (
    select 1
    from public.group_order_items goi
    where goi.group_order_id = v_order.id
      and goi.business_id = v_approval.business_id
  ) then
    raise exception 'APPROVAL_STALE_VERSION' using errcode = 'P0001';
  end if;

  update public.approvals
  set
    status = p_decision,
    rejection_reason = v_rejection_reason,
    responded_at = now(),
    approver_user_id = p_approver_user_id
  where id = v_approval.id
  returning * into v_approval;

  select
    count(*),
    count(*) filter (where a.status = 'pending'),
    count(*) filter (where a.status = 'approved'),
    count(*) filter (where a.status = 'rejected')
  into
    v_approval_count,
    v_pending_count,
    v_approved_count,
    v_rejected_count
  from public.approvals a
  where a.group_order_id = v_order.id
    and a.draft_version = v_order.draft_version;

  select count(distinct i.business_id)
  into v_participant_count
  from public.group_order_items i
  where i.group_order_id = v_order.id;

  if v_rejected_count > 0 then
    v_next_status := 'rejected';
  elsif
    v_participant_count > 0
    and v_approval_count = v_participant_count
    and v_pending_count = 0
    and v_approved_count = v_participant_count
    and not exists (
      select 1
      from public.group_order_items i
      where i.group_order_id = v_order.id
        and not exists (
          select 1
          from public.approvals a
          where a.group_order_id = v_order.id
            and a.draft_version = v_order.draft_version
            and a.business_id = i.business_id
            and a.status = 'approved'
        )
    )
  then
    v_next_status := 'approved';
  else
    v_next_status := 'pending_approval';
  end if;

  update public.group_orders
  set status = v_next_status
  where id = v_order.id
  returning * into v_order;

  return jsonb_build_object(
    'approval', to_jsonb(v_approval),
    'groupOrderStatus', v_order.status,
    'draftVersion', v_order.draft_version
  );
end;
$$;

revoke all on function public.respond_to_approval(uuid, uuid, text, text)
  from public, anon, authenticated;
grant execute on function public.respond_to_approval(uuid, uuid, text, text)
  to service_role;

-- ------------------------------------------------------------
-- Atomic draft revision: new version, fresh approvals, old rows kept
-- ------------------------------------------------------------

create or replace function public.revise_group_order(
  p_order_id uuid,
  p_actor_user_id uuid,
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
  v_order public.group_orders;
  v_actor public.users;
  v_item jsonb;
  v_count integer;
  v_business_count integer;
  v_unit_price integer;
  v_max_unit_price integer;
  v_sum_quantity bigint;
  v_sum_subtotal bigint;
begin
  select *
  into v_order
  from public.group_orders
  where id = p_order_id
  for update;

  if not found then
    raise exception 'GROUP_ORDER_NOT_FOUND' using errcode = 'P0002';
  end if;

  select *
  into v_actor
  from public.users
  where id = p_actor_user_id;

  if not found then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;

  if
    v_actor.role <> 'admin'
    and not exists (
      select 1
      from public.group_order_items i
      where i.group_order_id = p_order_id
        and i.business_id = v_actor.business_id
    )
  then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;

  if v_order.status = 'finalized' then
    raise exception 'ORDER_ALREADY_FINALIZED' using errcode = 'P0001';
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
    raise exception 'INVALID_REVISION' using errcode = '22023';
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
      raise exception 'INVALID_REVISION' using errcode = '22023';
    end if;

    if
      coalesce(v_item ->> 'businessId', '') = ''
      or coalesce(v_item ->> 'productId', '') <> p_product_id::text
      or coalesce(v_item ->> 'quantity', '') !~ '^[1-9][0-9]*$'
      or coalesce(v_item ->> 'unitPrice', '') !~ '^(0|[1-9][0-9]*)$'
      or coalesce(v_item ->> 'subtotal', '') !~ '^(0|[1-9][0-9]*)$'
      or (v_item ->> 'quantity')::integer > 1000000
      or (v_item ->> 'subtotal')::integer
        <> (v_item ->> 'quantity')::integer * (v_item ->> 'unitPrice')::integer
    then
      raise exception 'INVALID_REVISION' using errcode = '22023';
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
    raise exception 'INVALID_REVISION' using errcode = '22023';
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
    raise exception 'INVALID_REVISION' using errcode = '22023';
  end if;

  update public.group_orders
  set
    draft_version = v_order.draft_version + 1,
    status = 'pending_approval',
    total_quantity = p_total_quantity,
    total_amount = p_total_amount,
    supplier_id = p_supplier_id,
    recommendation = p_recommendation
  where id = p_order_id
  returning * into v_order;

  delete from public.group_order_items
  where group_order_id = p_order_id;

  insert into public.group_order_items (
    group_order_id,
    business_id,
    product_id,
    quantity,
    unit_price,
    subtotal
  )
  select
    p_order_id,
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
    p_order_id,
    (item ->> 'businessId')::uuid,
    v_order.draft_version,
    'pending'
  from jsonb_array_elements(p_items) item;

  return to_jsonb(v_order);
end;
$$;

revoke all on function public.revise_group_order(
  uuid, uuid, uuid, uuid, integer, integer, text, jsonb
) from public, anon, authenticated;
grant execute on function public.revise_group_order(
  uuid, uuid, uuid, uuid, integer, integer, text, jsonb
) to service_role;

-- ------------------------------------------------------------
-- Finalization revalidates only the latest draft version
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
  v_participant_count integer;
  v_approval_count integer;
  v_approved_count integer;
begin
  select *
  into v_order
  from public.group_orders
  where id = order_id
  for update;

  if not found then
    raise exception 'GROUP_ORDER_NOT_FOUND' using errcode = 'P0002';
  end if;

  if v_order.status = 'finalized' then
    raise exception 'GROUP_ORDER_ALREADY_FINALIZED' using errcode = 'P0001';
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

  select count(distinct i.business_id)
  into v_participant_count
  from public.group_order_items i
  where i.group_order_id = order_id;

  select
    count(*),
    count(*) filter (where a.status = 'approved')
  into v_approval_count, v_approved_count
  from public.approvals a
  where a.group_order_id = order_id
    and a.draft_version = v_order.draft_version;

  if
    v_participant_count = 0
    or v_approval_count <> v_participant_count
    or v_approved_count <> v_participant_count
    or exists (
      select 1
      from public.group_order_items i
      where i.group_order_id = order_id
        and not exists (
          select 1
          from public.approvals a
          where a.group_order_id = order_id
            and a.draft_version = v_order.draft_version
            and a.business_id = i.business_id
            and a.status = 'approved'
        )
    )
  then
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
