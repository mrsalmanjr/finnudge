const { createClient } = require('@supabase/supabase-js')
require('dotenv').config({ path: '.env.local' })

async function testConnection() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  console.log('Testing connection to:', url)

  const supabase = createClient(url, key)

  try {
    const { data, error } = await supabase.from('extracted_transactions').select('*').limit(1)
    if (error) {
      console.error('Connection failed:', error.message)
    } else {
      console.log('Connection successful! Data:', data)
    }
  } catch (err) {
    console.error('Unexpected error:', err)
  }
}

testConnection()
