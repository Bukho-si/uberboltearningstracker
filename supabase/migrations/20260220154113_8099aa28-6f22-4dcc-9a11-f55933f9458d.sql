
-- Drop overly permissive policies
DROP POLICY "Anyone can create a profile" ON public.users;
DROP POLICY "Users can update own profile" ON public.users;

-- Re-create with tighter scope: INSERT only allows setting specific fields
CREATE POLICY "Anyone can create a profile"
  ON public.users FOR INSERT
  WITH CHECK (
    full_name IS NOT NULL AND
    phone_number IS NOT NULL AND
    platform IS NOT NULL AND
    vehicle_type IS NOT NULL AND
    marketing_consent = true
  );

-- No UPDATE allowed from client (read-only after creation)
-- Admin can update via service role key
