export function splitList(value: string | string[] | undefined) {
  if (Array.isArray(value)) {
    return value.map((item) => item.trim()).filter(Boolean);
  }

  return (value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function productNameFromUrl(value: string | undefined) {
  const fallback = "Your SaaS";
  const cleanValue = value?.trim();

  if (!cleanValue) return fallback;

  try {
    const url = new URL(cleanValue.includes("://") ? cleanValue : `https://${cleanValue}`);
    const host = url.hostname.replace(/^www\./, "");
    const name = host.split(".")[0];
    return name ? toTitleCase(name.replaceAll("-", " ")) : fallback;
  } catch {
    return toTitleCase(cleanValue);
  }
}

export function toTitleCase(value: string) {
  return value
    .split(" ")
    .map((word) => (word ? `${word[0].toUpperCase()}${word.slice(1)}` : word))
    .join(" ");
}

export function csvEscape(value: string | number) {
  const text = String(value);
  if (!/[",\n\r]/.test(text)) return text;
  return `"${text.replaceAll('"', '""')}"`;
}
