import fs from 'node:fs'
import path from 'node:path'
import { STRINGS as S } from './strings.mjs'

const CSS = `body{font-family:system-ui,-apple-system,"Segoe UI",sans-serif;margin:0;padding:24px;background:#f6f6f4;color:#1c1c1c;line-height:1.45}
h1{font-size:1.5rem;margin:0 0 16px}h2{font-size:1.1rem;margin:0 0 8px}
header,section{background:#fff;border:1px solid #d9d9d4;border-radius:8px;padding:16px;margin:0 0 16px;max-width:980px}
.request{white-space:pre-wrap;margin:0 0 12px}.meta{margin:2px 0;color:#444;font-size:.9rem}
.model{border-left:4px solid #b0b0a8;padding-left:12px;margin-top:12px}.model p{margin:2px 0}.model .note{font-size:.85rem;color:#555}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:16px;align-items:start}
figure{margin:0}figcaption{font-weight:600;margin-bottom:6px}
img{max-width:100%;border:1px solid #d9d9d4;display:block}
.mark{display:inline-block;padding:2px 8px;border-radius:4px;background:#e4e4de;font-size:.85rem;margin-left:8px}
.notrun{background:#fff1d6;border:1px solid #e0b860;padding:8px 12px;border-radius:6px}`

export const escapeHtml = (value) => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const scrub = (value) => String(value).replace(/\b(?:https?|wss?|ftp):\/\/\S*/gi, '<url>')

const lines = (items) => items.map((item) => `<p>${escapeHtml(item)}</p>`).join('')

function textBlock(heading, items) {
  return `<div class="model"><h3>${escapeHtml(heading)}</h3>${lines(items)}<p class="note">${escapeHtml(S.modelNote)}</p></div>`
}

function askedBlock(text) {
  if (text.skipped) return `<p class="meta">${escapeHtml(S.textSkipped)}</p>`
  if (!text.ok) return `<p class="notrun">${escapeHtml(S.notRun)}: ${escapeHtml(scrub(text.error))}</p>`
  return textBlock(S.askedHeading, text.asked)
}

function seenBlock(text, id) {
  if (text.skipped) return ''
  if (!text.ok) return `<p class="notrun">${escapeHtml(S.notRun)}</p>`
  return textBlock(S.seenHeading, text.screens[id] ?? [])
}

const sameBytes = (outDir, left, right) => fs.readFileSync(path.join(outDir, left)).equals(fs.readFileSync(path.join(outDir, right)))

function figure(label, name) {
  return `<figure><figcaption>${escapeHtml(label)}</figcaption><img src="${escapeHtml(name)}" alt="${escapeHtml(label)}"></figure>`
}

function entryBody(entry, outDir) {
  if (!entry.capture) return `<p class="notrun">${escapeHtml(S.notRun)}: ${escapeHtml(S.notCaptured)}. ${escapeHtml(scrub(entry.reason))}</p>`
  const failures = ['before', 'after'].filter((side) => !entry[side]?.file)
  if (failures.length > 0) {
    const reasons = failures.map((side) => S.sideFailed(S[side], scrub(entry[side]?.error ?? S.noImage)))
    return `<p class="notrun">${escapeHtml(S.notRun)}: ${reasons.map(escapeHtml).join(' · ')}</p>`
  }
  return `<div class="pair">${figure(S.before, entry.before.file)}${figure(S.after, entry.after.file)}</div>`
}

function entryBlock(entry, outDir, text) {
  const same = entry.capture && entry.before?.file && entry.after?.file && sameBytes(outDir, entry.before.file, entry.after.file)
  const mark = same ? `<span class="mark">${escapeHtml(S.same)}</span>` : ''
  const seen = entry.capture && entry.after?.file ? seenBlock(text, entry.id) : ''
  return `<section id="${escapeHtml(entry.id)}"><h2>${escapeHtml(entry.name)}${mark}</h2>${entryBody(entry, outDir)}${seen}</section>`
}

export function assemble(model, outDir) {
  const { request, base, work, entries, text } = model
  const head = `<header><h1>${escapeHtml(S.title)}</h1><h2>${escapeHtml(S.requestHeading)}</h2><p class="request">${escapeHtml(request)}</p>` +
    `<p class="meta">${escapeHtml(S.baseLine(base.ref, base.commit))}</p><p class="meta">${escapeHtml(S.workLine(work.commit, work.dirty))}</p>${askedBlock(text)}</header>`
  const body = entries.map((entry) => entryBlock(entry, outDir, text)).join('\n')
  return `<!DOCTYPE html>\n<html lang="${S.lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(S.title)}</title><style>${CSS}</style></head><body>${head}\n${body}\n</body></html>\n`
}
