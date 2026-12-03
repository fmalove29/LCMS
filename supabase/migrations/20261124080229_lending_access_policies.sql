-- Internal tables intentionally deny all direct client access.
-- Guarded SECURITY DEFINER functions in the unexposed private schema retain access.
create policy internal_staff_members_deny on private.staff_members
  for all to authenticated using (false) with check (false);
create policy internal_command_receipts_deny on private.command_receipts
  for all to authenticated using (false) with check (false);
