export type Photo = {
  /** Empty for a placeholder. */
  src?: string
  /** Describes the photo for people who can't see it. */
  alt: string
  width: number
  height: number
}

/** The photos on the Home page, in order. These are placeholders until the real ones arrive. */
export const photos: Photo[] = [
  { alt: 'Photo 1', width: 4, height: 3 },
  { alt: 'Photo 2', width: 3, height: 4 },
  { alt: 'Photo 3', width: 3, height: 2 },
  { alt: 'Photo 4', width: 4, height: 3 },
  { alt: 'Photo 5', width: 3, height: 4 },
]
