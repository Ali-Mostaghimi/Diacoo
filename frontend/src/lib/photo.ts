const MAX_SIDE = 1600
const SMALL_ENOUGH = 600 * 1024

/**
 * Shrinks a phone photo from several megabytes to a few hundred kilobytes, so
 * it also gets through on a weak connection. Returns the original when the
 * photo is already small or the browser cannot read it.
 */
export async function shrinkPhoto(file: File): Promise<File> {
  if (file.size <= SMALL_ENOUGH) return file
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close()
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.82))
    return blob && blob.size < file.size ? new File([blob], 'meal.jpg', { type: 'image/jpeg' }) : file
  } catch {
    return file
  }
}
