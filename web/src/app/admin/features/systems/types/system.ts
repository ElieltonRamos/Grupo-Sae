export interface SystemImage {
  id: number;
  url: string;
  alt: string;
  sortOrder: number;
  isCover: boolean;
}

export interface Installer {
  id: number;
  name: string;
  version: string | null;
  size: number;
  updatedAt: string;
}

export interface System {
  id: number;
  code: string;
  name: string;
  logoUrl: string | null;
  tagline: string | null;
  summary: string | null;
  description: string | null;
  features: { title: string; description: string }[];
  ctaUrl: string | null;
  sortOrder: number;
  installSteps: { title: string; description: string }[];
  images: SystemImage[];
  active: boolean;
  published: boolean;
}

export interface Page<T> {
  data: T[];
  total: number;
  page: number;
  totalPages: number;
}