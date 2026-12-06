import Dexie, { type EntityTable } from "dexie";

export interface Restaurant {
  id: string;
  name: string;
  description?: string;
  address?: string;
  phone?: string;
  hours?: string;
  logoDataUrl?: string;
  createdAt: number;
  updatedAt: number;
  deletedAt?: number;
}

export interface Category {
  id: string;
  restaurantId: string;
  name: string;
  sortOrder: number;
  createdAt: number;
  updatedAt: number;
  deletedAt?: number;
}

export interface Dish {
  id: string;
  restaurantId: string;
  categoryId: string;
  name: string;
  description?: string;
  descUz?: string;
  descRu?: string;
  descEn?: string;
  price: number;
  currency: string;
  weight?: string;
  imageDataUrl?: string;
  available: boolean;
  featured?: boolean;
  createdAt: number;
  updatedAt: number;
  deletedAt?: number;
}

export interface Menu {
  id: string;
  restaurantId: string;
  name: string;
  status: "draft" | "active" | "archived";
  pageJson: unknown[];
  width: number;
  height: number;
  createdAt: number;
  updatedAt: number;
  deletedAt?: number;
}

export interface BrandKit {
  id: string;
  restaurantId: string;
  name: string;
  logoDataUrl?: string;
  primaryColor: string;
  secondaryColor: string;
  accentColors: string[];
  headingFont: string;
  bodyFont: string;
  fontFamily?: string;
  slogan?: string;
  createdAt: number;
  updatedAt: number;
}

export interface MediaAsset {
  id: string;
  restaurantId: string;
  name: string;
  type: "image" | "logo" | "background" | "icon";
  dataUrl: string;
  width: number;
  height: number;
  size: number;
  favorite: boolean;
  createdAt: number;
}

export interface MenuTemplate {
  id: string;
  slug: string;
  titleUz: string;
  titleRu: string;
  titleEn: string;
  category: "uzbek" | "fastfood" | "premium" | "cafe" | "special";
  width: number;
  height: number;
  palette: string[];
  fontPair: [string, string];
  pageJson: unknown[];
  thumbnailDataUrl?: string;
}

export interface Favorite {
  id: string;
  kind: "dish" | "menu" | "template";
  refId: string;
}

export interface Version {
  id: string;
  menuId: string;
  snapshotJson: string;
  label: string;
  createdAt: number;
}

export interface PriceHistory {
  id: string;
  dishId: string;
  oldPrice: number;
  newPrice: number;
  currency: string;
  changedAt: number;
  batchId?: string;
  revertedAt?: number;
}

export interface Promotion {
  id: string;
  restaurantId: string;
  title: string;
  dishIds: string[];
  promoPrice: number;
  originalPrice: number;
  startDate: number;
  endDate: number;
  badge: string;
}

export interface DigitalMenu {
  id: string;
  menuId: string;
  configJson: string;
  createdAt: number;
  updatedAt: number;
}

export interface ExportRecord {
  id: string;
  menuId: string;
  format: "pdf" | "png" | "jpg" | "html";
  pageCount: number;
  createdAt: number;
}

class MenuAiDatabase extends Dexie {
  restaurants!: EntityTable<Restaurant, "id">;
  categories!: EntityTable<Category, "id">;
  dishes!: EntityTable<Dish, "id">;
  menus!: EntityTable<Menu, "id">;
  brandKits!: EntityTable<BrandKit, "id">;
  mediaAssets!: EntityTable<MediaAsset, "id">;
  menuTemplates!: EntityTable<MenuTemplate, "id">;
  favorites!: EntityTable<Favorite, "id">;
  versions!: EntityTable<Version, "id">;
  priceHistory!: EntityTable<PriceHistory, "id">;
  promotions!: EntityTable<Promotion, "id">;
  digitalMenus!: EntityTable<DigitalMenu, "id">;
  exports!: EntityTable<ExportRecord, "id">;

  constructor() {
    super("MenuAI");

    this.version(1).stores({
      restaurants: "id, name, createdAt, updatedAt, deletedAt",
      categories: "id, restaurantId, name, sortOrder, createdAt, updatedAt, deletedAt",
      dishes: "id, restaurantId, categoryId, name, price, currency, available, featured, createdAt, updatedAt, deletedAt",
      menus: "id, restaurantId, name, status, createdAt, updatedAt, deletedAt",
    });

    this.version(2)
      .stores({
        restaurants: "id, name, createdAt, updatedAt, deletedAt",
        categories: "id, restaurantId, name, sortOrder, createdAt, updatedAt, deletedAt",
        dishes: "id, restaurantId, categoryId, name, price, currency, available, featured, createdAt, updatedAt, deletedAt",
        menus: "id, restaurantId, name, status, createdAt, updatedAt, deletedAt",
        brandKits: "id, restaurantId, name, createdAt",
        mediaAssets: "id, restaurantId, name, type, favorite, createdAt",
        menuTemplates: "id, slug, titleUz, titleRu, titleEn, category",
        favorites: "id, kind, refId, &[kind+refId]",
        versions: "id, menuId, createdAt",
        priceHistory: "id, dishId, changedAt",
        promotions: "id, restaurantId, startDate, endDate",
        digitalMenus: "id, menuId, createdAt, updatedAt",
        exports: "id, menuId, format, createdAt",
      })
      .upgrade(() => Promise.resolve());
  }
}

export const db = new MenuAiDatabase();
