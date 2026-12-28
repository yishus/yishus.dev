import { isValidElement, type ReactNode } from "react";

export interface FrontmatterData {
  title?: string;
  date?: string;
  description?: string;
  draft?: boolean;
}

export interface ParsedMarkdown {
  data: FrontmatterData;
  content: string;
}

export interface ImageDimension {
  width: number;
  height: number;
}

export const SITE_URL = "https://yishus.dev";
export const SITE_TITLE = "yishus.dev";

export const slugify = (text: string): string => {
  return text
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
};

export const uniqueSlug = (
  base: string,
  usedIds?: Map<string, number>,
): string => {
  const normalized = base || "section";
  if (!usedIds) return normalized;
  const count = usedIds.get(normalized) ?? 0;
  usedIds.set(normalized, count + 1);
  return count === 0 ? normalized : `${normalized}-${count + 1}`;
};

export const extractNodeText = (node: ReactNode): string => {
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(extractNodeText).join("");
  }
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return extractNodeText(node.props.children);
  }
  return "";
};

export const parseFrontmatter = (raw: string): ParsedMarkdown => {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!match) {
    return { data: {}, content: raw };
  }

  const frontmatterBlock = match[1] ?? "";
  const content = raw.slice(match[0].length);
  const data: FrontmatterData = {};

  for (const line of frontmatterBlock.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;

    const colonIndex = trimmed.indexOf(":");
    if (colonIndex === -1) continue;

    const key = trimmed.slice(0, colonIndex).trim();
    let value = trimmed.slice(colonIndex + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    if (key === "title") data.title = value;
    else if (key === "date") data.date = value;
    else if (key === "description") data.description = value;
    else if (key === "draft") data.draft = value === "true";
  }

  return { data, content };
};

export const stripMarkdown = (md: string): string => {
  return md
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\[\^[^\]]+\]/g, "")
    .replace(/<[^>]+>/g, "")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/(\*\*|__)(.*?)\1/g, "$2")
    .replace(/(^|[\s("'])([*_])(.*?)\2(?=[\s.,!?;:)"']|$)/g, "$1$3")
    .replace(/\s+/g, " ")
    .trim();
};

export const extractExcerpt = (markdown: string, maxLength = 160): string => {
  // Remove fenced code blocks first
  const withoutCode = markdown.replace(/```[\s\S]*?```/g, "");
  const paragraphs = withoutCode.split(/\r?\n\s*\r?\n/);

  for (const rawParagraph of paragraphs) {
    const trimmed = rawParagraph.trim();
    if (
      !trimmed ||
      trimmed.startsWith("#") ||
      trimmed.startsWith("<") ||
      trimmed.startsWith("![") ||
      trimmed.startsWith(">") ||
      trimmed.startsWith("- ") ||
      trimmed.startsWith("* ") ||
      trimmed.startsWith("|") ||
      /^\[\^[^\]]+\]:/.test(trimmed)
    ) {
      continue;
    }

    const plain = stripMarkdown(trimmed);
    if (!plain) continue;

    if (plain.length <= maxLength) {
      return plain;
    }
    const truncated = plain.slice(0, maxLength - 1);
    const lastSpace = truncated.lastIndexOf(" ");
    return `${(lastSpace > 80 ? truncated.slice(0, lastSpace) : truncated).trimEnd()}…`;
  }

  return "";
};

export const formatDate = (
  isoDate: string,
  style: "short" | "long" = "short",
): string => {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }

  if (style === "long") {
    return parsed.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      timeZone: "UTC",
    });
  }

  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
};

export const escapeXml = (str: string): string => {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
};
