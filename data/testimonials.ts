/**
 * Customer stories on the home page ("Stories of Craftsmanship").
 *
 * They are managed in the Medusa admin under "Testimonials" (add, edit,
 * hide, reorder, upload photos) and loaded by lib/testimonials-api.ts.
 */
export interface Testimonial {
  id: string;
  name: string;
  /** Instagram username without "@"; empty = not shown */
  instagram: string;
  location: string;
  product: string;
  rating: number;
  text: string;
  /** Photo URLs (Cloudflare R2); the frame slides through them */
  photos: string[];
  avatar?: string;
}
