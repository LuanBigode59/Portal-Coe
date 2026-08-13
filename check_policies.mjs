import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.log("Missing Supabase config!");
  process.exit(1);
}

console.log("Checking RLS policies...");
// We can't query pg_policies directly from the anon client.
// So let's create a SQL script to run instead.
