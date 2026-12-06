import { useCallback } from "react";
import type { MenuTemplate } from "@/content/templates";
import { parseFabricObjects } from "@/lib/template-engine/objects";
import { menusRepository, restaurantsRepository } from "@/lib/repos";

interface CreateTemplateMenuInput {
  restaurantId?: string;
  newRestaurantName?: string;
  template: MenuTemplate;
  name: string;
}

export function useTemplateRepository() {
  const listRestaurants = useCallback(() => restaurantsRepository.list(), []);
  const createMenu = useCallback(async (input: CreateTemplateMenuInput) => {
    const objects = parseFabricObjects(input.template.objectsJson);
    return menusRepository.createFromTemplate({
      restaurantId: input.restaurantId,
      newRestaurantName: input.newRestaurantName,
      name: input.name,
      width: input.template.width,
      height: input.template.height,
      background: input.template.background,
      objects,
      objectsJson: input.template.objectsJson,
    });
  }, []);

  return { listRestaurants, createMenu };
}
