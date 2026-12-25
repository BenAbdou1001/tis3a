import { SHARE_LINK_MINUTES } from '@tis3a/contracts'
import type { ShareDto } from '@tis3a/contracts'

/** A rendered image: the signed link and the PNG itself (for the share sheet and the download). */
export interface ShareImage {
  url: string
  file: File
}

/** Each share request waits up to 2 s on the server: five of them give the render 10 s. */
const SHARE_POLLS = 5

/** Asked for again before the link runs out. */
export const SHARE_STALE_MS = (SHARE_LINK_MINUTES - 5) * 60_000

/** Sends the same share request again while the image renders, then fetches the PNG as `tis3a-<name>.png`. */
export async function loadShareImage(
  ask: () => Promise<ShareDto>,
  png: (url: string) => Promise<Blob>,
  name: string,
): Promise<ShareImage> {
  for (let poll = 0; poll < SHARE_POLLS; poll++) {
    const share = await ask()
    if (share.status === 'ready') {
      return {
        url: share.url,
        file: new File([await png(share.url)], `tis3a-${name}.png`, {
          type: 'image/png',
        }),
      }
    }
  }
  throw new Error('The share image is still rendering')
}
