'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { AlertTriangle, Brain, TrendingDown, Zap } from 'lucide-react'
import { useRouter } from 'next/navigation'

interface BiasDetectionData {
  detectedBiases: Array<{
    biasType: string
    description: string
    severity: 'low' | 'medium' | 'high'
    confidence: number
    examples: string[]
    impact: string
    recommendation: string
  }>
  overallRiskScore: number
  behavioralPatterns: string[]
}

export default function BiasClient({ initialData }: { initialData: BiasDetectionData | null }) {
  const router = useRouter()

  return (
    <div className="space-y-6 animate-fade-in-up pb-10">
      <div>
        <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
          Bias Detection
        </h1>
        <p className="text-muted-foreground mt-2">
          Identify behavioral finance biases affecting your financial decisions
        </p>
      </div>

      {!initialData ? (
        <Card className="elevated p-12 text-center border-dashed">
          <CardContent className="pt-10 pb-10">
            <Brain className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="font-semibold text-xl mb-2">No Analysis Available Yet</h3>
            <p className="text-muted-foreground mb-6 max-w-sm mx-auto">
              Upload your bank statements in the Analysis Engine to detect behavioral biases in your spending patterns.
            </p>
            <Button onClick={() => router.push('/dashboard/analysis')} className="bg-primary hover:bg-primary/90">
              Go to Analysis Engine
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card className="elevated bg-gradient-to-r from-destructive/5 to-destructive/10 border-destructive/30 backdrop-blur-sm">
            <CardContent className="pt-6 pb-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-widest text-muted-foreground font-bold">Behavioral Risk Score</p>
                  <p className="text-5xl font-black mt-2 text-destructive">{initialData.overallRiskScore}/100</p>
                  <p className="text-sm text-muted-foreground mt-2 font-medium">
                    {initialData.overallRiskScore > 70
                      ? '⚠️ High risk of biased financial decisions'
                      : initialData.overallRiskScore > 40
                      ? '⚠️ Moderate risk of biased decisions'
                      : '✅ Low risk of biased decisions'}
                  </p>
                </div>
                <AlertTriangle className="w-16 h-16 text-destructive opacity-30 animate-pulse" />
              </div>
            </CardContent>
          </Card>

          <div className="space-y-4">
            {initialData.detectedBiases.map((bias, idx) => (
              <Card
                key={idx}
                className={`elevated border-l-4 transition-all hover:translate-x-1 ${
                  bias.severity === 'high'
                    ? 'border-l-destructive'
                    : bias.severity === 'medium'
                    ? 'border-l-yellow-500'
                    : 'border-l-blue-500'
                }`}
              >
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="flex items-center gap-2 text-xl font-bold">
                        {bias.biasType}
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-black uppercase tracking-tighter ${
                            bias.severity === 'high'
                              ? 'bg-destructive/20 text-destructive'
                              : bias.severity === 'medium'
                              ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300'
                              : 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300'
                          }`}
                        >
                          {bias.severity}
                        </span>
                      </CardTitle>
                      <CardDescription className="mt-1 font-medium">
                        AI Confidence: {(bias.confidence * 100).toFixed(0)}%
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <h4 className="font-bold text-xs uppercase tracking-widest text-muted-foreground mb-2">The Pattern</h4>
                      <p className="text-sm leading-relaxed">{bias.description}</p>
                    </div>
                    <div>
                      <h4 className="font-bold text-xs uppercase tracking-widest text-muted-foreground mb-2">Financial Impact</h4>
                      <p className="text-sm leading-relaxed">{bias.impact}</p>
                    </div>
                  </div>

                  {bias.examples.length > 0 && (
                    <div className="bg-muted/30 p-3 rounded-lg border border-border/50">
                      <h4 className="font-bold text-xs uppercase tracking-widest text-muted-foreground mb-2">Detected in Your Data</h4>
                      <ul className="space-y-2">
                        {bias.examples.map((example, i) => (
                          <li key={i} className="text-xs text-muted-foreground flex gap-2">
                            <span className="text-primary font-black">•</span>
                            <span>{example}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="bg-primary/10 border border-primary/20 rounded-lg p-4">
                    <h4 className="font-bold text-sm mb-2 flex items-center gap-2 text-primary">
                      <Zap className="w-4 h-4" />
                      Llama 3.1 Recommendation
                    </h4>
                    <p className="text-sm font-medium leading-relaxed">{bias.recommendation}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card className="elevated">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <TrendingDown className="w-5 h-5 text-primary" />
                Patterns Summary
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3">
                {initialData.behavioralPatterns.map((pattern, idx) => (
                  <li key={idx} className="flex gap-3 text-sm font-medium text-muted-foreground">
                    <span className="text-primary font-black">→</span>
                    <span>{pattern}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Button
            className="w-full bg-gradient-to-r from-primary to-accent hover:opacity-90 transition-opacity"
            onClick={() => router.push('/dashboard/nudges')}
          >
            View AI-Generated Nudges
          </Button>
        </>
      )}
    </div>
  )
}
