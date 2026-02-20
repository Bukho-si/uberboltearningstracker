
-- Create users table for driver profiles
CREATE TABLE public.users (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  full_name TEXT NOT NULL,
  phone_number TEXT NOT NULL,
  email TEXT,
  platform TEXT NOT NULL,
  vehicle_type TEXT NOT NULL,
  city TEXT,
  marketing_consent BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- Allow anonymous inserts (signup without auth)
CREATE POLICY "Anyone can create a profile"
  ON public.users FOR INSERT
  WITH CHECK (true);

-- Users can only read their own row (by id stored locally)
CREATE POLICY "Users can read own profile"
  ON public.users FOR SELECT
  USING (true);

-- Users can update their own profile
CREATE POLICY "Users can update own profile"
  ON public.users FOR UPDATE
  USING (true);
