import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { PDFParse } from 'pdf-parse'
import { generateObject } from 'ai'
import { nvidiaModel } from '@/lib/ai'
import { z } from 'zod'
import { AIService } from '@/lib/ai-service'

export async function POST(request: NextRequest) {
  console.log('[Upload API] Received POST request')
  const TransactionSchema = z.object({
    date: z.string(),
    description: z.string(),
    amount: z.number(),
    type: z.enum(['credit', 'debit']),
    merchant: z.string(),
    category: z.string(),
  })

  const BankStatementSchema = z.object({
    bankName: z.string(),
    period: z.string(),
    transactions: z.array(TransactionSchema),
  })

  try {
    const supabase = await createClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      console.log('[Upload API] Unauthorized request')
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const formData = await request.formData()
    const file = formData.get('file') as File
    const bankName = (formData.get('bankName') as string) || 'auto'

    if (!file) {
      console.log('[Upload API] No file provided')
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 })
    }

    console.log(`[Upload API] Processing file: ${file.name} (${file.size} bytes, type: ${file.type})`)

    let extractedText = ''
    const fileType = file.type || (file.name.endsWith('.csv') ? 'text/csv' : 'application/pdf')

    if (fileType === 'application/pdf') {
      console.log('[Upload API] Parsing PDF...')
      const arrayBuffer = await file.arrayBuffer()
      const uint8Array = new Uint8Array(arrayBuffer)
      
      try {
        const parser = new PDFParse(uint8Array)
        extractedText = await parser.getText()
        console.log(`[Upload API] PDF parsed successfully, extracted ${extractedText.length} characters`)
      } catch (pdfError) {
        console.error('[Upload API] PDF parsing error:', pdfError)
        return NextResponse.json({ 
          error: 'Failed to parse PDF structure. Please try uploading a CSV instead.',
          suggestion: 'csv_fallback'
        }, { status: 422 })
      }
    } else if (fileType === 'text/csv' || file.name.endsWith('.csv')) {
      console.log('[Upload API] Parsing CSV...')
      extractedText = await file.text()
      console.log(`[Upload API] CSV read successfully, extracted ${extractedText.length} characters`)
    } else {
      console.log('[Upload API] Unsupported file type:', fileType)
      return NextResponse.json(
        { error: 'Unsupported file type. Please upload a PDF or CSV.' },
        { status: 400 }
      )
    }

    if (!extractedText || extractedText.trim().length < 10) {
      console.log('[Upload API] Extraction resulted in too little text')
      return NextResponse.json({ error: 'Could not extract any content from the file' }, { status: 400 })
    }

    console.log('[Upload API] Starting AI transaction extraction...')
    const { object: parsedData } = await generateObject({
      model: nvidiaModel,
      schema: BankStatementSchema,
      prompt: `You are a financial data expert. Extract all financial transactions from the provided ${fileType} content.
      
      Content Type: ${fileType}
      Source Bank: ${bankName}
      
      Instructions:
      1. If the input is CSV, identify columns for Date, Description, and Amount.
      2. Dates MUST be formatted as YYYY-MM-DD.
      3. Amounts must be positive numbers.
      4. Classify each as 'credit' (income/inflow) or 'debit' (expense/outflow).
      5. Categorize based on common spending patterns.
      
      Input Text:
      ${extractedText.substring(0, 100000)}`,
    })

    console.log(`[Upload API] AI extracted ${parsedData.transactions.length} transactions`)

    // Store bank statement upload record
    const { data: uploadRecord, error: uploadError } = await supabase
      .from('bank_statement_uploads')
      .insert({
        user_id: user.id,
        bank_name: parsedData.bankName || bankName,
        file_name: file.name,
        file_size: file.size,
        processing_status: 'completed',
        transaction_count: parsedData.transactions.length,
        date_range_start: parsedData.transactions[0]?.date || null,
        date_range_end: parsedData.transactions[parsedData.transactions.length - 1]?.date || null,
      })
      .select()
      .single()

    if (uploadError) {
      console.error('[Upload API] Error storing upload record:', uploadError)
      throw uploadError
    }

    // Insert extracted transactions
    const transactionsToInsert = parsedData.transactions.map((tx) => ({
      user_id: user.id,
      statement_upload_id: uploadRecord.id,
      original_description: tx.description,
      merchant_name: tx.merchant,
      amount: tx.amount,
      transaction_date: tx.date,
      transaction_type: tx.type,
      category: tx.category,
      ai_classified: true,
      confidence_score: 0.95,
    }))

    const { error: transactionError } = await supabase
      .from('extracted_transactions')
      .insert(transactionsToInsert)

    if (transactionError) {
      console.error('[Upload API] Error storing transactions:', transactionError)
      throw transactionError
    }

    console.log('[Upload API] Generating comprehensive behavioral analysis...')
    let analysis = null
    try {
      analysis = await AIService.generateComprehensiveAnalysis(user.id, transactionsToInsert)
      console.log('[Upload API] Analysis generated successfully')
    } catch (aiError) {
      console.error('[Upload API] Analysis generation error:', aiError)
    }

    console.log('[Upload API] Request complete, returning success')
    return NextResponse.json({
      success: true,
      uploadId: uploadRecord.id,
      transactionCount: parsedData.transactions.length,
      bankName: parsedData.bankName,
      analysis,
      message: 'Bank statement processed and analysis generated'
    })
  } catch (error) {
    console.error('[Upload API] General processing error:', error)
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : 'An unexpected error occurred while processing your statement',
      },
      { status: 500 }
    )
  }
}

