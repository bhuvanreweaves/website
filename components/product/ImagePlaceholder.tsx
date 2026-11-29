import Image from "next/image";

/** Shown in an image frame while a product has no photos yet (faded brand mark). */
export function ImagePlaceholder({ size = 56 }: { size?: number }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
      <Image src="/brand/br-mark.png" alt="" width={size} height={size} className="opacity-15" />
    </div>
  );
}
