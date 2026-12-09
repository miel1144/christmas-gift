-- =============================================================================
-- Título opcional de la carta.
--
-- Va en `gifts` (no en `gift_contents`) porque se ve en la vista previa antes de
-- abrir el regalo: lo puede leer cualquiera de la sala, como el color. Sin título,
-- la app sigue mostrando «de <usuario>».
--
-- Compatible con la app anterior: create_gift sigue aceptando la llamada sin
-- p_title. Por eso se aplica antes de desplegar el código nuevo.
-- =============================================================================

alter table public.gifts
  add column if not exists title text
  check (title is null or char_length(title) between 1 and 60);

-- El título, como el resto de metadatos, solo se pone al crear el regalo.
create or replace function public.protect_gift_fields()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  -- open_gift activa este bypass para poder marcar opened_at.
  if coalesce(current_setting('app.bypass_gift_guard', true), '') = 'on' then
    return new;
  end if;
  if auth.uid() is not null and (
       new.workspace_id is distinct from old.workspace_id
    or new.sender_id    is distinct from old.sender_id
    or new.receiver_id  is distinct from old.receiver_id
    or new.is_locked    is distinct from old.is_locked
    or new.title        is distinct from old.title
    or new.opened_at    is distinct from old.opened_at
    or new.created_at   is distinct from old.created_at
  ) then
    raise exception 'Only position and color can be changed';
  end if;
  return new;
end;
$$;

-- create_gift con p_title. Se borra la firma anterior para que no queden dos
-- versiones (PostgREST no sabría cuál elegir).
drop function if exists public.create_gift(uuid, uuid, text, text, text, double precision, double precision);

create or replace function public.create_gift(
  p_workspace_id uuid,
  p_receiver_id  uuid,
  p_message      text,
  p_password     text default null,
  p_color        text default '#ff0000',
  p_position_x   double precision default 0,
  p_position_y   double precision default 0,
  p_title        text default null
)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  new_id uuid;
  locked boolean := p_password is not null and p_password <> '';
  clean_title text := nullif(btrim(p_title), '');
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;
  if not public.is_workspace_member(p_workspace_id) then
    raise exception 'You are not a member of this room';
  end if;
  if not exists (
    select 1 from public.workspace_members
    where workspace_id = p_workspace_id and user_id = p_receiver_id
  ) then
    raise exception 'Receiver is not a member of this room';
  end if;

  insert into public.gifts (workspace_id, sender_id, receiver_id, is_locked, color, position_x, position_y, title)
  values (p_workspace_id, auth.uid(), p_receiver_id, locked, p_color, p_position_x, p_position_y, clean_title)
  returning id into new_id;

  insert into public.gift_contents (gift_id, message, password_hash)
  values (
    new_id,
    p_message,
    case when locked then extensions.crypt(p_password, extensions.gen_salt('bf')) end
  );

  return new_id;
end;
$$;

revoke execute on function public.create_gift(uuid, uuid, text, text, text, double precision, double precision, text) from public, anon;
grant  execute on function public.create_gift(uuid, uuid, text, text, text, double precision, double precision, text) to authenticated;

-- Que PostgREST vea la firma nueva sin esperar.
notify pgrst, 'reload schema';
