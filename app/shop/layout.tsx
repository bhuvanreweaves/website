import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Shop — Shirts, Dhotis, Kurtas & Thalaivan x Thalaivi",
  description:
    "Browse shirts, dhotis, kurtas and the Thalaivan x Thalaivi collection, handcrafted from silk, cotton, Kanjivaram and Banarasi sarees. Every piece is one of a kind.",
};

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return children;
}
