import { db } from "@/lib/db";
import type {
  BrandKit,
  DigitalMenu,
  Dish,
  ExportRecord,
  Favorite,
  MediaAsset,
  Menu,
  MenuTemplate,
  PriceHistory,
  Promotion,
  Restaurant,
  Version,
  Category,
} from "@/lib/db";

export const now = () => Date.now();
export const createId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

export const restaurantsRepository = {
  list: () => db.restaurants.filter((item) => !item.deletedAt).toArray(),
  listAll: () => db.restaurants.toArray(),
  get: (id: string) => db.restaurants.get(id),
  put: (value: Restaurant) => db.restaurants.put({ ...value, updatedAt: now() }),
  create: (value: Omit<Restaurant, "id" | "createdAt" | "updatedAt">) =>
    db.restaurants.add({
      ...value,
      id: createId(),
      createdAt: now(),
      updatedAt: now(),
    }),
};

export const categoriesRepository = {
  listByRestaurant: (restaurantId: string) =>
    db.categories.where("restaurantId").equals(restaurantId).filter((item) => !item.deletedAt).toArray(),
  get: (id: string) => db.categories.get(id),
  put: (value: Category) => db.categories.put({ ...value, updatedAt: now() }),
  create: (value: Omit<Category, "id" | "createdAt" | "updatedAt">) =>
    db.categories.add({ ...value, id: createId(), createdAt: now(), updatedAt: now() }),
};

export const dishesRepository = {
  listByRestaurant: (restaurantId: string) =>
    db.dishes.where("restaurantId").equals(restaurantId).filter((item) => !item.deletedAt).toArray(),
  listAll: () => db.dishes.filter((item) => !item.deletedAt).toArray(),
  get: (id: string) => db.dishes.get(id),
  put: (value: Dish) => db.dishes.put({ ...value, updatedAt: now() }),
  create: (value: Omit<Dish, "id" | "createdAt" | "updatedAt">) =>
    db.dishes.add({ ...value, id: createId(), createdAt: now(), updatedAt: now() }),
  updatePrice: async (dishId: string, newPrice: number) => {
    if (!Number.isFinite(newPrice) || newPrice < 0) {
      throw new RangeError("Dish price must be a non-negative number.");
    }

    return db.transaction("rw", db.dishes, db.priceHistory, async () => {
      const dish = await db.dishes.get(dishId);
      if (!dish || dish.deletedAt) throw new Error("Dish not found.");
      if (dish.price === newPrice) return { dish, changed: false };

      const changedAt = now();
      const updatedDish = { ...dish, price: newPrice, updatedAt: changedAt };
      await db.dishes.put(updatedDish);
      await db.priceHistory.add({
        id: createId(),
        dishId,
        oldPrice: dish.price,
        newPrice,
        currency: dish.currency,
        changedAt,
      });
      return { dish: updatedDish, changed: true };
    });
  },
  updatePrices: async (changes: Array<{ dishId: string; newPrice: number }>) => {
    if (!changes.length) return [];
    if (new Set(changes.map(({ dishId }) => dishId)).size !== changes.length) {
      throw new Error("A dish can only be updated once per price batch.");
    }
    if (changes.some(({ newPrice }) => !Number.isFinite(newPrice) || newPrice < 0)) {
      throw new RangeError("Dish prices must be non-negative numbers.");
    }

    return db.transaction("rw", db.dishes, db.priceHistory, async () => {
      const changedAt = now();
      const batchId = createId();
      const updatedDishes: Dish[] = [];
      const historyRows: PriceHistory[] = [];

      for (const { dishId, newPrice } of changes) {
        const dish = await db.dishes.get(dishId);
        if (!dish || dish.deletedAt) throw new Error("A dish in the price batch is unavailable.");
        if (dish.price === newPrice) continue;

        updatedDishes.push({ ...dish, price: newPrice, updatedAt: changedAt });
        historyRows.push({
          id: createId(),
          dishId,
          oldPrice: dish.price,
          newPrice,
          currency: dish.currency,
          changedAt,
          batchId,
        });
      }

      if (updatedDishes.length) {
        await db.dishes.bulkPut(updatedDishes);
        await db.priceHistory.bulkAdd(historyRows);
      }
      return updatedDishes;
    });
  },
  revertPriceBatch: async (batchId: string) =>
    db.transaction("rw", db.dishes, db.priceHistory, async () => {
      const batchRows = await db.priceHistory
        .filter((row) => row.batchId === batchId)
        .toArray();
      if (!batchRows.length || batchRows.some((row) => row.revertedAt !== undefined)) {
        return [];
      }

      const changedAt = now();
      const updatedDishes: Dish[] = [];
      const revertRows: PriceHistory[] = [];

      for (const row of batchRows) {
        const dish = await db.dishes.get(row.dishId);
        if (!dish || dish.deletedAt || dish.price !== row.newPrice) continue;

        updatedDishes.push({ ...dish, price: row.oldPrice, updatedAt: changedAt });
        revertRows.push({
          id: createId(),
          dishId: row.dishId,
          oldPrice: dish.price,
          newPrice: row.oldPrice,
          currency: row.currency,
          changedAt,
        });
      }

      await db.priceHistory.bulkPut(
        batchRows.map((row) => ({ ...row, revertedAt: changedAt })),
      );
      if (updatedDishes.length) {
        await db.dishes.bulkPut(updatedDishes);
        await db.priceHistory.bulkAdd(revertRows);
      }
      return updatedDishes;
    }),
};

export const menusRepository = {
  listByRestaurant: (restaurantId: string) =>
    db.menus.where("restaurantId").equals(restaurantId).filter((item) => !item.deletedAt).toArray(),
  listAll: () => db.menus.filter((item) => !item.deletedAt).toArray(),
  get: (id: string) => db.menus.get(id),
  put: (value: Menu) => db.menus.put({ ...value, updatedAt: now() }),
  create: (value: Omit<Menu, "id" | "createdAt" | "updatedAt">) =>
    db.menus.add({ ...value, id: createId(), createdAt: now(), updatedAt: now() }),
  createFromTemplate: async (value: {
    restaurantId?: string;
    newRestaurantName?: string;
    name: string;
    width: number;
    height: number;
    background: string;
    objects: unknown[];
    objectsJson: string;
  }) =>
    db.transaction("rw", db.restaurants, db.menus, async () => {
      let restaurantId = value.restaurantId;
      if (!restaurantId) {
        const restaurantName = value.newRestaurantName?.trim();
        if (!restaurantName) {
          throw new Error("A restaurant is required to create a menu.");
        }
        restaurantId = createId();
        const timestamp = now();
        await db.restaurants.add({
          id: restaurantId,
          name: restaurantName,
          createdAt: timestamp,
          updatedAt: timestamp,
        });
      } else {
        const restaurant = await db.restaurants.get(restaurantId);
        if (!restaurant || restaurant.deletedAt) {
          throw new Error("The selected restaurant is unavailable.");
        }
      }

      const timestamp = now();
      const menu: Menu = {
        id: createId(),
        restaurantId,
        name: value.name,
        status: "draft",
        width: value.width,
        height: value.height,
        pageJson: [
          {
            width: value.width,
            height: value.height,
            background: value.background,
            objects: value.objects,
            objectsJson: value.objectsJson,
          },
        ],
        createdAt: timestamp,
        updatedAt: timestamp,
      };
      await db.menus.add(menu);
      return menu.id;
    }),
};

type BrandKitUpdate = Partial<
  Pick<
    BrandKit,
    | "name"
    | "logoDataUrl"
    | "primaryColor"
    | "secondaryColor"
    | "accentColors"
    | "headingFont"
    | "bodyFont"
    | "fontFamily"
    | "slogan"
  >
>;

export const brandKits = {
  listByRestaurant: (restaurantId: string) =>
    db.brandKits.where("restaurantId").equals(restaurantId).toArray(),
  get: (id: string) => db.brandKits.get(id),
  put: (value: BrandKit) => db.brandKits.put(value),
  create: (value: Omit<BrandKit, "id" | "createdAt" | "updatedAt">) =>
    db.brandKits.add({ ...value, id: createId(), createdAt: now(), updatedAt: now() }),
  update: async (id: string, value: BrandKitUpdate) => {
    const existing = await db.brandKits.get(id);
    if (!existing) throw new Error("Brand kit not found.");
    return db.brandKits.put({ ...existing, ...value, id, updatedAt: now() });
  },
  remove: (id: string) => db.brandKits.delete(id),
};

export const brandKitsRepository = {
  ...brandKits,
  delete: brandKits.remove,
};

export const mediaAssetsRepository = {
  listByRestaurant: (restaurantId: string) =>
    db.mediaAssets.where("restaurantId").equals(restaurantId).toArray(),
  get: (id: string) => db.mediaAssets.get(id),
  create: (value: Omit<MediaAsset, "id" | "createdAt">) =>
    db.mediaAssets.add({ ...value, id: createId(), createdAt: now() }),
  put: (value: MediaAsset) => db.mediaAssets.put(value),
  delete: (id: string) => db.mediaAssets.delete(id),
};

export const menuTemplatesRepository = {
  list: () => db.menuTemplates.toArray(),
  get: (id: string) => db.menuTemplates.get(id),
  put: (value: MenuTemplate) => db.menuTemplates.put(value),
};

export const favoritesRepository = {
  list: () => db.favorites.toArray(),
  getByKey: (kind: Favorite["kind"], refId: string) =>
    db.favorites.where("[kind+refId]").equals([kind, refId]).first(),
  toggle: async (kind: Favorite["kind"], refId: string) => {
    const existing = await db.favorites.where("[kind+refId]").equals([kind, refId]).first();
    if (existing) {
      await db.favorites.delete(existing.id);
      return false;
    }
    await db.favorites.add({ id: createId(), kind, refId });
    return true;
  },
};

export const versionsRepository = {
  listByMenu: (menuId: string) =>
    db.versions.where("menuId").equals(menuId).reverse().sortBy("createdAt"),
  create: (value: Omit<Version, "id" | "createdAt">) =>
    db.versions.add({ ...value, id: createId(), createdAt: now() }),
  prune: async (menuId: string, keep = 30) => {
    const rows = await db.versions.where("menuId").equals(menuId).reverse().sortBy("createdAt");
    if (rows.length > keep) {
      await db.versions.bulkDelete(rows.slice(keep).map((row) => row.id));
    }
  },
};

export const priceHistoryRepository = {
  listByDish: (dishId: string) =>
    db.priceHistory.where("dishId").equals(dishId).reverse().sortBy("changedAt"),
  listAll: () => db.priceHistory.toArray(),
  create: (value: Omit<PriceHistory, "id" | "changedAt">) =>
    db.priceHistory.add({ ...value, id: createId(), changedAt: now() }),
};

export const promotionsRepository = {
  listByRestaurant: (restaurantId: string) =>
    db.promotions.where("restaurantId").equals(restaurantId).toArray(),
  put: (value: Promotion) => db.promotions.put(value),
  create: (value: Omit<Promotion, "id">) =>
    db.promotions.add({ ...value, id: createId() }),
  delete: (id: string) => db.promotions.delete(id),
};

export const digitalMenusRepository = {
  listByMenu: (menuId: string) =>
    db.digitalMenus.where("menuId").equals(menuId).reverse().sortBy("createdAt"),
  put: (value: DigitalMenu) => db.digitalMenus.put({ ...value, updatedAt: now() }),
  create: (value: Omit<DigitalMenu, "id" | "createdAt" | "updatedAt">) =>
    db.digitalMenus.add({ ...value, id: createId(), createdAt: now(), updatedAt: now() }),
};

export const exportsRepository = {
  listByMenu: (menuId: string) =>
    db.exports.where("menuId").equals(menuId).reverse().sortBy("createdAt"),
  create: (value: Omit<ExportRecord, "id" | "createdAt">) =>
    db.exports.add({ ...value, id: createId(), createdAt: now() }),
};
