import { dataFile } from './data-file'
import { createEncryptedStore, UnreadableStoreError } from './encrypted-store'
import { secureValue } from './secure-value'

let counter = 0
function random(length: number) {
  counter += 1
  return Uint8Array.from({ length }, (_, index) => (index * 7 + counter) % 256)
}

describe('encrypted store', () => {
  it('reads back what was written and keeps the content unreadable on disk', async () => {
    const store = createEncryptedStore('queue', secureValue('key'), random)

    await store.write('{"items":["Casa de máquinas"]}')

    expect(await store.read()).toBe('{"items":["Casa de máquinas"]}')
    const onDisk = (await dataFile('queue.a').read()) ?? ''
    expect(onDisk).not.toContain('Casa')
    expect(atob(onDisk)).not.toContain('items')
  })

  it('returns nothing before the first write', async () => {
    expect(await createEncryptedStore('queue', secureValue('key'), random).read()).toBeNull()
  })

  it('keeps the previous version when the latest slot is damaged', async () => {
    const store = createEncryptedStore('queue', secureValue('key'), random)
    await store.write('first')
    await store.write('second')

    await dataFile('queue.b').write('corrompido')

    expect(await createEncryptedStore('queue', secureValue('key'), random).read()).toBe('first')
  })

  it('continues the generation after reopening', async () => {
    await createEncryptedStore('queue', secureValue('key'), random).write('first')
    const reopened = createEncryptedStore('queue', secureValue('key'), random)

    await reopened.write('second')

    expect(await createEncryptedStore('queue', secureValue('key'), random).read()).toBe('second')
  })

  it('refuses to read with another key', async () => {
    await createEncryptedStore('queue', secureValue('key'), random).write('secret')
    await secureValue('other').write(btoa(String.fromCharCode(...random(32))))

    await expect(
      createEncryptedStore('queue', secureValue('other'), random).read(),
    ).rejects.toBeInstanceOf(UnreadableStoreError)
  })
})
