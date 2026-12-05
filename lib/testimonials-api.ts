import type { Testimonial } from "@/data/testimonials";
import { MEDUSA_BACKEND_URL, MEDUSA_PUBLISHABLE_KEY } from "@/lib/medusa-config";

/**
 * Published testimonials for the home page carousel, managed in the Medusa
 * admin under "Testimonials" (backend: src/api/store/testimonials).
 * Returns [] if the backend can't be reached, so the section simply hides.
 */
export async function fetchTestimonials(): Promise<Testimonial[]> {
  try {
    const res = await fetch(`${MEDUSA_BACKEND_URL}/store/testimonials`, {
      headers: { "x-publishable-api-key": MEDUSA_PUBLISHABLE_KEY },
    });
    if (!res.ok) return [];
    const data = await res.json();
    return (data.testimonials ?? []).filter((t: Testimonial) => t?.name && t?.text);
  } catch {
    return [];
  }
}
