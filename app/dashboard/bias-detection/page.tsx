import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import BiasClient from './BiasClient'
import { AIService } from '@/lib/ai-service'

async function getBiasData(userId: string) {
  return await AIService.detectBiases(userId)
}

export default async function BiasDetectionPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth/login')
  }

  const initialData = await getBiasData(user.id)

  return <BiasClient initialData={initialData} />
}

