export interface ProductImage {
  id: number;
  url: string;
  alt: string;
  sortOrder: number;
  isCover: boolean;
}

export interface Product {
  code: string;
  name: string;
  tagline: string | null;
  summary: string | null;
  description: string | null;
  ctaUrl: string | null;
  features: { title: string; description: string }[];
  logoUrl: string | null;
  images: ProductImage[];
  startingPrice: number | null;
}
