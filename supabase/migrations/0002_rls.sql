-- Mescid Dedektifi - Satır Düzeyi Güvenlik (RLS)
-- Kural: herkes okur; yalnızca oturum açan kullanıcı içerik üretir; kullanıcı kendi içeriğini yönetir.

alter table profiles enable row level security;
alter table mosques enable row level security;
alter table reviews enable row level security;
alter table suggestions enable row level security;

-- --- profiles ---
drop policy if exists profiles_select on profiles;
create policy profiles_select on profiles
  for select using (true);

drop policy if exists profiles_insert_self on profiles;
create policy profiles_insert_self on profiles
  for insert to authenticated with check (auth.uid() = id);

drop policy if exists profiles_update_self on profiles;
create policy profiles_update_self on profiles
  for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

-- --- mosques ---
drop policy if exists mosques_select on mosques;
create policy mosques_select on mosques
  for select using (true);

drop policy if exists mosques_insert on mosques;
create policy mosques_insert on mosques
  for insert to authenticated with check (created_by = auth.uid());

drop policy if exists mosques_update_own on mosques;
create policy mosques_update_own on mosques
  for update to authenticated using (created_by = auth.uid()) with check (created_by = auth.uid());

-- --- reviews ---
drop policy if exists reviews_select on reviews;
create policy reviews_select on reviews
  for select using (status = 'published' or author_id = auth.uid());

drop policy if exists reviews_insert_self on reviews;
create policy reviews_insert_self on reviews
  for insert to authenticated with check (author_id = auth.uid());

drop policy if exists reviews_update_self on reviews;
create policy reviews_update_self on reviews
  for update to authenticated using (author_id = auth.uid()) with check (author_id = auth.uid());

drop policy if exists reviews_delete_self on reviews;
create policy reviews_delete_self on reviews
  for delete to authenticated using (author_id = auth.uid());

-- --- suggestions ---
drop policy if exists suggestions_select on suggestions;
create policy suggestions_select on suggestions
  for select using (true);

drop policy if exists suggestions_insert_self on suggestions;
create policy suggestions_insert_self on suggestions
  for insert to authenticated with check (author_id = auth.uid());

drop policy if exists suggestions_update_self on suggestions;
create policy suggestions_update_self on suggestions
  for update to authenticated using (author_id = auth.uid()) with check (author_id = auth.uid());

drop policy if exists suggestions_delete_self on suggestions;
create policy suggestions_delete_self on suggestions
  for delete to authenticated using (author_id = auth.uid());
