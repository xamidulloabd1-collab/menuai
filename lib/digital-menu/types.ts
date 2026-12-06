import type { Category, Dish, Restaurant } from "@/lib/db";

export type DigitalMenuTheme = "modern" | "minimal" | "luxury";
export type DigitalMenuLanguage = "uz" | "ru" | "en";

export interface DigitalMenuConfig {
  showImages: boolean;
  showDescriptions: boolean;
  showPrices: boolean;
  theme: DigitalMenuTheme;
  language: DigitalMenuLanguage;
}

export interface DigitalMenuData {
  restaurant: Restaurant;
  categories: Category[];
  dishes: Dish[];
}

export interface DigitalMenuLabels {
  searchPlaceholder: string;
  uncategorized: string;
  noResults: string;
  phone: string;
  address: string;
  hours: string;
}
