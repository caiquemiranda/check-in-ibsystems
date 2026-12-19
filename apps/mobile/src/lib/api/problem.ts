export type Problem = {
  status?: number
  title?: string
  detail?: string
  code?: string
  violations?: string[]
}

const FALLBACK_MESSAGE = 'Não foi possível concluir a operação. Tente novamente.'

export function problemMessage(error: unknown): string {
  if (error && typeof error === 'object' && 'detail' in error && typeof error.detail === 'string') {
    return error.detail
  }
  return FALLBACK_MESSAGE
}
