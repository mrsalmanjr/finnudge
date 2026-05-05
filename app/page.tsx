'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { createClient } from '@/lib/supabase/client'
import { ArrowRight, TrendingUp, Zap, Target, Award } from 'lucide-react'

export default function HomePage() {
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    const checkAuth = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (user) {
        router.push('/dashboard')
      }
    }
    checkAuth()
  }, [router, supabase])

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="border-b border-border">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-xl">
            <Zap className="w-6 h-6 text-primary" />
            FinNudge
          </div>
          <div className="flex items-center gap-4">
            <Link href="/auth/login">
              <Button variant="ghost">Sign In</Button>
            </Link>
            <Link href="/auth/sign-up">
              <Button>Get Started</Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="max-w-6xl mx-auto px-6 py-20 text-center space-y-6">
        <h1 className="text-5xl sm:text-6xl font-bold text-balance">
          Your AI-Powered Financial Behavior Coach
        </h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto text-balance">
          Get personalized nudges that guide you toward better spending habits, smarter savings
          decisions, and sustainable financial goals.
        </p>
        <div className="flex gap-4 justify-center">
          <Link href="/auth/sign-up">
            <Button size="lg" className="gap-2">
              Start Free <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
          <Button size="lg" variant="outline">
            Learn More
          </Button>
        </div>
      </section>

      {/* Features Section */}
      <section className="max-w-6xl mx-auto px-6 py-20">
        <h2 className="text-3xl font-bold text-center mb-16">Why FinNudge?</h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              icon: <Zap className="w-6 h-6" />,
              title: 'AI-Powered Nudges',
              description: 'Intelligent suggestions based on your spending patterns and goals.',
            },
            {
              icon: <TrendingUp className="w-6 h-6" />,
              title: 'Track Progress',
              description: 'Real-time insights into your financial behavior and improvements.',
            },
            {
              icon: <Target className="w-6 h-6" />,
              title: 'Achieve Goals',
              description: 'Break down financial goals into actionable steps you can follow.',
            },
            {
              icon: <Award className="w-6 h-6" />,
              title: 'Gamified Learning',
              description: 'Earn badges and streaks while building better money habits.',
            },
          ].map((feature, index) => (
            <div key={index} className="p-6 border border-border rounded-lg hover:border-primary transition-colors">
              <div className="text-primary mb-4">{feature.icon}</div>
              <h3 className="font-semibold mb-2">{feature.title}</h3>
              <p className="text-sm text-muted-foreground">{feature.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section className="bg-card border-y border-border">
        <div className="max-w-6xl mx-auto px-6 py-20">
          <h2 className="text-3xl font-bold text-center mb-16">How It Works</h2>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                step: '1',
                title: 'Connect Your Data',
                description: 'Log your transactions and set your financial goals.',
              },
              {
                step: '2',
                title: 'Get Smart Nudges',
                description: 'Our AI analyzes your behavior and generates personalized advice.',
              },
              {
                step: '3',
                title: 'Build Habits',
                description: 'Track streaks, earn badges, and celebrate your financial wins.',
              },
            ].map((item, index) => (
              <div key={index} className="text-center space-y-4">
                <div className="w-12 h-12 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-lg font-bold mx-auto">
                  {item.step}
                </div>
                <h3 className="text-xl font-semibold">{item.title}</h3>
                <p className="text-muted-foreground">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="max-w-6xl mx-auto px-6 py-20 text-center space-y-6">
        <h2 className="text-3xl font-bold">Start Your Financial Journey Today</h2>
        <p className="text-muted-foreground">
          Join thousands of users improving their financial health with FinNudge.
        </p>
        <Link href="/auth/sign-up">
          <Button size="lg" className="gap-2">
            Get Started Free <ArrowRight className="w-4 h-4" />
          </Button>
        </Link>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-card">
        <div className="max-w-6xl mx-auto px-6 py-8 text-center text-sm text-muted-foreground">
          <p>© 2025 FinNudge. All rights reserved.</p>
        </div>
      </footer>
    </div>
  )
}
