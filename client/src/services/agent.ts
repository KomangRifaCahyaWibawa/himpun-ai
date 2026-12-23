import { apiRequest, ApiError } from './api.js'
import type { AgentRunResponse } from '../types'

export interface RunAgentInput {
  instruction: string
}

export async function runAgent(input: RunAgentInput): Promise<AgentRunResponse> {
  return apiRequest<AgentRunResponse>('/api/agent/run', {
    method: 'POST',
    body: input,
    auth: true,
  })
}

export function getErrorMessage(error: unknown, fallback = 'Terjadi kesalahan saat menjalankan Agent.'): string {
  if (error instanceof ApiError) return error.message || fallback
  if (error instanceof Error && error.message) return error.message
  return fallback
}