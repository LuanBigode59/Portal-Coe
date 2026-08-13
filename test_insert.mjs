import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

async function test() {
  const { data, error } = await supabase.from('internal_affairs_statements').insert({
    case_id: '12345678-1234-1234-1234-123456789012',
    person_id: '12345678-1234-1234-1234-123456789012',
    scheduled_at: new Date().toISOString(),
    location: 'Teste',
    status: 'Agendado',
    conducted_by: '12345678-1234-1234-1234-123456789012'
  });
  console.log('Error:', error);
}

test();
