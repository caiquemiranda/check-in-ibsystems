const REFRESH_TOKEN_KEY = 'checkin.refreshToken'

export type Session = {
  accessToken: string
  refreshToken: string
  expiresAt: number
}

type Listener = (session: Session | null) => void

export type TokenResponse = {
  accessToken: string
  refreshToken: string
  expiresIn: number
}

export class SessionStore {
  private session: Session | null = null
  private readonly listeners = new Set<Listener>()
  private readonly storage: Storage
  private readonly now: () => number

  constructor(storage: Storage, now: () => number = Date.now) {
    this.storage = storage
    this.now = now
  }

  get current(): Session | null {
    return this.session
  }

  get accessToken(): string | null {
    return this.session?.accessToken ?? null
  }

  get refreshToken(): string | null {
    return this.session?.refreshToken ?? this.storage.getItem(REFRESH_TOKEN_KEY)
  }

  start(tokens: TokenResponse): Session {
    this.session = {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresAt: this.now() + tokens.expiresIn * 1000,
    }
    this.storage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken)
    this.notify()
    return this.session
  }

  clear(): void {
    this.session = null
    this.storage.removeItem(REFRESH_TOKEN_KEY)
    this.notify()
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  private notify(): void {
    for (const listener of this.listeners) {
      listener(this.session)
    }
  }
}

export const sessionStore = new SessionStore(window.sessionStorage)
