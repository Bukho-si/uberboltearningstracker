
-- Add status column
ALTER TABLE public.partnership_enquiries ADD COLUMN status TEXT NOT NULL DEFAULT 'new';

-- Allow anyone to read enquiries (admin view - no auth yet)
CREATE POLICY "Anyone can read enquiries" ON public.partnership_enquiries FOR SELECT USING (true);

-- Allow anyone to update enquiries (admin view - no auth yet)
CREATE POLICY "Anyone can update enquiries" ON public.partnership_enquiries FOR UPDATE USING (true);
