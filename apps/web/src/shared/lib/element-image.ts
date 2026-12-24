/** Paper around the element, so its round corners sit on the page's ground. */
const MARGIN = 24
/** Sharp on phone screens. */
const SCALE = 3

const px = (value: string) => Number.parseFloat(value) || 0

/** The lines of a text node as laid out: a browser gives boxes, not the words in them, so words are grouped by height. */
function textLines(node: Text): { text: string; box: DOMRect }[] {
  const lines: { start: number; end: number; box: DOMRect }[] = []
  const range = document.createRange()
  for (const word of node.data.matchAll(/\S+/g)) {
    range.setStart(node, word.index)
    range.setEnd(node, word.index + word[0].length)
    const box = range.getBoundingClientRect()
    const line = lines.at(-1)
    if (line && Math.abs(line.box.top - box.top) < box.height / 2) {
      line.end = word.index + word[0].length
      range.setStart(node, line.start)
      line.box = range.getBoundingClientRect()
    } else {
      lines.push({
        start: word.index,
        end: word.index + word[0].length,
        box,
      })
    }
  }
  return lines
    .filter(({ box }) => box.width > 0)
    .map(({ start, end, box }) => ({ text: node.data.slice(start, end), box }))
}

function drawText(ctx: CanvasRenderingContext2D, node: Text) {
  const style = getComputedStyle(node.parentElement ?? document.body)
  ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
  ctx.fillStyle = style.color
  ctx.direction = style.direction === 'rtl' ? 'rtl' : 'ltr'
  ctx.textAlign = 'start'
  for (const { text, box } of textLines(node)) {
    const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } =
      ctx.measureText(text)
    ctx.fillText(
      text,
      style.direction === 'rtl' ? box.right : box.left,
      box.top + (box.height - up - down) / 2 + up,
    )
  }
}

function drawElement(ctx: CanvasRenderingContext2D, element: Element) {
  const style = getComputedStyle(element)
  const box = element.getBoundingClientRect()
  if (style.display === 'none' || style.visibility === 'hidden') {
    return
  }
  ctx.save()
  ctx.globalAlpha *= Number(style.opacity)
  ctx.beginPath()
  // A percentage radius is a share of the box; the browser keeps it as written.
  const radius = (corner: string) =>
    corner.includes('%') ? (px(corner) / 100) * box.width : px(corner)
  ctx.roundRect(box.left, box.top, box.width, box.height, [
    radius(style.borderTopLeftRadius),
    radius(style.borderTopRightRadius),
    radius(style.borderBottomRightRadius),
    radius(style.borderBottomLeftRadius),
  ])
  ctx.fillStyle = style.backgroundColor
  ctx.fill()
  if (style.overflowX === 'hidden') {
    ctx.clip()
  }
  for (const child of element.childNodes) {
    if (child instanceof Text) {
      drawText(ctx, child)
    } else if (child instanceof Element) {
      drawElement(ctx, child)
    }
  }
  ctx.restore()
}

/**
 * A PNG of an element made of filled boxes and text, as the insights cards are.
 * shortcut: no borders, shadows, pictures or SVG; a card that needs them wants the API's renderer (Daily Close).
 */
export async function elementImage(
  element: HTMLElement,
  name: string,
): Promise<File> {
  await document.fonts.ready
  const box = element.getBoundingClientRect()
  const canvas = document.createElement('canvas')
  canvas.width = Math.round((box.width + 2 * MARGIN) * SCALE)
  canvas.height = Math.round((box.height + 2 * MARGIN) * SCALE)
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('No 2D canvas')
  }
  ctx.scale(SCALE, SCALE)
  ctx.fillStyle = getComputedStyle(document.body).backgroundColor
  ctx.fillRect(0, 0, box.width + 2 * MARGIN, box.height + 2 * MARGIN)
  ctx.translate(MARGIN - box.left, MARGIN - box.top)
  drawElement(ctx, element)
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/png'),
  )
  if (!blob) {
    throw new Error('The canvas gave no image')
  }
  return new File([blob], name, { type: 'image/png' })
}
