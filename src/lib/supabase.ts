import { createClient } from "@supabase/supabase-js";

const supabaseUrl = `https://ezkaljrffvuauqkiumbt.supabase.co`;
const supabaseAnonKey = `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImV6a2FsanJmZnZ1YXVxa2l1bWJ0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzE2MDAzNTQsImV4cCI6MjA4NzE3NjM1NH0.xnwsVK6i8KHHQJcyxC3ub7LjwIadUO_Bke_tXM0haWE`;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
