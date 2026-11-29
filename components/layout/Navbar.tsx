"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Bookmark, ChevronDown, ShoppingBag, Menu, Search, User, X } from "lucide-react";
import MobileMenu from "./MobileMenu";
import BrandLogo from "./BrandLogo";
import { useCart } from "@/components/cart/CartProvider";
import { productCategories } from "@/data/products";

const navLinks = [
  { label: "Shop", href: "/shop" },
  { label: "Send Your Saree", href: "/customization" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

const shopLinks = [
  { label: "Shop All", href: "/shop" },
  ...productCategories.map((c) => ({ label: c.name, href: `/shop?category=${c.id}` })),
];

const navLinkClass =
  "text-xs tracking-widest uppercase text-brown/70 hover:text-brown transition-colors duration-200 relative group";

/** "Shop" with a dropdown of all product categories (hover or keyboard focus). */
function ShopMenu() {
  const [open, setOpen] = useState(false);

  return (
    <div
      className="relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") setOpen(false);
      }}
    >
      <Link href="/shop" aria-haspopup="true" aria-expanded={open} className={`${navLinkClass} flex items-center gap-1`}>
        Shop
        <ChevronDown
          size={12}
          strokeWidth={1.5}
          className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
        <span className="absolute -bottom-0.5 left-0 w-0 h-px bg-brown transition-all duration-300 group-hover:w-full" />
      </Link>

      <AnimatePresence>
        {open && (
          // pt-5 bridges the gap so the menu stays open while moving the mouse down
          <div className="absolute left-1/2 top-full -translate-x-1/2 pt-5">
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="min-w-56 border border-[#E8DDCF] bg-[#F8F5F0] py-2 shadow-sm"
            >
              {shopLinks.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="block whitespace-nowrap px-5 py-2.5 text-xs tracking-widest uppercase text-brown/60 transition-colors hover:bg-beige/50 hover:text-brown"
                >
                  {item.label}
                </Link>
              ))}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { itemCount, openCart } = useCart();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <motion.header
        initial={{ y: -80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="fixed top-0 left-0 right-0 z-40 bg-[#F8F5F0] border-b border-[#E8DDCF]"
      >
        <div className="max-w-7xl mx-auto px-6 lg:px-12">
          <div className="flex items-center justify-between h-18 py-4">
            {/* Logo */}
            <Link
              href="/"
              aria-label="Bhuvan Reweaves home"
              className="hover:opacity-80 transition-opacity"
            >
              <BrandLogo priority />
            </Link>

            {/* Desktop Nav */}
            <nav className="hidden md:flex items-center gap-10">
              {navLinks.map((link) =>
                link.href === "/shop" ? (
                  <ShopMenu key={link.href} />
                ) : (
                  <Link key={link.href} href={link.href} className={navLinkClass}>
                    {link.label}
                    <span className="absolute -bottom-0.5 left-0 w-0 h-px bg-brown transition-all duration-300 group-hover:w-full" />
                  </Link>
                )
              )}
            </nav>

            {/* Right Icons */}
            <div className="flex items-center gap-5">
              {/* Search, Wishlist and Account aren't built yet; they show on
                  larger screens only, where there is room next to the logo */}
              <button
                aria-label="Search"
                className="hidden md:flex text-brown/60 hover:text-brown transition-colors"
              >
                <Search size={18} strokeWidth={1.5} />
              </button>
              <button
                aria-label="Wishlist"
                className="hidden md:flex text-brown/60 hover:text-brown transition-colors"
              >
                <Bookmark size={18} strokeWidth={1.5} />
              </button>
              <button
                aria-label="Account"
                className="hidden md:flex text-brown/60 hover:text-brown transition-colors"
              >
                <User size={18} strokeWidth={1.5} />
              </button>
              <button
                onClick={openCart}
                aria-label={itemCount ? `Cart, ${itemCount} ${itemCount === 1 ? "item" : "items"}` : "Cart"}
                className="relative text-brown/60 hover:text-brown transition-colors"
              >
                <ShoppingBag size={18} strokeWidth={1.5} />
                {itemCount > 0 && (
                  <span className="absolute -top-1.5 -right-2 min-w-4 h-4 px-1 rounded-full bg-brown text-cream text-[9px] leading-4 text-center">
                    {itemCount}
                  </span>
                )}
              </button>
              <button
                aria-label="Open menu"
                className="md:hidden text-brown"
                onClick={() => setMobileOpen(true)}
              >
                <Menu size={20} strokeWidth={1.5} />
              </button>
            </div>
          </div>
        </div>
      </motion.header>

      <MobileMenu open={mobileOpen} onClose={() => setMobileOpen(false)} />
    </>
  );
}
