import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Customize Your Own Saree — Shirt or Kurta",
  description:
    "Send us your own saree and we will handcraft it into a shirt or kurta made to your size. Keep the memories, wear them again.",
};

export default function CustomizationLayout({ children }: { children: React.ReactNode }) {
  return children;
}
