import {
  isProductCategory,
  type Product,
  type ProductCategory,
  type ProductVariant,
  type Fabric,
  type Size,
} from "@/data/products";
import {
  MEDUSA_BACKEND_URL,
  MEDUSA_PUBLISHABLE_KEY,
  MEDUSA_REGION_ID,
} from "@/lib/medusa-config";
import { SHIPPING_SUMMARY } from "@/lib/site-info";

const BACKEND_URL = MEDUSA_BACKEND_URL;
const PUB_KEY = MEDUSA_PUBLISHABLE_KEY;

// region_id makes Medusa return each variant's price in that region (INR)
const FIELDS =
  `region_id=${MEDUSA_REGION_ID}&fields=%2Bvariants.calculated_price,*categories,%2Bvariants.options,%2Bvariants.options.option,%2Bimages,%2Btags,%2Bmetadata,%2Bvariants.inventory_quantity,%2Bvariants.manage_inventory`;

async function medusaFetch(path: string) {
  const res = await fetch(`${BACKEND_URL}${path}`, {
    headers: {
      "x-publishable-api-key": PUB_KEY,
      "Content-Type": "application/json",
    },
  });
  if (!res.ok) throw new Error(`Medusa API error: ${res.status}`);
  return res.json();
}

// Product detail fields typed in the Medusa admin (saved in product metadata).
// Empty fields are left out.
type FieldList = [key: string, label: string][];

// Main details, shown next to the product name and price
const MAIN_FIELDS: FieldList = [
  ["product_code", "Product Code"],
  ["color", "Color"],
  ["size", "Size"],
  ["length", "Length"],
];

// Shown below, under "Additional Details"
const ADDITIONAL_FIELDS: FieldList = [
  ["fabric", "Fabric"],
  ["material", "Material"],
  ["fit", "Fit"],
  ["collar", "Collar"],
  ["body_color", "Body Color"],
  ["border_color", "Border Color"],
  ["neckline", "Neckline"],
];

function filledFields(meta: Record<string, unknown>, fields: FieldList) {
  return fields.flatMap(([key, label]) => {
    const raw = meta[key];
    const value = typeof raw === "string" ? raw.trim() : "";
    return value ? [{ label, value }] : [];
  });
}

function mapMedusaProduct(p: any): Product {
  const meta = p.metadata || {};

  // One entry per Medusa variant: its ID (for the cart), size and price.
  // Prices are in rupees (Medusa stores ₹2,949 as 2949).
  const variants: ProductVariant[] = (p.variants || []).map((v: any) => {
    const sizeOption = v.options?.find((o: any) => o.option?.title?.toLowerCase() === "size");
    return {
      id: v.id,
      size: (sizeOption?.value as Size) ?? null,
      price: v.calculated_price?.calculated_amount ?? 0,
      // Medusa counts down pieces left as orders come in (only when stock is tracked)
      stock: v.manage_inventory ? Math.max(0, Number(v.inventory_quantity ?? 0)) : null,
    };
  });
  const pricedVariants = variants.filter((v) => v.price > 0);
  // Lowest size price, shown on product cards
  const price = pricedVariants.length ? Math.min(...pricedVariants.map((v) => v.price)) : 0;
  const sizes: Size[] = variants.map((v) => v.size).filter((s): s is Size => s !== null);

  const images: string[] = [];
  if (p.thumbnail) images.push(p.thumbnail);
  (p.images || []).forEach((img: any) => {
    if (img.url && !images.includes(img.url)) images.push(img.url);
  });

  const tags: string[] = (p.tags || []).map((t: any) => t.value as string);

  // The category chosen in the Medusa admin (first one if several)
  const medusaCategory = (p.categories || [])
    .map((c: any) => c.handle)
    .find(isProductCategory);
  const category: ProductCategory = medusaCategory ?? "shirts";

  return {
    id: p.id,
    slug: p.handle,
    name: p.title,
    category,
    price,
    originalPrice: meta.original_price ? Number(meta.original_price) : undefined,
    // Only the admin's "Short description"; Medusa's own long description is not shown.
    description: typeof meta.short_description === "string" ? meta.short_description.trim() : "",
    mainDetails: filledFields(meta, MAIN_FIELDS),
    details: filledFields(meta, ADDITIONAL_FIELDS),
    // Card label, e.g. "COTTON". Veshtis fill in "Material" instead of "Fabric".
    fabric: (meta.fabric || meta.material || "Cotton") as Fabric,
    shippingInfo:
      meta.shipping_info || SHIPPING_SUMMARY,
    sizes,
    variants,
    images,
    isNew: meta.is_new === "true",
    isBestseller: meta.is_bestseller === "true",
  };
}

export async function fetchProducts(): Promise<Product[]> {
  try {
    const data = await medusaFetch(`/store/products?${FIELDS}`);
    return (data.products || []).map(mapMedusaProduct);
  } catch (e) {
    console.error("fetchProducts error:", e);
    return [];
  }
}

export async function fetchProductBySlug(slug: string): Promise<Product | null> {
  try {
    const data = await medusaFetch(
      `/store/products?handle=${slug}&${FIELDS}`
    );
    if (!data.products?.length) return null;
    return mapMedusaProduct(data.products[0]);
  } catch (e) {
    console.error("fetchProductBySlug error:", e);
    return null;
  }
}
