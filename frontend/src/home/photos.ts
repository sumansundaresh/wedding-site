import bikeRide from '../assets/photos/photo-6372.jpg'
import campsite from '../assets/photos/photo-6498.jpg'
import cityStreet from '../assets/photos/photo-5826.jpg'
import couchWithCat from '../assets/photos/photo-4888.jpg'
import desertRocks from '../assets/photos/photo-7892.jpg'
import frozenLake from '../assets/photos/photo-6546.jpg'
import homeWithCats from '../assets/photos/photo-6430.jpg'
import mountainLake from '../assets/photos/photo-7042.jpg'
import mountainPass from '../assets/photos/photo-7299.jpg'
import redRocks from '../assets/photos/photo-4535.jpg'
import ringByStream from '../assets/photos/photo-7233.jpg'
import ringsByLake from '../assets/photos/photo-7160.jpg'
import viewpointWithFlag from '../assets/photos/photo-8706.jpg'

export type Photo = {
  /** Empty for a placeholder. */
  src?: string
  /** Describes the photo for people who can't see it. */
  alt: string
  width: number
  height: number
  /** Which part to keep when a phone crops the sides: 0% is the left edge, 100% the right. Normally the middle. */
  keep?: string
}

/**
 * The photos on the Home page, in order. Shrink each one and remove its hidden location data
 * before adding it to src/assets/photos, because this repository is public.
 */
export const photos: Photo[] = [
  { src: ringsByLake, alt: 'The couple showing their rings beside a blue mountain lake', width: 4, height: 3 },
  { src: redRocks, alt: 'The couple smiling in sunglasses among red sandstone rocks', width: 4, height: 3 },
  {
    src: bikeRide,
    alt: 'The couple on a bike ride with the Golden Gate Bridge behind them',
    width: 4,
    height: 3,
    keep: '10%',
  },
  {
    src: couchWithCat,
    alt: 'The couple relaxing on the couch with a tabby cat',
    width: 4,
    height: 3,
    keep: '100%',
  },
  { src: cityStreet, alt: 'The couple in warm jackets on a cobbled street lined with old buildings', width: 4, height: 3 },
  { src: frozenLake, alt: 'The couple hiking beside a frozen lake below snowy peaks', width: 4, height: 3 },
  { src: ringByStream, alt: 'Holding up a ring while sitting by a mountain stream', width: 3, height: 4 },
  { src: mountainLake, alt: 'The couple in front of a turquoise lake and snowy mountains', width: 4, height: 3 },
  { src: campsite, alt: 'Camping in the desert at sunset, with mountains in the distance', width: 4, height: 3 },
  { src: mountainPass, alt: 'The couple backpacking on a rocky pass above alpine lakes', width: 4, height: 3 },
  { src: homeWithCats, alt: 'The couple at home with their two cats', width: 4, height: 3 },
  { src: desertRocks, alt: 'The couple in beanies on a desert hike among boulders', width: 4, height: 3 },
  { src: viewpointWithFlag, alt: 'The couple at a hilltop viewpoint above a river valley', width: 4, height: 3 },
]
