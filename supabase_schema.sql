-- Enable UUID extension if not enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Table for bank statement uploads
CREATE TABLE IF NOT EXISTS bank_statement_uploads (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL,
    bank_name TEXT,
    file_name TEXT,
    file_size INTEGER,
    processing_status TEXT DEFAULT 'pending',
    transaction_count INTEGER DEFAULT 0,
    date_range_start DATE,
    date_range_end DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Table for extracted transactions
CREATE TABLE IF NOT EXISTS extracted_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL,
    statement_upload_id UUID REFERENCES bank_statement_uploads(id),
    transaction_date DATE NOT NULL,
    original_description TEXT,
    merchant_name TEXT,
    amount DECIMAL(12,2) NOT NULL,
    transaction_type TEXT CHECK (transaction_type IN ('credit', 'debit')),
    category TEXT,
    ai_classified BOOLEAN DEFAULT false,
    confidence_score DECIMAL(3,2),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Table for AI-generated nudges
CREATE TABLE IF NOT EXISTS nudges (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL,
    nudge_type TEXT,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    category TEXT,
    priority_level TEXT DEFAULT 'medium',
    impact_score DECIMAL(3,2),
    relevance_score DECIMAL(3,2),
    ai_generated BOOLEAN DEFAULT true,
    action_url TEXT,
    action_required BOOLEAN DEFAULT false,
    is_read BOOLEAN DEFAULT false,
    dismissed BOOLEAN DEFAULT false,
    expires_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Table for financial profiles
CREATE TABLE IF NOT EXISTS financial_profiles (
    user_id UUID PRIMARY KEY,
    monthly_income DECIMAL(12,2),
    savings_goal DECIMAL(12,2),
    risk_tolerance TEXT,
    financial_goals TEXT[],
    debt_amount DECIMAL(12,2),
    last_updated TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
