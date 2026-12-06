"use client";

import Link from "next/link";
import Image from "next/image";
import {
  ActiveSelection,
  Canvas as FabricCanvas,
  Circle,
  FabricImage,
  FabricObject,
  FabricText,
  IText,
  Rect,
  Textbox,
} from "fabric";
import { Palette, Printer, QrCode } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { Toaster, toast } from "sonner";
import type { BrandKit, Menu } from "@/lib/db";
import { brandKits, menusRepository } from "@/lib/repos";
import { generateQrDataUrl } from "@/lib/qr/generate";
import { getMenuPage } from "@/lib/template-engine/objects";

interface MenuEditorProps {
  menuId: string;
}

interface EditorLayer {
  object: FabricObject;
  index: number;
  name: string;
  kind: "textLayer" | "shapeLayer" | "imageLayer";
  icon: string;
}

type SaveStatus = "saving" | "saved" | "error";
type HistoryState = {
  undo: string[];
  redo: string[];
  lastSnapshot: string;
  restoring: boolean;
  suppressEvents: boolean;
};

const FONT_FAMILIES = [
  "Inter",
  "Manrope",
  "Montserrat",
  "Playfair Display",
  "Cormorant Garamond",
  "Noto Sans",
  "Noto Serif",
  "Arial",
  "Georgia",
];

FabricObject.customProperties = Array.from(
  new Set([...FabricObject.customProperties, "name"]),
);

function isTextObject(
  object: FabricObject | null | undefined,
): object is IText | FabricText | Textbox {
  return (
    object !== null &&
    object !== undefined &&
    (object.type === "i-text" || object.type === "textbox" || object.type === "text")
  );
}

function isShapeObject(object: FabricObject): boolean {
  return (
    object instanceof Rect ||
    object instanceof Circle ||
    object.type === "rect" ||
    object.type === "circle" ||
    object.type === "ellipse" ||
    object.type === "line"
  );
}

function isFormControl(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    target.closest("input, textarea, select, [contenteditable='true']") !== null
  );
}

function colorInputValue(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  return /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
}

function isHeadingText(object: IText | FabricText | Textbox): boolean {
  const name = object.get("name");
  if (typeof name === "string" && /heading|title/i.test(name)) return true;
  const fontSize = typeof object.fontSize === "number" ? object.fontSize : 0;
  return fontSize >= 32 || (object.fontWeight === "bold" && fontSize >= 24);
}

function layerDetails(
  object: FabricObject,
  index: number,
  labels: { text: string; shape: string; image: string },
): Omit<EditorLayer, "object"> {
  if (object instanceof FabricImage || object.type === "image") {
    const name = object.get("name");
    return {
      index,
      name: typeof name === "string" && name.trim()
        ? name
        : `${labels.image} ${index + 1}`,
      kind: "imageLayer",
      icon: "I",
    };
  }
  if (isTextObject(object)) {
    const text = object.text.split(/\r?\n/)[0]?.trim();
    return {
      index,
      name: text || `${labels.text} ${index + 1}`,
      kind: "textLayer",
      icon: "T",
    };
  }

  const customName = object.get("name");
  return {
    index,
    name: typeof customName === "string" && customName.trim()
      ? customName
      : `${labels.shape} ${index + 1}`,
    kind: "shapeLayer",
    icon: "S",
  };
}

export function MenuEditor({ menuId }: MenuEditorProps) {
  const locale = useLocale();
  const t = useTranslations("pages.templates");
  const brandKitT = useTranslations("brandKit");
  const printStudioT = useTranslations("printStudio");
  const qrT = useTranslations("qr");
  const canvasElementRef = useRef<HTMLCanvasElement | null>(null);
  const canvasRef = useRef<FabricCanvas | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const menuRef = useRef<Menu | null>(null);
  const pageRef = useRef<ReturnType<typeof getMenuPage> | null>(null);
  const clipboardRef = useRef<FabricObject[]>([]);
  const editRevisionRef = useRef(0);
  const historyRef = useRef<HistoryState>({
    undo: [],
    redo: [],
    lastSnapshot: "",
    restoring: false,
    suppressEvents: false,
  });

  const [menu, setMenu] = useState<Menu | null>(null);
  const [layers, setLayers] = useState<EditorLayer[]>([]);
  const [selectedObject, setSelectedObject] = useState<FabricObject | null>(null);
  const [selectedCount, setSelectedCount] = useState(0);
  const [selectionRevision, setSelectionRevision] = useState(0);
  const [ready, setReady] = useState(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [error, setError] = useState("");
  const [brandKitDialogOpen, setBrandKitDialogOpen] = useState(false);
  const [availableBrandKits, setAvailableBrandKits] = useState<BrandKit[]>([]);
  const [loadingBrandKits, setLoadingBrandKits] = useState(false);
  const [brandKitError, setBrandKitError] = useState("");
  const [qrDialogOpen, setQrDialogOpen] = useState(false);
  const [qrText, setQrText] = useState("");
  const [qrColorDark, setQrColorDark] = useState("#000000");
  const [qrColorLight, setQrColorLight] = useState("#ffffff");
  const [insertingQr, setInsertingQr] = useState(false);

  useEffect(() => {
    let active = true;
    setReady(false);
    setError("");
    setMenu(null);

    menusRepository
      .get(menuId)
      .then((record) => {
        if (!active) return;
        if (!record || record.deletedAt) {
          setError(t("saveError"));
          setSaveStatus("error");
          return;
        }
        menuRef.current = record;
        setMenu(record);
      })
      .catch(() => {
        if (active) {
          setError(t("saveError"));
          setSaveStatus("error");
        }
      });

    return () => {
      active = false;
    };
  }, [menuId, t]);

  const refreshLayers = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setLayers(
      canvas
        .getObjects()
        .map((object, index) => ({
          object,
          ...layerDetails(object, index, {
            text: t("textLayer"),
            shape: t("shapeLayer"),
            image: t("imageLayer"),
          }),
        }))
        .reverse(),
    );
  }, [t]);

  const refreshSelection = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setSelectedObject(canvas.getActiveObject() ?? null);
    setSelectedCount(canvas.getActiveObjects().length);
    setSelectionRevision((revision) => revision + 1);
  }, []);

  const persistCanvas = useCallback(async () => {
    const canvas = canvasRef.current;
    const currentMenu = menuRef.current;
    const page = pageRef.current;
    if (!canvas || !currentMenu || !page) return;

    const revisionAtStart = editRevisionRef.current;
    setSaveStatus("saving");
    setError("");
    try {
      const serialized = canvas.toJSON();
      const background =
        typeof canvas.backgroundColor === "string"
          ? canvas.backgroundColor
          : page.background;
      const updatedPage = {
        ...page,
        background,
        objects: serialized.objects,
        objectsJson: JSON.stringify(serialized.objects),
      };
      const updatedMenu: Menu = {
        ...currentMenu,
        pageJson: [updatedPage],
      };
      await menusRepository.put(updatedMenu);
      menuRef.current = updatedMenu;
      pageRef.current = updatedPage;
      if (revisionAtStart === editRevisionRef.current) {
        setSaveStatus("saved");
      }
    } catch {
      setSaveStatus("error");
      setError(t("saveError"));
    }
  }, [t]);

  const scheduleAutosave = useCallback(() => {
    editRevisionRef.current += 1;
    setSaveStatus("saving");
    setError("");
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = window.setTimeout(() => {
      saveTimerRef.current = null;
      void persistCanvas();
    }, 2000);
  }, [persistCanvas]);

  const captureHistory = useCallback(() => {
    const canvas = canvasRef.current;
    const history = historyRef.current;
    if (!canvas || history.restoring || history.suppressEvents) return;
    const currentSnapshot = JSON.stringify(canvas.toJSON());
    if (!history.lastSnapshot || history.lastSnapshot === currentSnapshot) return;

    history.undo.push(history.lastSnapshot);
    if (history.undo.length > 60) history.undo.shift();
    history.redo = [];
    history.lastSnapshot = currentSnapshot;
  }, []);

  const markCanvasChanged = useCallback(() => {
    const history = historyRef.current;
    if (history.restoring || history.suppressEvents) return;
    captureHistory();
    refreshLayers();
    refreshSelection();
    scheduleAutosave();
  }, [captureHistory, refreshLayers, refreshSelection, scheduleAutosave]);

  const restoreSnapshot = useCallback(
    async (snapshot: string) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const history = historyRef.current;
      history.restoring = true;
      try {
        await canvas.loadFromJSON(JSON.parse(snapshot));
        canvas.discardActiveObject();
        canvas.requestRenderAll();
        history.lastSnapshot = JSON.stringify(canvas.toJSON());
        refreshLayers();
        refreshSelection();
        scheduleAutosave();
      } catch {
        setSaveStatus("error");
        setError(t("saveError"));
      } finally {
        history.restoring = false;
      }
    },
    [refreshLayers, refreshSelection, scheduleAutosave, t],
  );

  const undo = useCallback(async () => {
    const history = historyRef.current;
    if (!history.undo.length) return;
    const previousSnapshot = history.undo.pop();
    if (!previousSnapshot) return;
    history.redo.push(history.lastSnapshot);
    await restoreSnapshot(previousSnapshot);
  }, [restoreSnapshot]);

  const redo = useCallback(async () => {
    const history = historyRef.current;
    if (!history.redo.length) return;
    const nextSnapshot = history.redo.pop();
    if (!nextSnapshot) return;
    history.undo.push(history.lastSnapshot);
    await restoreSnapshot(nextSnapshot);
  }, [restoreSnapshot]);

  const copySelection = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const objects = canvas.getActiveObjects();
    if (!objects.length) return;
    try {
      clipboardRef.current = await Promise.all(objects.map((object) => object.clone()));
    } catch {
      setError(t("clipboardError"));
    }
  }, [t]);

  const mutateAsOneChange = useCallback(
    (mutation: () => void) => {
      const history = historyRef.current;
      history.suppressEvents = true;
      try {
        mutation();
      } finally {
        history.suppressEvents = false;
      }
      markCanvasChanged();
    },
    [markCanvasChanged],
  );

  async function openBrandKitDialog() {
    const currentMenu = menuRef.current;
    if (!currentMenu) return;
    setBrandKitDialogOpen(true);
    setBrandKitError("");
    setLoadingBrandKits(true);
    try {
      setAvailableBrandKits(await brandKits.listByRestaurant(currentMenu.restaurantId));
    } catch {
      setBrandKitError(brandKitT("loadError"));
    } finally {
      setLoadingBrandKits(false);
    }
  }

  async function applyBrandKit(kit: BrandKit) {
    const canvas = canvasRef.current;
    if (!canvas) return;

    try {
      if (kit.logoDataUrl && !/^data:image\//i.test(kit.logoDataUrl)) {
        throw new Error("Brand kit logo must be an embedded image.");
      }

      mutateAsOneChange(() => {
        const existingLogos = canvas
          .getObjects()
          .filter((object) => object.get("name") === "brand-kit-logo");
        canvas.remove(...existingLogos);
        canvas.getObjects().filter(isTextObject).forEach((object) => {
          object.set({ fill: isHeadingText(object) ? kit.primaryColor : kit.secondaryColor });
        });
        canvas.discardActiveObject();
        canvas.requestRenderAll();
      });

      if (kit.logoDataUrl) {
        const image = await FabricImage.fromURL(kit.logoDataUrl);
        const width = image.width || 1;
        const height = image.height || 1;
        const scale = Math.min(128 / width, 128 / height, 1);
        image.set({
          left: 24,
          top: 24,
          scaleX: scale,
          scaleY: scale,
          name: "brand-kit-logo",
        });
        canvas.add(image);
        canvas.requestRenderAll();
      }

      setBrandKitDialogOpen(false);
      toast.success(brandKitT("applied"));
    } catch {
      toast.error(brandKitT("applyError"));
    }
  }

  const pasteSelection = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas || !clipboardRef.current.length) return;
    try {
      const objects = await Promise.all(
        clipboardRef.current.map((object) => object.clone()),
      );
      mutateAsOneChange(() => {
        objects.forEach((object) => {
          object.set({
            left: object.left + 20,
            top: object.top + 20,
          });
        });
        canvas.add(...objects);
        canvas.discardActiveObject();
        if (objects.length === 1) {
          canvas.setActiveObject(objects[0]);
        } else {
          canvas.setActiveObject(new ActiveSelection(objects, { canvas }));
        }
        canvas.requestRenderAll();
      });
    } catch {
      setError(t("clipboardError"));
    }
  }, [mutateAsOneChange, t]);

  const duplicateSelection = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const activeObjects = canvas.getActiveObjects();
    if (!activeObjects.length) return;
    try {
      const objects = await Promise.all(
        activeObjects.map((object) => object.clone()),
      );
      mutateAsOneChange(() => {
        objects.forEach((object) => {
          object.set({
            left: object.left + 20,
            top: object.top + 20,
          });
        });
        canvas.add(...objects);
        canvas.discardActiveObject();
        if (objects.length === 1) {
          canvas.setActiveObject(objects[0]);
        } else {
          canvas.setActiveObject(new ActiveSelection(objects, { canvas }));
        }
        canvas.requestRenderAll();
      });
    } catch {
      setError(t("clipboardError"));
    }
  }, [mutateAsOneChange, t]);

  useEffect(() => {
    if (!menu || !canvasElementRef.current) return;
    let active = true;
    const page = getMenuPage(menu.pageJson, menu.width, menu.height);
    const canvas = new FabricCanvas(canvasElementRef.current, {
      width: page.width,
      height: page.height,
      backgroundColor: page.background,
      preserveObjectStacking: true,
      selection: true,
    });
    canvasRef.current = canvas;
    pageRef.current = page;
    historyRef.current = {
      undo: [],
      redo: [],
      lastSnapshot: "",
      restoring: false,
      suppressEvents: false,
    };

    const onSelectionChange = () => {
      refreshSelection();
    };
    const onCanvasChange = () => {
      markCanvasChanged();
    };

    canvas
      .loadFromJSON({ objects: page.objects })
      .then(async () => {
        if (!active) return;
        canvas.requestRenderAll();
        historyRef.current.lastSnapshot = JSON.stringify(canvas.toJSON());

        const query = new URLSearchParams(window.location.search);
        const qrData = query.get("qrData");
        let insertedQr = false;
        if (query.get("insertQr") === "1" && qrData) {
          try {
            if (!/^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(qrData)) {
              throw new Error("The QR image must be an embedded PNG data URL.");
            }
            const image = await FabricImage.fromURL(qrData);
            if (!active) return;
            const width = image.width || 1;
            const height = image.height || 1;
            image.set({
              left: 50,
              top: 50,
              scaleX: 150 / width,
              scaleY: 150 / height,
              name: "QR Code",
            });
            canvas.add(image);
            insertedQr = true;
            const url = new URL(window.location.href);
            url.searchParams.delete("insertQr");
            url.searchParams.delete("qrData");
            window.history.replaceState(
              window.history.state,
              "",
              `${url.pathname}${url.search}${url.hash}`,
            );
          } catch {
            toast.error(qrT("insertError"));
          }
        }

        canvas.on("selection:created", onSelectionChange);
        canvas.on("selection:updated", onSelectionChange);
        canvas.on("selection:cleared", onSelectionChange);
        canvas.on("object:modified", onCanvasChange);
        canvas.on("object:added", onCanvasChange);
        canvas.on("object:removed", onCanvasChange);
        refreshLayers();
        refreshSelection();
        if (insertedQr) markCanvasChanged();
        setReady(true);
      })
      .catch(() => {
        if (active) {
          setSaveStatus("error");
          setError(t("saveError"));
        }
      });

    return () => {
      active = false;
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      canvas.off("selection:created", onSelectionChange);
      canvas.off("selection:updated", onSelectionChange);
      canvas.off("selection:cleared", onSelectionChange);
      canvas.off("object:modified", onCanvasChange);
      canvas.off("object:added", onCanvasChange);
      canvas.off("object:removed", onCanvasChange);
      void canvas.dispose();
      if (canvasRef.current === canvas) canvasRef.current = null;
    };
  }, [menu, markCanvasChanged, qrT, refreshLayers, refreshSelection, t]);

  useEffect(() => {
    if (!ready) return;

    function onKeyDown(event: KeyboardEvent) {
      if (isFormControl(event.target)) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const activeObject = canvas.getActiveObject();
      if (activeObject instanceof IText && activeObject.isEditing) return;

      const key = event.key.toLowerCase();
      const modifier = event.ctrlKey || event.metaKey;

      if (modifier && key === "z") {
        event.preventDefault();
        void (event.shiftKey ? redo() : undo());
        return;
      }
      if (modifier && key === "c") {
        event.preventDefault();
        void copySelection();
        return;
      }
      if (modifier && key === "v") {
        event.preventDefault();
        void pasteSelection();
        return;
      }
      if (modifier && key === "d") {
        event.preventDefault();
        void duplicateSelection();
        return;
      }
      if (key === "escape") {
        canvas.discardActiveObject();
        canvas.requestRenderAll();
        refreshSelection();
        return;
      }
      if (key === "delete" || key === "backspace") {
        const selected = canvas.getActiveObjects();
        if (!selected.length) return;
        event.preventDefault();
        canvas.discardActiveObject();
        mutateAsOneChange(() => {
          canvas.remove(...selected);
          canvas.requestRenderAll();
        });
        return;
      }

      const movements: Record<string, [number, number]> = {
        arrowleft: [-1, 0],
        arrowright: [1, 0],
        arrowup: [0, -1],
        arrowdown: [0, 1],
      };
      const movement = movements[key];
      if (!movement || !activeObject) return;
      event.preventDefault();
      const distance = event.shiftKey ? 10 : 1;
      activeObject.set({
        left: activeObject.left + movement[0] * distance,
        top: activeObject.top + movement[1] * distance,
      });
      activeObject.setCoords();
      canvas.requestRenderAll();
      markCanvasChanged();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    copySelection,
    duplicateSelection,
    markCanvasChanged,
    mutateAsOneChange,
    pasteSelection,
    ready,
    redo,
    refreshSelection,
    undo,
  ]);

  function selectLayer(object: FabricObject) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setActiveObject(object);
    canvas.requestRenderAll();
    refreshSelection();
  }

  function deleteLayer(object: FabricObject) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (canvas.getActiveObjects().includes(object)) canvas.discardActiveObject();
    mutateAsOneChange(() => {
      canvas.remove(object);
      canvas.requestRenderAll();
    });
  }

  function updateSelectedObject(properties: Record<string, string | number | boolean>) {
    const canvas = canvasRef.current;
    if (!canvas || !selectedObject) return;
    selectedObject.set(properties);
    selectedObject.setCoords();
    canvas.requestRenderAll();
    markCanvasChanged();
  }

  function updatePageBackground(color: string) {
    const canvas = canvasRef.current;
    const page = pageRef.current;
    if (!canvas || !page) return;
    canvas.backgroundColor = color;
    canvas.requestRenderAll();
    pageRef.current = { ...page, background: color };
    markCanvasChanged();
  }

  function addText() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const textObject = new IText(t("addText"), {
      left: 90,
      top: 900,
      width: 360,
      fontFamily: "Inter",
      fontSize: 26,
      fill: "#111827",
    });
    canvas.add(textObject);
    canvas.setActiveObject(textObject);
    canvas.requestRenderAll();
  }

  async function generateAndInsertQr() {
    const canvas = canvasRef.current;
    if (!canvas || insertingQr) return;
    setInsertingQr(true);
    try {
      const dataUrl = await generateQrDataUrl(qrText, {
        size: 300,
        colorDark: qrColorDark,
        colorLight: qrColorLight,
      });
      const image = await FabricImage.fromURL(dataUrl);
      if (canvasRef.current !== canvas) return;
      const width = image.width || 1;
      const height = image.height || 1;
      image.set({
        left: 50,
        top: 50,
        scaleX: 150 / width,
        scaleY: 150 / height,
        name: "QR Code",
      });
      canvas.add(image);
      canvas.setActiveObject(image);
      canvas.requestRenderAll();
      markCanvasChanged();
      setQrDialogOpen(false);
      toast.success(qrT("inserted"));
    } catch {
      toast.error(qrT("insertError"));
    } finally {
      setInsertingQr(false);
    }
  }

  function saveImmediately() {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    void persistCanvas();
  }

  function exportCanvas(format: "png" | "jpeg") {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const dataUrl =
        format === "jpeg"
          ? canvas.toDataURL({ format: "jpeg", quality: 0.9, multiplier: 1 })
          : canvas.toDataURL({ format: "png", multiplier: 1 });
      const download = document.createElement("a");
      download.href = dataUrl;
      download.download = `menu-${menuId}.${format === "jpeg" ? "jpg" : "png"}`;
      document.body.appendChild(download);
      try {
        download.click();
      } finally {
        download.remove();
      }
    } catch {
      setError(t("exportError"));
    }
  }

  const background = colorInputValue(
    canvasRef.current?.backgroundColor ?? pageRef.current?.background,
    "#ffffff",
  );
  const textSelected = selectedCount === 1 && isTextObject(selectedObject);
  const shapeSelected = selectedCount === 1 && selectedObject !== null && isShapeObject(selectedObject);
  const selectedIsBold =
    textSelected &&
    (selectedObject.fontWeight === "bold" || Number(selectedObject.fontWeight) >= 600);

  return (
    <main className="min-h-screen bg-stone-100">
      <Toaster position="top-right" richColors />
      <header className="sticky top-0 z-10 flex min-h-16 flex-wrap items-center justify-between gap-3 border-b border-zinc-200 bg-white px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          <Link className="shrink-0 text-sm font-medium text-primary hover:underline" href={`/${locale}/templates`}>
            ← {t("backToTemplates")}
          </Link>
          <h1 className="hidden max-w-56 truncate text-lg font-semibold text-zinc-900 sm:block">
            {menu?.name ?? t("editorTitle")}
          </h1>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <p aria-live="polite" className={`hidden text-sm sm:block ${saveStatus === "error" ? "text-red-700" : saveStatus === "saved" ? "text-emerald-700" : "text-amber-700"}`}>
            {saveStatus === "saving" ? t("saving") : saveStatus === "error" ? t("saveError") : t("allChangesSaved")}
          </p>
          <button
            className="min-h-10 rounded-lg border border-zinc-300 bg-white px-3 text-sm font-medium text-zinc-800 hover:bg-zinc-50 disabled:opacity-50"
            disabled={!ready}
            onClick={addText}
            type="button"
          >
            {t("addText")}
          </button>
          <button
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-zinc-300 bg-white px-3 text-sm font-medium text-zinc-800 hover:bg-zinc-50 disabled:opacity-50"
            disabled={!ready}
            onClick={() => void openBrandKitDialog()}
            type="button"
          >
            <Palette aria-hidden="true" className="h-4 w-4" />
            {brandKitT("title")}
          </button>
          <button
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-zinc-300 bg-white px-3 text-sm font-medium text-zinc-800 hover:bg-zinc-50 disabled:opacity-50"
            disabled={!ready}
            onClick={() => setQrDialogOpen(true)}
            type="button"
          >
            <QrCode aria-hidden="true" className="h-4 w-4" />
            {qrT("editorButton")}
          </button>
          <Link
            className={`inline-flex min-h-10 items-center gap-2 rounded-lg border border-zinc-300 bg-white px-3 text-sm font-medium text-zinc-800 hover:bg-zinc-50 ${!ready ? "cursor-not-allowed opacity-50" : ""}`}
            aria-disabled={!ready}
            href={`/${locale}/print-studio?menuId=${encodeURIComponent(menuId)}`}
            onClick={(event) => {
              if (!ready) event.preventDefault();
            }}
            tabIndex={ready ? undefined : -1}
          >
            <Printer aria-hidden="true" className="h-4 w-4" />
            {printStudioT("title")}
          </Link>
          <button
            className="min-h-10 rounded-lg border border-zinc-300 bg-white px-3 text-sm font-medium text-zinc-800 hover:bg-zinc-50 disabled:opacity-50"
            disabled={!ready}
            onClick={() => exportCanvas("png")}
            type="button"
          >
            {t("exportPng")}
          </button>
          <button
            className="min-h-10 rounded-lg border border-zinc-300 bg-white px-3 text-sm font-medium text-zinc-800 hover:bg-zinc-50 disabled:opacity-50"
            disabled={!ready}
            onClick={() => exportCanvas("jpeg")}
            type="button"
          >
            {t("exportJpg")}
          </button>
          <button
            className="min-h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            disabled={!ready}
            onClick={saveImmediately}
            type="button"
          >
            {t("save")}
          </button>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1600px] gap-5 px-3 py-5 sm:px-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="min-w-0">
          {error ? (
            <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-800" role="alert">
              {error}
            </p>
          ) : null}
          <div className="overflow-auto rounded-xl border border-zinc-200 bg-zinc-200 p-3 shadow-inner sm:p-6">
            <div
              className="fabric-canvas-shell mx-auto max-w-full"
              style={{ aspectRatio: `${menu?.width ?? 794} / ${menu?.height ?? 1123}` }}
            >
              <canvas
                aria-label={t("editorTitle")}
                className="block h-auto max-w-full bg-white shadow-xl"
                ref={canvasElementRef}
              />
            </div>
          </div>
          <p aria-live="polite" className="mt-3 text-right text-sm text-zinc-600 sm:hidden">
            {saveStatus === "saving" ? t("saving") : saveStatus === "error" ? t("saveError") : t("allChangesSaved")}
          </p>
          <p className="mt-3 hidden text-sm text-zinc-500 md:block">{t("keyboardHelp")}</p>
        </section>

        <aside
          aria-label={t("properties")}
          className="min-w-0 space-y-4"
          data-selection-revision={selectionRevision}
        >
          <section className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
            <h2 className="mb-4 text-base font-semibold text-zinc-900">{t("properties")}</h2>

            {selectedCount === 0 ? (
              <div>
                <label className="flex items-center justify-between gap-4 text-sm font-medium text-zinc-700">
                  <span>{t("background")}</span>
                  <input
                    aria-label={t("background")}
                    className="h-10 w-14 cursor-pointer rounded border border-zinc-300 bg-white p-1"
                    onChange={(event) => updatePageBackground(event.target.value)}
                    type="color"
                    value={background}
                  />
                </label>
                <p className="mt-3 text-xs leading-5 text-zinc-500">{t("noSelection")}</p>
              </div>
            ) : selectedCount > 1 ? (
              <p className="text-sm leading-5 text-zinc-600">{t("multipleSelection")}</p>
            ) : textSelected && selectedObject ? (
              <div className="space-y-4">
                <label className="block text-sm font-medium text-zinc-700">
                  {t("fontFamily")}
                  <select
                    className="mt-1.5 block min-h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm"
                    onChange={(event) => updateSelectedObject({ fontFamily: event.target.value })}
                    value={selectedObject.fontFamily}
                  >
                    {Array.from(new Set([...FONT_FAMILIES, selectedObject.fontFamily])).map((font) => (
                      <option key={font} value={font}>{font}</option>
                    ))}
                  </select>
                </label>

                <label className="block text-sm font-medium text-zinc-700">
                  {t("fontSize")}
                  <input
                    className="mt-1.5 block min-h-10 w-full rounded-lg border border-zinc-300 px-3 text-sm"
                    max={240}
                    min={1}
                    onChange={(event) => {
                      const value = Number(event.target.value);
                      if (Number.isFinite(value) && value > 0) {
                        updateSelectedObject({ fontSize: value });
                      }
                    }}
                    type="number"
                    value={selectedObject.fontSize}
                  />
                </label>

                <label className="flex items-center justify-between gap-4 text-sm font-medium text-zinc-700">
                  <span>{t("fill")}</span>
                  <input
                    aria-label={t("fill")}
                    className="h-10 w-14 cursor-pointer rounded border border-zinc-300 bg-white p-1"
                    onChange={(event) => updateSelectedObject({ fill: event.target.value })}
                    type="color"
                    value={colorInputValue(selectedObject.fill, "#111111")}
                  />
                </label>

                <div>
                  <span className="mb-1.5 block text-sm font-medium text-zinc-700">{t("alignment")}</span>
                  <div className="grid grid-cols-3 gap-1">
                    {([
                      ["left", t("alignLeft")],
                      ["center", t("alignCenter")],
                      ["right", t("alignRight")],
                    ] as const).map(([align, label]) => (
                      <button
                        aria-label={label}
                        aria-pressed={selectedObject.textAlign === align}
                        className={`min-h-9 rounded-md border px-2 text-xs ${selectedObject.textAlign === align ? "border-primary bg-emerald-50 text-primary" : "border-zinc-300 text-zinc-700"}`}
                        key={align}
                        onClick={() => updateSelectedObject({ textAlign: align })}
                        type="button"
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <button
                    aria-pressed={selectedIsBold}
                    className={`min-h-9 rounded-md border text-sm font-bold ${selectedIsBold ? "border-primary bg-emerald-50 text-primary" : "border-zinc-300 text-zinc-700"}`}
                    onClick={() => updateSelectedObject({ fontWeight: selectedIsBold ? "normal" : "bold" })}
                    type="button"
                  >
                    {t("bold")}
                  </button>
                  <button
                    aria-pressed={selectedObject.fontStyle === "italic"}
                    className={`min-h-9 rounded-md border text-sm italic ${selectedObject.fontStyle === "italic" ? "border-primary bg-emerald-50 text-primary" : "border-zinc-300 text-zinc-700"}`}
                    onClick={() => updateSelectedObject({ fontStyle: selectedObject.fontStyle === "italic" ? "normal" : "italic" })}
                    type="button"
                  >
                    {t("italic")}
                  </button>
                  <button
                    aria-pressed={selectedObject.underline}
                    className={`min-h-9 rounded-md border text-sm underline ${selectedObject.underline ? "border-primary bg-emerald-50 text-primary" : "border-zinc-300 text-zinc-700"}`}
                    onClick={() => updateSelectedObject({ underline: !selectedObject.underline })}
                    type="button"
                  >
                    {t("underline")}
                  </button>
                </div>
              </div>
            ) : shapeSelected && selectedObject ? (
              <div className="space-y-4">
                <label className="flex items-center justify-between gap-4 text-sm font-medium text-zinc-700">
                  <span>{t("fill")}</span>
                  <input
                    aria-label={t("fill")}
                    className="h-10 w-14 cursor-pointer rounded border border-zinc-300 bg-white p-1"
                    onChange={(event) => updateSelectedObject({ fill: event.target.value })}
                    type="color"
                    value={colorInputValue(selectedObject.fill, "#ffffff")}
                  />
                </label>
                <label className="block text-sm font-medium text-zinc-700">
                  <span className="flex justify-between">
                    {t("opacity")}
                    <span>{Math.round(selectedObject.opacity * 100)}%</span>
                  </span>
                  <input
                    className="mt-2 block w-full accent-emerald-600"
                    max={1}
                    min={0}
                    onChange={(event) => updateSelectedObject({ opacity: Number(event.target.value) })}
                    step={0.05}
                    type="range"
                    value={selectedObject.opacity}
                  />
                </label>
                <label className="block text-sm font-medium text-zinc-700">
                  {t("borderWidth")}
                  <input
                    className="mt-1.5 block min-h-10 w-full rounded-lg border border-zinc-300 px-3 text-sm"
                    max={32}
                    min={0}
                    onChange={(event) => updateSelectedObject({ strokeWidth: Number(event.target.value) })}
                    type="number"
                    value={selectedObject.strokeWidth}
                  />
                </label>
                <label className="flex items-center justify-between gap-4 text-sm font-medium text-zinc-700">
                  <span>{t("borderColor")}</span>
                  <input
                    aria-label={t("borderColor")}
                    className="h-10 w-14 cursor-pointer rounded border border-zinc-300 bg-white p-1"
                    onChange={(event) => updateSelectedObject({ stroke: event.target.value })}
                    type="color"
                    value={colorInputValue(selectedObject.stroke, "#000000")}
                  />
                </label>
              </div>
            ) : (
              <p className="text-sm leading-5 text-zinc-600">{t("unsupportedSelection")}</p>
            )}
          </section>

          <section className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold text-zinc-900">{t("layers")}</h2>
              <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600">{layers.length}</span>
            </div>
            {layers.length ? (
              <ul className="max-h-[28rem] space-y-1 overflow-y-auto">
                {layers.map((layer) => {
                  const active = canvasRef.current?.getActiveObjects().includes(layer.object) ?? false;
                  return (
                    <li className="flex items-center gap-1" key={`${layer.index}-${layer.name}`}>
                      <button
                        aria-pressed={active}
                        className={`flex min-h-10 min-w-0 flex-1 items-center gap-2 rounded-lg px-2 text-left text-sm ${active ? "bg-emerald-50 text-primary" : "text-zinc-700 hover:bg-zinc-50"}`}
                        onClick={() => selectLayer(layer.object)}
                        title={layer.name}
                        type="button"
                      >
                        <span aria-hidden="true" className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-zinc-100 text-xs font-bold">
                          {layer.icon}
                        </span>
                        <span className="truncate">{layer.name}</span>
                      </button>
                      <button
                        aria-label={t("deleteLayer", { name: layer.name })}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-zinc-500 hover:bg-red-50 hover:text-red-700"
                        onClick={() => deleteLayer(layer.object)}
                        type="button"
                      >
                        ×
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="py-2 text-sm text-zinc-500">{t("emptyLayers")}</p>
            )}
          </section>
        </aside>
      </div>

      {brandKitDialogOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setBrandKitDialogOpen(false);
          }}
        >
          <section
            aria-labelledby="editor-brand-kit-title"
            aria-modal="true"
            className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl"
            role="dialog"
          >
            <div className="mb-5 flex items-center justify-between gap-4">
              <h2 className="text-xl font-semibold text-zinc-900" id="editor-brand-kit-title">
                {brandKitT("selectForEditor")}
              </h2>
              <button
                aria-label={brandKitT("close")}
                className="rounded-lg px-3 py-2 text-sm text-zinc-600 hover:bg-zinc-100"
                onClick={() => setBrandKitDialogOpen(false)}
                type="button"
              >
                {brandKitT("close")}
              </button>
            </div>

            {loadingBrandKits ? (
              <p className="py-8 text-center text-sm text-zinc-500">{brandKitT("loading")}</p>
            ) : brandKitError ? (
              <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">
                {brandKitError}
              </p>
            ) : availableBrandKits.length ? (
              <ul className="space-y-2">
                {availableBrandKits.map((kit) => (
                  <li
                    className="flex items-center justify-between gap-4 rounded-xl border border-zinc-200 p-3"
                    key={kit.id}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      {kit.logoDataUrl && /^data:image\//i.test(kit.logoDataUrl) ? (
                        <Image
                          alt=""
                          className="h-11 w-11 shrink-0 rounded-lg border border-zinc-200 object-contain p-1"
                          height={44}
                          src={kit.logoDataUrl}
                          unoptimized
                          width={44}
                        />
                      ) : (
                        <span
                          aria-hidden="true"
                          className="h-11 w-11 shrink-0 rounded-lg"
                          style={{ backgroundColor: kit.primaryColor }}
                        />
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-zinc-900">{kit.name}</p>
                        <div className="mt-1 flex items-center gap-1.5">
                          {[kit.primaryColor, kit.secondaryColor].map((color, index) => (
                            <span
                              aria-label={color}
                              className="h-4 w-4 rounded-full border border-black/10"
                              key={`${color}-${index}`}
                              style={{ backgroundColor: color }}
                              title={color}
                            />
                          ))}
                          <span className="ml-1 text-xs text-zinc-500">
                            {kit.fontFamily || kit.headingFont}
                          </span>
                        </div>
                      </div>
                    </div>
                    <button
                      className="shrink-0 rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-white hover:brightness-95"
                      onClick={() => void applyBrandKit(kit)}
                      type="button"
                    >
                      {brandKitT("apply")}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-8 text-center text-sm text-zinc-500">{brandKitT("empty")}</p>
            )}
          </section>
        </div>
      ) : null}

      {qrDialogOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !insertingQr) setQrDialogOpen(false);
          }}
        >
          <section
            aria-labelledby="editor-qr-title"
            aria-modal="true"
            className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl"
            role="dialog"
          >
            <div className="mb-5 flex items-center justify-between gap-4">
              <h2 className="text-xl font-semibold text-zinc-900" id="editor-qr-title">
                {qrT("editorTitle")}
              </h2>
              <button
                aria-label={brandKitT("close")}
                className="rounded-lg px-3 py-2 text-sm text-zinc-600 hover:bg-zinc-100"
                disabled={insertingQr}
                onClick={() => setQrDialogOpen(false)}
                type="button"
              >
                {brandKitT("close")}
              </button>
            </div>
            <form
              className="space-y-5"
              onSubmit={(event) => {
                event.preventDefault();
                void generateAndInsertQr();
              }}
            >
              <label className="block text-sm font-medium text-zinc-800" htmlFor="editor-qr-text">
                {qrT("content")}
                <input
                  autoFocus
                  className="mt-2 min-h-11 w-full rounded-xl border border-zinc-300 px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                  id="editor-qr-text"
                  onChange={(event) => setQrText(event.target.value)}
                  placeholder="https://..."
                  required
                  type="text"
                  value={qrText}
                />
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="flex items-center justify-between gap-3 text-sm font-medium text-zinc-800">
                  <span>{qrT("foreground")}</span>
                  <input
                    aria-label={qrT("foreground")}
                    className="h-10 w-14 cursor-pointer rounded border border-zinc-300 bg-white p-1"
                    onChange={(event) => setQrColorDark(event.target.value)}
                    type="color"
                    value={qrColorDark}
                  />
                </label>
                <label className="flex items-center justify-between gap-3 text-sm font-medium text-zinc-800">
                  <span>{qrT("background")}</span>
                  <input
                    aria-label={qrT("background")}
                    className="h-10 w-14 cursor-pointer rounded border border-zinc-300 bg-white p-1"
                    onChange={(event) => setQrColorLight(event.target.value)}
                    type="color"
                    value={qrColorLight}
                  />
                </label>
              </div>
              <button
                className="min-h-11 w-full rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:brightness-95 disabled:cursor-wait disabled:opacity-60"
                disabled={insertingQr}
                type="submit"
              >
                {insertingQr ? qrT("inserting") : qrT("generateAndInsert")}
              </button>
            </form>
          </section>
        </div>
      ) : null}
    </main>
  );
}
