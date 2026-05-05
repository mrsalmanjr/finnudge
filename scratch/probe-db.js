import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

async function probe() {
  const tables = [
    'bank_statement_uploads',
    'extracted_transactions',
    'nudges',
    'financial_profiles'
  ];

  for (const table of tables) {
    console.log(`\n--- Probing table: ${table} ---`);
    const { data, error } = await supabase.from(table).select('*').limit(1);
    if (error) {
      console.error(`Error probing ${table}:`, error.message);
    } else {
      console.log(`Success! Columns in ${table}:`, data[0] ? Object.keys(data[0]) : 'Table is empty');
      
      // If empty, try to get column names via an insert that fails (hacky but works)
      if (!data[0]) {
         const { error: insertError } = await supabase.from(table).insert({});
         console.log(`Insert probe error (to see columns):`, insertError?.message);
      }
    }
  }
}

probe();
