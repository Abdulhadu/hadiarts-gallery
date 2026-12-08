import type { CanvasPalette } from "@/components/art/placeholder-canvas";

export type SampleWork = {
  slug: string;
  title: string;
  category: "portraits" | "abstract" | "nature";
  medium: string;
  widthIn: number;
  heightIn: number;
  palette: CanvasPalette;
};

export const heroWork: SampleWork = {
  slug: "evening-field",
  title: "Evening field",
  category: "nature",
  medium: "Oil on canvas",
  widthIn: 24,
  heightIn: 30,
  palette: ["#3b2a1d", "#c98b3f", "#6e7d5a", "#e9c98f"],
};

export const featuredWorks: readonly SampleWork[] = [
  {
    slug: "the-gardener",
    title: "The gardener",
    category: "portraits",
    medium: "Oil on canvas",
    widthIn: 16,
    heightIn: 20,
    palette: ["#2f2621", "#a8714b", "#4f5d4a", "#d9b18a"],
  },
  {
    slug: "monsoon-rust",
    title: "Monsoon rust",
    category: "abstract",
    medium: "Oil on canvas",
    widthIn: 30,
    heightIn: 40,
    palette: ["#5a2b18", "#b5652b", "#2e3a40", "#d8a35b"],
  },
  {
    slug: "salt-range-dawn",
    title: "Salt Range at dawn",
    category: "nature",
    medium: "Oil on canvas",
    widthIn: 36,
    heightIn: 24,
    palette: ["#43362c", "#d49a5c", "#8a8f7c", "#f0d6a8"],
  },
  {
    slug: "bruno",
    title: "Bruno",
    category: "portraits",
    medium: "Oil on canvas",
    widthIn: 12,
    heightIn: 16,
    palette: ["#2a2420", "#8b5a35", "#c69b6d", "#5e5448"],
  },
  {
    slug: "indigo-weather",
    title: "Indigo weather",
    category: "abstract",
    medium: "Oil on canvas",
    widthIn: 24,
    heightIn: 36,
    palette: ["#1d2433", "#3f5b8a", "#b5652b", "#c9a45c"],
  },
  {
    slug: "orchard-light",
    title: "Orchard light",
    category: "nature",
    medium: "Oil on canvas",
    widthIn: 20,
    heightIn: 16,
    palette: ["#2f3424", "#97a35e", "#d8b25a", "#5a6b45"],
  },
];

export type CategoryTile = { href: string; title: string; text: string; image: { src: string; alt: string } };

export const categoryTiles: readonly CategoryTile[] = [
  {
    href: "/portraits",
    title: "Portraits",
    text: "Memorial, pet, family and couple portraits painted from your photos.",
    image: { src: "/images/category-portraits.webp", alt: "Oil portrait of a woman holding a sunflower" },
  },
  {
    href: "/abstract",
    title: "Abstract",
    text: "Textured canvases in large sizes, made to anchor a room.",
    image: { src: "/images/category-abstract.webp", alt: "Abstract painting in a carpet-like pattern" },
  },
  {
    href: "/nature",
    title: "Nature",
    text: "Landscapes and nature studies in oil.",
    image: { src: "/images/category-nature.webp", alt: "Oil painting of a tree-lined lane leading to a red roof" },
  },
];

export function formatSize(work: Pick<SampleWork, "widthIn" | "heightIn">): string {
  return `${work.widthIn} × ${work.heightIn} in`;
}
