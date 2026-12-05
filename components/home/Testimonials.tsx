"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Star, ChevronLeft, ChevronRight, Instagram } from "lucide-react";
import type { Testimonial } from "@/data/testimonials";
import { fetchTestimonials } from "@/lib/testimonials-api";

const PHOTO_INTERVAL_MS = 3500;

const initials = (name: string) =>
  name
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

export default function Testimonials() {
  // Managed in the Medusa admin under "Testimonials"
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  useEffect(() => {
    fetchTestimonials().then(setTestimonials);
  }, []);
  const [current, setCurrent] = useState(0);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduceMotion = useReducedMotion();

  const t = testimonials[current];
  const photoCount = t?.photos.length ?? 0;

  // Slide through this customer's photos while the frame is not hovered.
  useEffect(() => {
    if (photoCount <= 1 || paused || reduceMotion) return;
    const id = setInterval(() => setPhotoIndex((p) => (p + 1) % photoCount), PHOTO_INTERVAL_MS);
    return () => clearInterval(id);
  }, [current, photoCount, paused, reduceMotion]);

  if (!t) return null;

  const profileUrl = t.instagram ? `https://instagram.com/${t.instagram}` : null;
  const details = [t.location, t.product].filter(Boolean).join(" · ");
  const goTo = (i: number) => {
    setCurrent((i + testimonials.length) % testimonials.length);
    setPhotoIndex(0);
  };

  return (
    <section className="overflow-hidden bg-beige/40 py-24 lg:py-32">
      <div className="mx-auto max-w-7xl px-6 lg:px-12">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
          className="mb-14"
        >
          <p className="section-subtitle">What Clients Say</p>
          <h2 className="section-title max-w-md">Stories of Craftsmanship</h2>
        </motion.div>

        <AnimatePresence mode="wait">
          <motion.div
            key={t.id}
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -40 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="grid grid-cols-1 items-center gap-10 md:grid-cols-[minmax(0,260px)_1fr] md:gap-16"
          >
            {/* Customer photos */}
            <div
              className="relative aspect-[3/4] w-full max-w-[260px] overflow-hidden rounded-lg bg-beige"
              onMouseEnter={() => setPaused(true)}
              onMouseLeave={() => setPaused(false)}
            >
              {t.photos.map((src, i) => (
                <Image
                  key={src}
                  src={src}
                  alt={`${t.name}${t.product ? ` wearing their ${t.product}` : ""}${
                    photoCount > 1 ? ` (photo ${i + 1} of ${photoCount})` : ""
                  }`}
                  fill
                  sizes="260px"
                  className={`object-cover transition-[opacity,transform] duration-1000 ease-out ${
                    i === photoIndex ? "scale-100 opacity-100" : "scale-[1.04] opacity-0"
                  }`}
                />
              ))}

              {photoCount > 1 && (
                <div className="absolute inset-x-3 top-3 flex gap-1.5">
                  {t.photos.map((src, i) => (
                    <button
                      key={src}
                      onClick={() => setPhotoIndex(i)}
                      className="h-4 flex-1"
                      aria-label={`Show photo ${i + 1}`}
                    >
                      <span
                        className={`block h-0.5 rounded-full transition-colors duration-300 ${
                          i === photoIndex ? "bg-cream" : "bg-cream/40"
                        }`}
                      />
                    </button>
                  ))}
                </div>
              )}

              {profileUrl && (
              <a
                href={profileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-full bg-cream/90 px-3 py-1.5 text-xs text-brown backdrop-blur-sm transition-colors hover:bg-cream"
              >
                <Instagram size={13} strokeWidth={1.75} />@{t.instagram}
              </a>
              )}
            </div>

            {/* Story */}
            <div className="max-w-2xl">
              <div className="mb-6 flex gap-1" aria-label={`${t.rating} out of 5 stars`}>
                {Array.from({ length: t.rating }).map((_, i) => (
                  <Star key={i} size={14} className="fill-brown text-brown" />
                ))}
              </div>

              <blockquote className="mb-8 font-serif text-2xl italic leading-relaxed text-brown md:text-3xl">
                &ldquo;{t.text}&rdquo;
              </blockquote>

              <div className="flex items-center gap-4">
                {t.avatar ? (
                  <Image
                    src={t.avatar}
                    alt=""
                    width={48}
                    height={48}
                    className="h-12 w-12 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brown text-sm tracking-wide text-cream">
                    {initials(t.name)}
                  </span>
                )}
                <div>
                  <p className="text-sm font-medium text-brown">{t.name}</p>
                  {profileUrl && (
                    <a
                      href={profileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-xs text-brown/60 transition-colors hover:text-brown"
                    >
                      <Instagram size={12} strokeWidth={1.75} />@{t.instagram}
                    </a>
                  )}
                  {details && <p className="mt-0.5 text-xs text-brown/50">{details}</p>}
                </div>
              </div>

              {/* Navigation */}
              <div className="mt-12 flex items-center gap-6">
                <div className="flex gap-2">
                  {testimonials.map((item, i) => (
                    <button
                      key={item.id}
                      onClick={() => goTo(i)}
                      className={`h-px transition-all duration-300 ${
                        i === current ? "w-8 bg-brown" : "w-4 bg-brown/30"
                      }`}
                      aria-label={`Go to story ${i + 1}`}
                    />
                  ))}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => goTo(current - 1)}
                    className="flex h-9 w-9 items-center justify-center border border-warm-beige text-brown transition-colors hover:bg-beige"
                    aria-label="Previous story"
                  >
                    <ChevronLeft size={14} strokeWidth={1.5} />
                  </button>
                  <button
                    onClick={() => goTo(current + 1)}
                    className="flex h-9 w-9 items-center justify-center border border-warm-beige text-brown transition-colors hover:bg-beige"
                    aria-label="Next story"
                  >
                    <ChevronRight size={14} strokeWidth={1.5} />
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
