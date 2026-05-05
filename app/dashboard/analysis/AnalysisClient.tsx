'use client'

import { useState, useCallback } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { 
  Upload, 
  FileText, 
  AlertCircle, 
  Zap, 
  FileSpreadsheet, 
  CheckCircle2, 
  Loader2, 
  TrendingUp, 
  TrendingDown, 
  ArrowUpRight 
} from 'lucide-react'
import Link from 'next/link'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'

interface AnalysisData {
  period: string
  totalSpending: number
  spendingByCategory: Record<string, number>
  recurringTransactions: Array<{
    merchant: string
    amount: number
    frequency: string
  }>
  anomalies: Array<{
    type: string
    description: string
    severity: string
  }>
  insights: string[]
}

export default function AnalysisClient({ initialData }: { initialData: AnalysisData | null }) {
  const [analysisData, setAnalysisData] = useState<AnalysisData | null>(initialData)
  const [isUploading, setIsUploading] = useState(false)
  const [dragActive, setDragActive] = useState(false)
  const router = useRouter()

  const handleUpload = async (file: File) => {
    if (!file) return

    const isPDF = file.type === 'application/pdf' || file.name.endsWith('.pdf')
    const isCSV = file.type === 'text/csv' || file.name.endsWith('.csv')

    if (!isPDF && !isCSV) {
      toast.error('Unsupported file format. Please upload a PDF or CSV.')
      return
    }

    setIsUploading(true)
    const toastId = toast.loading(`Uploading ${file.name}...`)

    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('bankName', 'auto')

      const response = await fetch('/api/bank-statements/upload', {
        method: 'POST',
        body: formData,
      })

      const result = await response.json()

      if (!response.ok) {
        if (result.suggestion === 'csv_fallback') {
          toast.error('PDF parsing failed. Try uploading a CSV version of your statement.', { id: toastId })
        } else {
          throw new Error(result.error || 'Failed to process file')
        }
        return
      }

      toast.success('Analysis complete!', { id: toastId })
      
      if (result.analysis) {
        setAnalysisData(result.analysis)
        router.refresh() // Trigger RSC refresh to update other components like sidebar/header
      } else {
        toast.error('Statement processed but analysis could not be generated.', { id: toastId })
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'An error occurred', { id: toastId })
    } finally {
      setIsUploading(false)
    }
  }

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true)
    } else if (e.type === 'dragleave') {
      setDragActive(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleUpload(e.dataTransfer.files[0])
    }
  }

  return (
    <div className="space-y-6 animate-fade-in-up pb-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-5xl font-black bg-gradient-to-br from-primary via-accent to-primary bg-clip-text text-transparent tracking-tighter">
            Intelligence Hub
          </h1>
          <p className="text-muted-foreground mt-2 font-medium">
            Upload statements to unlock behavioral insights and automated tracking
          </p>
        </div>
        <div className="flex gap-2">
          <a href="/sample_transactions.csv" download>
            <Button variant="outline" className="rounded-full px-6 border-primary/20 hover:bg-primary/5">
              Sample CSV
            </Button>
          </a>
          <Button className="rounded-full px-6 shadow-lg shadow-primary/20">
            Guide
          </Button>
        </div>
      </div>

      <div 
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        className={`relative group transition-all duration-500 rounded-3xl overflow-hidden border-2 border-dashed ${
          dragActive ? 'border-primary bg-primary/5 scale-[1.01]' : 'border-border hover:border-primary/50'
        } ${isUploading ? 'pointer-events-none opacity-80' : ''}`}
      >
        <div className="p-12 text-center relative z-10">
          <div className="bg-gradient-to-br from-primary/10 to-accent/10 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-500 shadow-inner">
            {isUploading ? (
              <Loader2 className="w-12 h-12 text-primary animate-spin" />
            ) : dragActive ? (
              <CheckCircle2 className="w-12 h-12 text-primary animate-bounce" />
            ) : (
              <Upload className="w-12 h-12 text-primary" />
            )}
          </div>
          
          <h2 className="text-2xl font-bold text-foreground mb-2">
            {isUploading ? 'Processing Statement...' : dragActive ? 'Drop to Analysis' : 'Drop your statement here'}
          </h2>
          <p className="text-muted-foreground max-w-sm mx-auto mb-8">
            Supports HDFC, ICICI, SBI PDF statements or standard CSV transaction files
          </p>

          <div className="flex items-center justify-center gap-4">
            <div className="relative">
              <Button asChild variant="secondary" className="rounded-xl px-8 font-semibold cursor-pointer">
                <label htmlFor="file-upload">
                  Select File
                </label>
              </Button>
              <Input
                id="file-upload"
                type="file"
                accept=".pdf,.csv"
                onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0])}
                disabled={isUploading}
                className="hidden"
              />
            </div>
            <div className="flex gap-2">
              <div className="flex items-center gap-1.5 px-3 py-1.5 bg-muted rounded-lg text-[10px] font-bold uppercase tracking-widest text-muted-foreground border border-border/50">
                <FileText className="w-3 h-3" /> PDF
              </div>
              <div className="flex items-center gap-1.5 px-3 py-1.5 bg-muted rounded-lg text-[10px] font-bold uppercase tracking-widest text-muted-foreground border border-border/50">
                <FileSpreadsheet className="w-3 h-3" /> CSV
              </div>
            </div>
          </div>
        </div>

        {/* Ambient background glows */}
        <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-tr from-primary/5 via-transparent to-accent/5 -z-0" />
      </div>

      {analysisData && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
          <div className="lg:col-span-8 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                { label: 'Analysis Period', value: analysisData.period, icon: Zap },
                { label: 'Total Volume', value: `₹${analysisData.totalSpending.toLocaleString()}`, icon: TrendingUp },
                { label: 'Categories', value: Object.keys(analysisData.spendingByCategory).length, icon: FileSpreadsheet },
              ].map((stat, i) => (
                <Card key={i} className="elevated overflow-hidden border-none bg-card/50 backdrop-blur-sm">
                  <CardContent className="p-6 relative">
                    <stat.icon className="absolute -right-4 -bottom-4 w-24 h-24 text-primary/5 rotate-12" />
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground mb-1">
                      {stat.label}
                    </p>
                    <p className="text-3xl font-black text-foreground">
                      {stat.value}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>

            <Card className="elevated border-none bg-card/50 backdrop-blur-sm">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-xl font-bold flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-primary" />
                  Allocation Analysis
                </CardTitle>
                <div className="text-[10px] font-bold text-muted-foreground bg-muted px-2 py-1 rounded">LIVE DATA</div>
              </CardHeader>
              <CardContent className="space-y-6">
                {Object.entries(analysisData.spendingByCategory)
                  .sort((a, b) => b[1] - a[1])
                  .map(([category, amount]) => (
                    <div key={category} className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-bold capitalize text-foreground/80">{category}</span>
                        <span className="font-black text-primary">₹{amount.toLocaleString()}</span>
                      </div>
                      <div className="w-full bg-muted/50 rounded-full h-3 overflow-hidden p-0.5 border border-border/30">
                        <div
                          className="bg-gradient-to-r from-primary to-accent h-full rounded-full transition-all duration-1000 shadow-lg shadow-primary/20"
                          style={{
                            width: `${Math.min(100, (amount / analysisData.totalSpending) * 100)}%`,
                          }}
                        ></div>
                      </div>
                    </div>
                  )
                )}
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-4 space-y-6">
            <Card className="elevated border-none bg-yellow-500/5 backdrop-blur-sm border-l-4 border-l-yellow-500">
              <CardHeader>
                <CardTitle className="text-lg font-bold flex items-center gap-2 text-yellow-600 dark:text-yellow-400">
                  <AlertCircle className="w-5 h-5" />
                  Behavioral Anomalies
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {analysisData.anomalies.map((anomaly, idx) => (
                  <div key={idx} className="p-4 bg-background/50 rounded-2xl border border-yellow-500/10 shadow-sm">
                    <p className="font-black text-[10px] uppercase tracking-widest text-yellow-600 mb-1">{anomaly.type}</p>
                    <p className="text-sm text-muted-foreground leading-relaxed font-medium">{anomaly.description}</p>
                  </div>
                ))}
                {analysisData.anomalies.length === 0 && (
                  <p className="text-center text-muted-foreground text-sm py-4">Pristine spending habits detected.</p>
                )}
              </CardContent>
            </Card>

            <Card className="elevated border-none bg-primary/5 backdrop-blur-sm border-l-4 border-l-primary">
              <CardHeader>
                <CardTitle className="text-lg font-bold text-primary flex items-center gap-2">
                  <Zap className="w-5 h-5" />
                  AI Intelligence
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-4">
                  {analysisData.insights.map((insight, idx) => (
                    <li key={idx} className="flex gap-4 group">
                      <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5 group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                        <span className="text-[10px] font-black">{idx + 1}</span>
                      </div>
                      <p className="text-sm leading-relaxed text-muted-foreground font-medium group-hover:text-foreground transition-colors">
                        {insight}
                      </p>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Link href="/dashboard/bias-detection">
          <Button variant="outline" className="w-full h-16 rounded-2xl border-primary/20 hover:bg-primary/5 text-lg font-bold flex items-center gap-3 transition-all hover:scale-[1.02]">
            <Zap className="w-5 h-5 text-accent" />
            Behavioral Bias Report
          </Button>
        </Link>
        <Link href="/dashboard">
          <Button className="w-full h-16 rounded-2xl bg-gradient-to-r from-primary via-accent to-primary text-lg font-bold shadow-xl shadow-primary/20 transition-all hover:scale-[1.02]">
            Return to Dashboard
          </Button>
        </Link>
      </div>
    </div>
  )
}
