import { unzip, type Unzipped } from 'fflate'

export interface ExportFile {
  /** Path as stored in the zip, e.g. `leagueoflegends/clash.json`. */
  path: string
  size: number
  /** Parsed JSON, or the raw text when the file is not valid JSON. */
  data: unknown
  isJson: boolean
}

/** All files of an export, keyed by lowercased path (Riot mixes `2XKO/` and `2xko/`). */
export type ExportFiles = Map<string, ExportFile>

function unzipAsync(bytes: Uint8Array): Promise<Unzipped> {
  return new Promise((resolve, reject) => {
    unzip(bytes, (err, files) => (err ? reject(err) : resolve(files)))
  })
}

export function decodeEntries(entries: Unzipped): ExportFiles {
  const decoder = new TextDecoder()
  const files: ExportFiles = new Map()
  for (const [path, content] of Object.entries(entries)) {
    if (path.endsWith('/')) continue // directory entry
    const text = decoder.decode(content)
    let data: unknown = text
    let isJson = false
    if (path.toLowerCase().endsWith('.json')) {
      try {
        data = JSON.parse(text)
        isJson = true
      } catch {
        // keep raw text: the explorer still shows it
      }
    }
    files.set(path.toLowerCase(), { path, size: content.byteLength, data, isJson })
  }
  return files
}

export async function readExportZip(input: Blob | ArrayBuffer): Promise<ExportFiles> {
  const buffer = input instanceof ArrayBuffer ? input : await input.arrayBuffer()
  return decodeEntries(await unzipAsync(new Uint8Array(buffer)))
}
