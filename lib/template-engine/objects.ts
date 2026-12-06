export interface FabricObjectJSON {
  type: string;
  [key: string]: unknown;
}

export interface MenuPageJSON {
  width: number;
  height: number;
  background: string;
  objects: FabricObjectJSON[];
  objectsJson?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isFabricObject(value: unknown): value is FabricObjectJSON {
  return isRecord(value) && typeof value.type === "string";
}

function requireFabricObjects(value: unknown[]): FabricObjectJSON[] {
  if (!value.every(isFabricObject)) {
    throw new Error("Menu page data contains an invalid Fabric.js object.");
  }
  return value;
}

export function parseFabricObjects(objectsJson: string): FabricObjectJSON[] {
  let parsed: unknown;

  try {
    parsed = JSON.parse(objectsJson);
  } catch {
    throw new Error("Template object data is not valid JSON.");
  }

  if (!Array.isArray(parsed)) {
    throw new Error("Template object data must be an array of Fabric.js objects.");
  }

  return requireFabricObjects(parsed);
}

export function getMenuPage(
  pageJson: unknown[],
  width: number,
  height: number,
): MenuPageJSON {
  const firstPage = pageJson[0];

  if (Array.isArray(firstPage)) {
    return {
      width,
      height,
      background: "#ffffff",
      objects: requireFabricObjects(firstPage),
    };
  }

  if (isRecord(firstPage)) {
    const pageWidth = typeof firstPage.width === "number" ? firstPage.width : width;
    const pageHeight = typeof firstPage.height === "number" ? firstPage.height : height;
    const background =
      typeof firstPage.background === "string" ? firstPage.background : "#ffffff";

    if (typeof firstPage.objectsJson === "string") {
      return {
        width: pageWidth,
        height: pageHeight,
        background,
        objects: parseFabricObjects(firstPage.objectsJson),
        objectsJson: firstPage.objectsJson,
      };
    }

    if (Array.isArray(firstPage.objects)) {
      return {
        width: pageWidth,
        height: pageHeight,
        background,
        objects: requireFabricObjects(firstPage.objects),
      };
    }

  }

  return { width, height, background: "#ffffff", objects: [] };
}
