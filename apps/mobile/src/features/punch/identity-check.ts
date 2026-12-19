import * as LocalAuthentication from 'expo-local-authentication'

export type IdentityMethod = 'BIOMETRICS' | 'DEVICE_CREDENTIAL' | 'NONE'

export class IdentityCheckError extends Error {
  constructor(
    message: string,
    readonly code: 'identity_cancelled' | 'identity_failed',
  ) {
    super(message)
  }
}

const CANCELLED = new Set(['user_cancel', 'system_cancel', 'app_cancel'])
const UNPROTECTED = new Set(['not_enrolled', 'not_available', 'passcode_not_set'])

export async function identityMethod(): Promise<IdentityMethod> {
  try {
    const level = await LocalAuthentication.getEnrolledLevelAsync()
    if (level === LocalAuthentication.SecurityLevel.NONE) return 'NONE'
    if (level === LocalAuthentication.SecurityLevel.SECRET) return 'DEVICE_CREDENTIAL'
    return 'BIOMETRICS'
  } catch {
    return 'NONE'
  }
}

export async function confirmIdentity(): Promise<IdentityMethod> {
  const method = await identityMethod()
  if (method === 'NONE') return method
  const result = await LocalAuthentication.authenticateAsync({
    promptMessage: 'Confirme sua identidade para registrar o ponto',
    cancelLabel: 'Cancelar',
    disableDeviceFallback: false,
  })
  if (result.success) return method
  if (UNPROTECTED.has(result.error)) return 'NONE'
  if (CANCELLED.has(result.error)) {
    throw new IdentityCheckError(
      'Registro cancelado. Confirme sua identidade para registrar o ponto.',
      'identity_cancelled',
    )
  }
  throw new IdentityCheckError(
    'Não foi possível confirmar sua identidade. Tente novamente.',
    'identity_failed',
  )
}
