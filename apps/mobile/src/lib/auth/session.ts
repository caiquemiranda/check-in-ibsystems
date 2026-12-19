import { defaultTokenVault, type TokenVault } from './token-vault'

export type Session = {
  accessToken: string
  refreshToken: string
  expiresAt: number
}

export type TokenResponse = {
  accessToken: string
  refreshToken: string
  expiresIn: number
}

type Listener = () => void

export class SessionStore {
  private session: Session | null = null
  private storedRefreshToken: string | null = null
  private restored = false
  private readonly listeners = new Set<Listener>()
  private readonly vault: TokenVault
  private readonly now: () => number

  constructor(vault: TokenVault, now: () => number = Date.now) {
    this.vault = vault
    this.now = now
  }

  get isRestored(): boolean {
    return this.restored
  }

  get current(): Session | null {
    return this.session
  }

  get accessToken(): string | null {
    return this.session?.accessToken ?? null
  }

  get refreshToken(): string | null {
    return this.session?.refreshToken ?? this.storedRefreshToken
  }

  async restore(): Promise<void> {
    if (!this.restored) {
      this.storedRefreshToken = await this.vault.read().catch(() => null)
      this.restored = true
      this.notify()
    }
  }

  async start(tokens: TokenResponse): Promise<Session> {
    this.session = {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresAt: this.now() + tokens.expiresIn * 1000,
    }
    this.storedRefreshToken = tokens.refreshToken
    this.restored = true
    await this.vault.write(tokens.refreshToken)
    this.notify()
    return this.session
  }

  async clear(): Promise<void> {
    this.session = null
    this.storedRefreshToken = null
    await this.vault.remove().catch(() => undefined)
    this.notify()
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  private notify(): void {
    for (const listener of this.listeners) {
      listener()
    }
  }
}

export const sessionStore = new SessionStore(defaultTokenVault)
