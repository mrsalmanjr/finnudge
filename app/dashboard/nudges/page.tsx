import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import NudgesClient from './NudgesClient'

export default async function NudgesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth/login')
  }

  // Fetch nudges on the server
  const { data: nudges } = await supabase
    .from('nudges')
    .select('*')
    .eq('user_id', user.id)
    .order('generated_at', { ascending: false })
    .limit(30)

  return (
    <main className="min-h-screen bg-background pb-20">
      {/* Header */}
      <div className="border-b border-border bg-gradient-to-b from-card to-background">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <h1 className="text-4xl font-black bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                Nudge Engine
              </h1>
              <p className="text-muted-foreground font-medium">
                Behavioral interventions designed to optimize your financial habits
              </p>
            </div>
            <Link href="/dashboard">
              <Button variant="outline" className="border-primary/20 hover:bg-primary/5 transition-colors">
                Back to Dashboard
              </Button>
            </Link>
          </div>
        </div>
      </div>

      <NudgesClient initialNudges={nudges || []} userId={user.id} />
    </main>
  )
}
