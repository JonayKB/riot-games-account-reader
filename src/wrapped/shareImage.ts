import type { Story } from './slides'
import { SITE_URL } from '../legal/content'

/** portrait: 1080×1350 for stories and Instagram. wide: 1200×630, the size Discord, X and WhatsApp previews use. */
export type ShareFormat = 'portrait' | 'wide'

const sans = '"Geist Variable", system-ui, sans-serif'
const mono = '"Geist Mono Variable", ui-monospace, monospace'
const SITE = SITE_URL.replace(/^https:\/\//, '').replace(/\/$/, '')

/** Draws the story summary as a PNG. Never includes email or IPs. */
export async function renderShareImage(story: Story, who: string, avatar: string | null, format: ShareFormat = 'portrait'): Promise<Blob> {
  const [art, face] = await Promise.all([loadImage(story.image), loadImage(avatar)])
  await document.fonts.load('500 64px "Geist Variable"').catch(() => undefined)
  await document.fonts.load('400 24px "Geist Mono Variable"').catch(() => undefined)
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')!
  if (format === 'wide') drawWide(canvas, ctx, story, who, art, face)
  else drawPortrait(canvas, ctx, story, who, art, face)
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png'))
}

function drawPortrait(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, story: Story, who: string, art: HTMLImageElement | null, face: HTMLImageElement | null) {
  const W = 1080
  const H = 1350
  canvas.width = W
  canvas.height = H

  ctx.fillStyle = '#0f0f10'
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = '#19191b'
  roundRect(ctx, 48, 48, W - 96, H - 96, 40)
  ctx.fill()
  ctx.strokeStyle = 'rgba(237,237,237,0.08)'
  ctx.lineWidth = 2
  ctx.stroke()

  // Game art across the top of the card, fading into it
  if (art) {
    ctx.save()
    roundRect(ctx, 48, 48, W - 96, H - 96, 40)
    ctx.clip()
    const h = 480
    ctx.beginPath()
    ctx.rect(48, 48, W - 96, h)
    ctx.clip()
    const scale = Math.max((W - 96) / art.width, h / art.height)
    const dw = art.width * scale
    const dh = art.height * scale
    ctx.globalAlpha = 0.45
    ctx.drawImage(art, 48 + (W - 96 - dw) / 2, 48 + (h - dh) / 2, dw, dh)
    ctx.globalAlpha = 1
    const fade = ctx.createLinearGradient(0, 48, 0, 48 + h)
    fade.addColorStop(0, 'rgba(25,25,27,0.2)')
    fade.addColorStop(1, '#19191b')
    ctx.fillStyle = fade
    ctx.fillRect(48, 48, W - 96, h)
    ctx.restore()
  }

  // Brand row
  ctx.fillStyle = '#e3a857'
  roundRect(ctx, 112, 112, 40, 40, 10)
  ctx.fill()
  ctx.fillStyle = '#ededed'
  ctx.font = `500 30px ${sans}`
  ctx.textBaseline = 'middle'
  ctx.fillText('Account Reader · Wrapped', 172, 133)

  // Title
  ctx.textBaseline = 'alphabetic'
  let textX = 112
  if (face) {
    ctx.save()
    ctx.beginPath()
    ctx.arc(160, 330, 48, 0, Math.PI * 2)
    ctx.clip()
    ctx.drawImage(face, 112, 282, 96, 96)
    ctx.restore()
    textX = 240
  }
  ctx.fillStyle = '#a1a1a6'
  ctx.font = `400 28px ${mono}`
  ctx.fillText(story.name, textX, 300)
  ctx.fillStyle = '#ededed'
  fitText(ctx, who, textX, 376, W - 112 - textX, 72, sans)

  // Stats grid
  const items = story.summary.slice(0, 8)
  const colW = (W - 224 - 32) / 2
  items.forEach((item, i) => {
    const col = i % 2
    const row = Math.floor(i / 2)
    const x = 112 + col * (colW + 32)
    const y = 448 + row * 176
    ctx.fillStyle = '#232325'
    roundRect(ctx, x, y, colW, 152, 24)
    ctx.fill()
    ctx.fillStyle = '#a1a1a6'
    ctx.font = `400 26px ${sans}`
    ctx.fillText(item.label, x + 32, y + 52)
    ctx.fillStyle = i === 0 ? '#e3a857' : '#ededed'
    fitText(ctx, item.value, x + 32, y + 120, colW - 64, 56, sans)
  })

  ctx.fillStyle = '#85858b'
  ctx.font = `400 24px ${mono}`
  ctx.fillText(SITE, 112, H - 112)
}

function drawWide(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, story: Story, who: string, art: HTMLImageElement | null, face: HTMLImageElement | null) {
  const W = 1200
  const H = 630
  const M = 24
  canvas.width = W
  canvas.height = H

  ctx.fillStyle = '#0f0f10'
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = '#19191b'
  roundRect(ctx, M, M, W - 2 * M, H - 2 * M, 32)
  ctx.fill()
  ctx.strokeStyle = 'rgba(237,237,237,0.08)'
  ctx.lineWidth = 2
  ctx.stroke()

  // Game art fills the card and fades out towards the text on the left
  if (art) {
    ctx.save()
    roundRect(ctx, M, M, W - 2 * M, H - 2 * M, 32)
    ctx.clip()
    const cw = W - 2 * M
    const ch = H - 2 * M
    const scale = Math.max(cw / art.width, ch / art.height)
    const dw = art.width * scale
    const dh = art.height * scale
    ctx.globalAlpha = 0.4
    ctx.drawImage(art, M + (cw - dw) / 2, M + (ch - dh) / 2, dw, dh)
    ctx.globalAlpha = 1
    const fade = ctx.createLinearGradient(M, 0, W - M, 0)
    fade.addColorStop(0, '#19191b')
    fade.addColorStop(0.45, 'rgba(25,25,27,0.92)')
    fade.addColorStop(1, 'rgba(25,25,27,0.55)')
    ctx.fillStyle = fade
    ctx.fillRect(M, M, cw, ch)
    ctx.restore()
  }

  // Left column: brand, who, site
  const L = 72
  const colW = 440
  ctx.fillStyle = '#e3a857'
  roundRect(ctx, L, 72, 32, 32, 8)
  ctx.fill()
  ctx.fillStyle = '#ededed'
  ctx.font = `500 24px ${sans}`
  ctx.textBaseline = 'middle'
  ctx.fillText('Account Reader · Wrapped', L + 48, 89)
  ctx.textBaseline = 'alphabetic'

  let y = 292
  if (face) {
    ctx.save()
    ctx.beginPath()
    ctx.arc(L + 40, 220, 40, 0, Math.PI * 2)
    ctx.clip()
    ctx.drawImage(face, L, 180, 80, 80)
    ctx.restore()
    y = 320
  }
  ctx.fillStyle = '#a1a1a6'
  ctx.font = `400 22px ${mono}`
  ctx.fillText(story.name, L, y)
  ctx.fillStyle = '#ededed'
  fitText(ctx, who, L, y + 64, colW, 60, sans)

  ctx.fillStyle = '#85858b'
  ctx.font = `400 20px ${mono}`
  ctx.fillText(SITE, L, H - 72)

  // Right column: up to six stats in a 2×3 grid
  const items = story.summary.slice(0, 6)
  const gx = 576
  const gap = 16
  const tileW = (W - 72 - gx - gap) / 2
  const rows = Math.ceil(items.length / 2)
  const tileH = 120
  const top = (H - (rows * tileH + (rows - 1) * gap)) / 2
  items.forEach((item, i) => {
    const x = gx + (i % 2) * (tileW + gap)
    const ty = top + Math.floor(i / 2) * (tileH + gap)
    ctx.fillStyle = 'rgba(35,35,37,0.92)'
    roundRect(ctx, x, ty, tileW, tileH, 18)
    ctx.fill()
    ctx.fillStyle = '#a1a1a6'
    ctx.font = `400 19px ${sans}`
    fitLabel(ctx, item.label, x + 24, ty + 40, tileW - 48)
    ctx.fillStyle = i === 0 ? '#e3a857' : '#ededed'
    fitText(ctx, item.value, x + 24, ty + 92, tileW - 48, 40, sans)
  })
}

/** Cuts a label with an ellipsis when it does not fit. */
function fitLabel(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number) {
  let s = text
  while (ctx.measureText(s).width > maxW && s.length > 1) s = s.slice(0, -1)
  ctx.fillText(s === text ? s : `${s.trimEnd()}…`, x, y)
}

function loadImage(src: string | null): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null)
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function fitText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, size: number, family: string) {
  let s = size
  ctx.font = `500 ${s}px ${family}`
  while (ctx.measureText(text).width > maxW && s > 20) {
    s -= 2
    ctx.font = `500 ${s}px ${family}`
  }
  ctx.fillText(text, x, y)
}
