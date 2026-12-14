import type { Story } from './slides'
import { SITE_URL } from '../legal/content'

const W = 1080
const H = 1350

/** Draws the story summary as a 1080×1350 PNG. Never includes email or IPs. */
export async function renderShareImage(story: Story, who: string): Promise<Blob> {
  await document.fonts.load('500 64px "Geist Variable"').catch(() => undefined)
  await document.fonts.load('400 24px "Geist Mono Variable"').catch(() => undefined)
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')!
  const sans = '"Geist Variable", system-ui, sans-serif'
  const mono = '"Geist Mono Variable", ui-monospace, monospace'

  ctx.fillStyle = '#0f0f10'
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = '#19191b'
  roundRect(ctx, 48, 48, W - 96, H - 96, 40)
  ctx.fill()
  ctx.strokeStyle = 'rgba(237,237,237,0.08)'
  ctx.lineWidth = 2
  ctx.stroke()

  // Brand row
  ctx.fillStyle = '#e3a857'
  roundRect(ctx, 112, 112, 40, 40, 10)
  ctx.fill()
  ctx.fillStyle = '#ededed'
  ctx.font = `500 30px ${sans}`
  ctx.textBaseline = 'middle'
  ctx.fillText('Riot Account Reader · Wrapped', 172, 133)

  // Title
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = '#a1a1a6'
  ctx.font = `400 28px ${mono}`
  ctx.fillText(story.name, 112, 272)
  ctx.fillStyle = '#ededed'
  ctx.font = `500 80px ${sans}`
  fitText(ctx, who, 112, 364, W - 224, 80, sans)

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
  ctx.fillText(SITE_URL.replace(/^https:\/\//, '').replace(/\/$/, ''), 112, H - 112)

  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png'))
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
