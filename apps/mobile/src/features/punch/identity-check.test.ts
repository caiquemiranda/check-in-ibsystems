import * as LocalAuthentication from 'expo-local-authentication'
import { confirmIdentity, IdentityCheckError, identityMethod } from './identity-check'

const mocked = LocalAuthentication as jest.Mocked<typeof LocalAuthentication>

describe('identity check', () => {
  it.each([
    [LocalAuthentication.SecurityLevel.NONE, 'NONE'],
    [LocalAuthentication.SecurityLevel.SECRET, 'DEVICE_CREDENTIAL'],
    [LocalAuthentication.SecurityLevel.BIOMETRIC_STRONG, 'BIOMETRICS'],
  ])('maps security level %p to %p', async (level, method) => {
    mocked.getEnrolledLevelAsync.mockResolvedValueOnce(level)

    expect(await identityMethod()).toBe(method)
  })

  it('does not prompt on a device without screen lock', async () => {
    mocked.getEnrolledLevelAsync.mockResolvedValueOnce(LocalAuthentication.SecurityLevel.NONE)

    expect(await confirmIdentity()).toBe('NONE')
    expect(mocked.authenticateAsync).not.toHaveBeenCalled()
  })

  it('confirms with biometrics allowing the device credential', async () => {
    mocked.getEnrolledLevelAsync.mockResolvedValueOnce(
      LocalAuthentication.SecurityLevel.BIOMETRIC_STRONG,
    )
    mocked.authenticateAsync.mockResolvedValueOnce({ success: true })

    expect(await confirmIdentity()).toBe('BIOMETRICS')
    expect(mocked.authenticateAsync).toHaveBeenCalledWith(
      expect.objectContaining({ disableDeviceFallback: false }),
    )
  })

  it.each([
    ['user_cancel', 'identity_cancelled'],
    ['system_cancel', 'identity_cancelled'],
    ['lockout', 'identity_failed'],
    ['authentication_failed', 'identity_failed'],
  ] as const)('refuses the registration when the prompt ends with %p', async (error, code) => {
    mocked.getEnrolledLevelAsync.mockResolvedValueOnce(LocalAuthentication.SecurityLevel.SECRET)
    mocked.authenticateAsync.mockResolvedValueOnce({ success: false, error })

    const failure = await confirmIdentity().catch((error: unknown) => error)

    expect(failure).toBeInstanceOf(IdentityCheckError)
    expect(failure).toMatchObject({ code })
  })

  it('lets the employee register when the lock was removed meanwhile', async () => {
    mocked.getEnrolledLevelAsync.mockResolvedValueOnce(LocalAuthentication.SecurityLevel.SECRET)
    mocked.authenticateAsync.mockResolvedValueOnce({ success: false, error: 'passcode_not_set' })

    expect(await confirmIdentity()).toBe('NONE')
  })
})
