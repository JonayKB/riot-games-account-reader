import { useCallback, useState } from 'react'

const KEY = 'avatar'
const SIZE = 256

function read(): string | null {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}

/** Crops the picked image to a square and shrinks it before keeping it in this browser. */
async function toDataUrl(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file)
  const side = Math.min(bitmap.width, bitmap.height)
  const canvas = document.createElement('canvas')
  canvas.width = SIZE
  canvas.height = SIZE
  canvas.getContext('2d')!.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, SIZE, SIZE)
  bitmap.close()
  return canvas.toDataURL('image/jpeg', 0.85)
}

export function useAvatar() {
  const [avatar, setState] = useState<string | null>(read)
  const choose = useCallback(async (file: File) => {
    const url = await toDataUrl(file)
    try {
      localStorage.setItem(KEY, url)
    } catch {
      // Storage full or blocked: still show it for this visit
    }
    setState(url)
  }, [])
  const remove = useCallback(() => {
    try {
      localStorage.removeItem(KEY)
    } catch {
      // ignore
    }
    setState(null)
  }, [])
  return { avatar, choose, remove }
}

export function Avatar({ src, name, size }: { src: string | null; name: string; size: number }) {
  return src ? (
    <img className="avatar" src={src} alt="" width={size} height={size} style={{ width: size, height: size }} />
  ) : (
    <span className="avatar avatar-empty" style={{ width: size, height: size, fontSize: size * 0.4 }} aria-hidden>
      {name.trim().charAt(0).toUpperCase() || '?'}
    </span>
  )
}
