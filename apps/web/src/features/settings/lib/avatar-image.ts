/** Shown at 56 px at most: enough for a 3x screen, and small enough for the API's limit whatever the picture. */
const SIZE = 256
const QUALITY = 0.85

/** The largest centred square of a picture. */
export const centredSquare = (width: number, height: number) => {
  const side = Math.min(width, height)
  return { x: (width - side) / 2, y: (height - side) / 2, side }
}

/**
 * The picture as the API takes it: a centred square JPEG in base64. Redrawing it also drops its metadata, such as
 * where a photo was taken. Rejects when the browser cannot read the file as a picture.
 */
export async function toAvatarJpeg(file: File): Promise<string> {
  const picture = await createImageBitmap(file)
  const canvas = document.createElement('canvas')
  canvas.width = SIZE
  canvas.height = SIZE
  const context = canvas.getContext('2d')
  if (!context) {
    throw new Error('No 2D canvas')
  }
  // JPEG has no transparency: a cut-out logo sits on white, not black.
  context.fillStyle = 'white'
  context.fillRect(0, 0, SIZE, SIZE)
  context.imageSmoothingQuality = 'high'
  const { x, y, side } = centredSquare(picture.width, picture.height)
  context.drawImage(picture, x, y, side, side, 0, 0, SIZE, SIZE)
  picture.close()
  return canvas.toDataURL('image/jpeg', QUALITY).split(',')[1] ?? ''
}
