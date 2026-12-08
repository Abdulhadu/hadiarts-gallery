export const CATEGORIES = {
  portraits: {
    name: "Portraits",
    intro: "Memorial, pet, family and couple portraits, painted in oil from photographs.",
  },
  abstract: { name: "Abstract", intro: "Color, pattern and surreal figures on large canvases." },
  nature: { name: "Nature", intro: "Landscapes, village scenes and animals in their surroundings." },
} as const;

export type CategorySlug = keyof typeof CATEGORIES;
