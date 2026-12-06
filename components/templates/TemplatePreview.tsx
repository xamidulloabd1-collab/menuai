import { parseFabricObjects } from "@/lib/template-engine/objects";
import type { MenuTemplate } from "@/content/templates";

interface TemplatePreviewProps {
  template: MenuTemplate;
  className?: string;
}

function numberValue(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function stringValue(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

export function TemplatePreview({ template, className = "" }: TemplatePreviewProps) {
  const objects = parseFabricObjects(template.objectsJson);

  return (
    <div
      aria-hidden="true"
      className={`template-preview ${className}`}
      style={{
        aspectRatio: `${template.width} / ${template.height}`,
        backgroundColor: template.background,
      }}
    >
      {objects.map((object, index) => {
        const left = numberValue(object.left);
        const top = numberValue(object.top);
        const width = numberValue(object.width);
        const height = numberValue(object.height);
        const baseStyle: React.CSSProperties = {
          left: `${(left / template.width) * 100}%`,
          top: `${(top / template.height) * 100}%`,
          width: `${(width / template.width) * 100}%`,
          height: `${(height / template.height) * 100}%`,
        };

        if (object.type === "rect") {
          const strokeWidth = numberValue(object.strokeWidth);
          return (
            <span
              aria-hidden="true"
              key={index}
              style={{
                ...baseStyle,
                position: "absolute",
                backgroundColor: stringValue(object.fill, "transparent"),
                border:
                  strokeWidth > 0
                    ? `${(strokeWidth / template.width) * 100}cqw solid ${stringValue(object.stroke, "transparent")}`
                    : undefined,
                borderRadius: `${(numberValue(object.rx) / template.width) * 100}cqw`,
              }}
            />
          );
        }

        if (object.type === "line") {
          const strokeWidth = numberValue(object.strokeWidth, 1);
          return (
            <span
              aria-hidden="true"
              key={index}
              style={{
                ...baseStyle,
                position: "absolute",
                borderTop: `${Math.max(1, (strokeWidth / template.width) * 100)}cqw solid ${stringValue(object.stroke, "#000000")}`,
              }}
            />
          );
        }

        if (object.type === "i-text" || object.type === "text" || object.type === "textbox") {
          const fontSize = numberValue(object.fontSize, 16);
          const charSpacing = numberValue(object.charSpacing);
          return (
            <span
              aria-hidden="true"
              className="template-preview__text"
              key={index}
              style={{
                ...baseStyle,
                color: stringValue(object.fill, "#111111"),
                fontFamily: stringValue(object.fontFamily, "Inter, sans-serif"),
                fontSize: `${(fontSize / template.width) * 100}cqw`,
                fontStyle: stringValue(object.fontStyle, "normal"),
                fontWeight: object.fontWeight === "bold" || object.fontWeight === 600
                  ? object.fontWeight
                  : 400,
                letterSpacing: `${charSpacing / 1000}em`,
                lineHeight: numberValue(object.lineHeight, 1.16),
                textAlign: stringValue(object.textAlign, "left") as React.CSSProperties["textAlign"],
                whiteSpace: "pre-wrap",
              }}
            >
              {stringValue(object.text)}
            </span>
          );
        }

        return null;
      })}
    </div>
  );
}
