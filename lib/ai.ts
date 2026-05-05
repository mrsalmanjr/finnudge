import { createOpenAI } from '@ai-sdk/openai'
import { createGoogleGenerativeAI } from '@ai-sdk/google'

// Configure NVIDIA NIM provider
const isNvidiaKey = process.env.OPENAI_API_KEY?.startsWith('nvapi-')

// Configure AI provider (NVIDIA NIM or OpenAI)
export const nvidia = createOpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: isNvidiaKey ? 'https://integrate.api.nvidia.com/v1' : undefined,
})

// Configure Google provider
export const google = createGoogleGenerativeAI({
  apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
})

// Recommended models
export const nvidiaModel = isNvidiaKey 
  ? nvidia('meta/llama-3.1-70b-instruct')
  : (process.env.OPENAI_API_KEY ? nvidia('gpt-4o-mini') : google('gemini-1.5-pro'))

export const nvidiaFastModel = isNvidiaKey 
  ? nvidia('meta/llama-3.1-8b-instruct')
  : (process.env.OPENAI_API_KEY ? nvidia('gpt-4o-mini') : google('gemini-1.5-flash'))
