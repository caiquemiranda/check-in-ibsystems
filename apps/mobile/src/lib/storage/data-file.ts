import { File, Paths } from 'expo-file-system'
import { Platform } from 'react-native'

export type DataFile = {
  read(): Promise<string | null>
  write(value: string): Promise<void>
}

export type DataFileFactory = (name: string) => DataFile

function nativeDataFile(name: string): DataFile {
  const file = new File(Paths.document, name)
  return {
    read: async () => (file.exists ? file.text() : null),
    write: async (value) => {
      if (!file.exists) file.create()
      await file.write(value)
    },
  }
}

export function memoryDataFiles(): DataFileFactory {
  const contents = new Map<string, string>()
  return (name) => ({
    read: async () => contents.get(name) ?? null,
    write: async (value) => {
      contents.set(name, value)
    },
  })
}

let factory: DataFileFactory = Platform.OS === 'web' ? memoryDataFiles() : nativeDataFile

export function setDataFileFactory(next: DataFileFactory) {
  factory = next
}

export function dataFile(name: string): DataFile {
  return factory(name)
}
