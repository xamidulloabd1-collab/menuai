import QRCode from "qrcode";

export interface QrGenerationOptions {
  size?: number;
  colorDark?: string;
  colorLight?: string;
}

export async function generateQrDataUrl(
  text: string,
  options: QrGenerationOptions = {},
): Promise<string> {
  const value = text.trim();
  if (!value) {
    throw new Error("QR code content cannot be empty.");
  }

  const looksLikeUrl = /^https?:/i.test(value) || /^[a-z][a-z\d+.-]*:\/\//i.test(value);
  if (looksLikeUrl) {
    let url: URL;
    try {
      url = new URL(value);
    } catch {
      throw new Error("Enter a valid HTTP or HTTPS URL, or plain text.");
    }
    if (
      (url.protocol !== "http:" && url.protocol !== "https:") ||
      !url.hostname
    ) {
      throw new Error("Only HTTP and HTTPS URLs are supported.");
    }
  }

  const size = options.size ?? 300;
  if (!Number.isInteger(size) || size < 1 || size > 4096) {
    throw new RangeError("QR code size must be an integer between 1 and 4096.");
  }

  return QRCode.toDataURL(value, {
    type: "image/png",
    width: size,
    color: {
      dark: options.colorDark ?? "#000000",
      light: options.colorLight ?? "#ffffff",
    },
  });
}
