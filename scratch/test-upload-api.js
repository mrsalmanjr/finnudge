import fetch from 'node-fetch';
import fs from 'fs';
import FormData from 'form-data';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

async function testUpload() {
  const url = 'http://localhost:3000/api/bank-statements/upload';
  const filePath = 'public/sample_transactions.csv';
  
  console.log(`Starting synthetic upload test to ${url}...`);
  
  const form = new FormData();
  form.append('file', fs.createReadStream(filePath));
  form.append('bankName', 'test-bank');

  try {
    const response = await fetch(url, {
      method: 'POST',
      body: form,
      headers: {
        // We need a session cookie if auth is required
        // But for testing, let's see if it gets past the initial checks
      }
    });

    const result = await response.json();
    console.log('Status:', response.status);
    console.log('Result:', JSON.stringify(result, null, 2));
  } catch (error) {
    console.error('Upload test failed:', error);
  }
}

testUpload();
