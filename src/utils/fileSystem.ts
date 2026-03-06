// Low-level File System Access API helpers

export async function readFile(dirHandle: FileSystemDirectoryHandle, filename: string): Promise<string> {
  const fileHandle = await dirHandle.getFileHandle(filename)
  const file = await fileHandle.getFile()
  return file.text()
}

export async function writeFile(
  dirHandle: FileSystemDirectoryHandle,
  filename: string,
  content: string
): Promise<void> {
  const fileHandle = await dirHandle.getFileHandle(filename, { create: true })
  const writable = await fileHandle.createWritable()
  await writable.write(content)
  await writable.close()
}

export async function listFiles(
  dirHandle: FileSystemDirectoryHandle,
  extension?: string
): Promise<string[]> {
  const names: string[] = []
  for await (const entry of dirHandle.values()) {
    if (entry.kind === 'file') {
      if (!extension || entry.name.endsWith(extension)) {
        names.push(entry.name)
      }
    }
  }
  return names.sort()
}

export async function deleteFile(
  dirHandle: FileSystemDirectoryHandle,
  filename: string
): Promise<void> {
  await dirHandle.removeEntry(filename)
}

export async function renameFile(
  dirHandle: FileSystemDirectoryHandle,
  oldName: string,
  newName: string
): Promise<void> {
  const content = await readFile(dirHandle, oldName)
  await writeFile(dirHandle, newName, content)
  await deleteFile(dirHandle, oldName)
}

export async function getOrCreateAssetsDir(
  dirHandle: FileSystemDirectoryHandle
): Promise<FileSystemDirectoryHandle> {
  return dirHandle.getDirectoryHandle('assets', { create: true })
}

export async function writeAssetFile(
  dirHandle: FileSystemDirectoryHandle,
  filename: string,
  data: ArrayBuffer
): Promise<string> {
  const assetsDir = await getOrCreateAssetsDir(dirHandle)
  const fileHandle = await assetsDir.getFileHandle(filename, { create: true })
  const writable = await fileHandle.createWritable()
  await writable.write(data)
  await writable.close()
  return `assets/${filename}`
}

export async function readAssetBlob(
  dirHandle: FileSystemDirectoryHandle,
  relativePath: string
): Promise<string> {
  const parts = relativePath.split('/')
  let current: FileSystemDirectoryHandle = dirHandle
  for (let i = 0; i < parts.length - 1; i++) {
    current = await current.getDirectoryHandle(parts[i])
  }
  const fileHandle = await current.getFileHandle(parts[parts.length - 1])
  const file = await fileHandle.getFile()
  return URL.createObjectURL(file)
}

export function isFileSystemAccessSupported(): boolean {
  return typeof window !== 'undefined' && 'showDirectoryPicker' in window
}
