export type Problem = {
  status?: number
  title?: string
  detail?: string
  code?: string
  violations?: string[]
  errors?: Record<string, string>
}

const FALLBACK_MESSAGE = 'Não foi possível concluir a operação. Tente novamente.'

function isProblem(error: unknown): error is Problem {
  return Boolean(error) && typeof error === 'object'
}

export function problemMessage(error: unknown): string {
  if (isProblem(error)) {
    if (error.violations?.length) {
      return error.violations.join(' ')
    }
    if (typeof error.detail === 'string') {
      return error.detail
    }
  }
  return FALLBACK_MESSAGE
}

export function problemFieldErrors(error: unknown): Record<string, string> {
  return isProblem(error) && error.errors ? error.errors : {}
}

export class ProblemError extends Error {
  readonly problem: Problem

  constructor(problem: unknown) {
    super(problemMessage(problem))
    this.name = 'ProblemError'
    this.problem = isProblem(problem) ? problem : {}
  }
}

export function unwrap<T>(result: { data?: T; error?: unknown }): T {
  if (result.error !== undefined || result.data === undefined) {
    throw new ProblemError(result.error)
  }
  return result.data
}
