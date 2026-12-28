import fs from "node:fs";
import path from "node:path";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";

import Article from "./src/Article";
import Page from "./src/Page";
import { generateOGImage } from "./src/generateOGImage";
import GoodPage from "./src/pages/GoodPage";
import HomePage from "./src/pages/HomePage";
import NotFoundPage from "./src/pages/NotFoundPage";
import WritingPage from "./src/pages/WritingPage";
import {
  escapeXml,
  extractExcerpt,
  parseFrontmatter,
  SITE_TITLE,
  SITE_URL,
  slugify,
  uniqueSlug,
  type ImageDimension,
} from "./src/utils";

const distPath = path.join(import.meta.dir, "dist");
const notesPath = path.join(import.meta.dir, "src", "notes");
const articlesPath = path.join(import.meta.dir, "src", "articles");
const assetsPath = path.join(import.meta.dir, "src", "assets");

const NOTES_PER_PAGE = 10;
const MAX_IMAGE_WIDTH = 1440;

interface ArticleEntry {
  slug: string;
  title: string;
  date?: string;
  description: string;
  content: string;
}

interface NoteEntry {
  file: string;
  title: string;
  date?: string;
  content: string;
}

const renderDocument = (element: ReactElement): string => {
  return `<!DOCTYPE html>\n${renderToStaticMarkup(element)}`;
};

const writeHtmlFile = (filePath: string, element: ReactElement): void => {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, renderDocument(element));
};

const optimizeImages = async (): Promise<Record<string, ImageDimension>> => {
  const srcImagesDir = path.join(assetsPath, "images");
  const distImagesDir = path.join(distPath, "images");
  const dimensions: Record<string, ImageDimension> = {};

  if (!fs.existsSync(srcImagesDir)) {
    return dimensions;
  }

  fs.mkdirSync(distImagesDir, { recursive: true });
  const files = fs
    .readdirSync(srcImagesDir)
    .filter((file) => !file.startsWith("."));

  await Promise.all(
    files.map(async (file) => {
      const inputPath = path.join(srcImagesDir, file);
      const outputPath = path.join(distImagesDir, file);
      const ext = path.extname(file).toLowerCase();

      if (ext !== ".jpg" && ext !== ".jpeg" && ext !== ".png") {
        fs.copyFileSync(inputPath, outputPath);
        return;
      }

      const inputBuffer = fs.readFileSync(inputPath);
      const image = sharp(inputBuffer);
      const meta = await image.metadata();
      let pipeline = image;
      let resized = false;

      if (file === "who_is_this.jpg") {
        pipeline = pipeline.resize(300, 300, { fit: "cover" });
        resized = true;
      } else if (meta.width && meta.width > MAX_IMAGE_WIDTH) {
        pipeline = pipeline.resize({
          width: MAX_IMAGE_WIDTH,
          withoutEnlargement: true,
        });
        resized = true;
      }

      const { data, info } =
        ext === ".png"
          ? await pipeline
              .png({ compressionLevel: 9, palette: true, quality: 90 })
              .toBuffer({ resolveWithObject: true })
          : await pipeline
              .jpeg({ quality: 82, progressive: true })
              .toBuffer({ resolveWithObject: true });

      if (!resized && data.length >= inputBuffer.length) {
        fs.writeFileSync(outputPath, inputBuffer);
        dimensions[`/images/${file}`] = {
          width: meta.width ?? info.width,
          height: meta.height ?? info.height,
        };
      } else {
        fs.writeFileSync(outputPath, data);
        dimensions[`/images/${file}`] = {
          width: info.width,
          height: info.height,
        };
      }
    }),
  );

  return dimensions;
};

const copyAssets = () => {
  fs.cpSync(assetsPath, distPath, {
    recursive: true,
    filter: (source) => {
      const base = path.basename(source);
      if (base.startsWith(".")) return false;
      if (source === path.join(assetsPath, "images")) return false;
      return true;
    },
  });
};

const loadNotes = (): NoteEntry[] => {
  const files = fs
    .readdirSync(notesPath)
    .filter((file) => file.endsWith(".md"))
    .sort()
    .reverse();

  const notes: NoteEntry[] = [];

  for (const file of files) {
    const raw = fs.readFileSync(path.join(notesPath, file), "utf-8");
    const { data, content } = parseFrontmatter(raw);
    if (data.draft) continue;

    const fallbackHeading = content.match(/^##\s+(.+)$/m)?.[1];
    const title = data.title ?? fallbackHeading ?? "Untitled";
    notes.push({
      file,
      title,
      date: data.date,
      content,
    });
  }

  return notes.sort((a, b) => {
    const dateCmp = (b.date ?? "").localeCompare(a.date ?? "");
    return dateCmp !== 0 ? dateCmp : b.file.localeCompare(a.file);
  });
};

const buildNotesPages = (
  notes: NoteEntry[],
  imageDimensions: Record<string, ImageDimension>,
): number => {
  const totalPages = Math.max(1, Math.ceil(notes.length / NOTES_PER_PAGE));

  for (let page = 1; page <= totalPages; page++) {
    const start = (page - 1) * NOTES_PER_PAGE;
    const pageNotes = notes.slice(start, start + NOTES_PER_PAGE);
    const usedIds = new Map<string, number>();

    const notesWithIds = pageNotes.map((note) => ({
      ...note,
      headingId: uniqueSlug(slugify(note.title), usedIds),
    }));

    const sidebar = (
      <aside className="notes-sidebar" aria-label="Notes on this page">
        <ul>
          {notesWithIds.map((note) => (
            <li key={note.file}>
              <a href={`#${note.headingId}`}>{note.title}</a>
            </li>
          ))}
        </ul>
      </aside>
    );

    const pagination = totalPages > 1 && (
      <nav className="pagination" aria-label="Notes pagination">
        {page > 1 ? (
          <a href={page === 2 ? "/notes/" : `/notes/${page - 1}/`}>
            &larr; Newer
          </a>
        ) : (
          <span />
        )}
        <span>
          Page {page} of {totalPages}
        </span>
        {page < totalPages ? (
          <a href={`/notes/${page + 1}/`}>Older &rarr;</a>
        ) : (
          <span />
        )}
      </nav>
    );

    const content = notesWithIds.map((note) => (
      <Article
        key={note.file}
        markdownContent={note.content}
        title={note.title}
        date={note.date}
        headingLevel="h2"
        headingId={note.headingId}
        usedIds={usedIds}
        imageDimensions={imageDimensions}
      />
    ));

    const canonicalPath = page === 1 ? "/notes/" : `/notes/${page}/`;
    const pageTitle =
      page === 1
        ? `Notes — ${SITE_TITLE}`
        : `Notes (Page ${page}) — ${SITE_TITLE}`;

    const pageDir =
      page === 1
        ? path.join(distPath, "notes")
        : path.join(distPath, "notes", String(page));

    writeHtmlFile(
      path.join(pageDir, "index.html"),
      <Page
        title={pageTitle}
        description="Scattered jotted notes"
        canonicalPath={canonicalPath}
        includePrism
      >
        <h1>Notes</h1>
        <div className="notes-layout">
          {sidebar}
          <div className="notes-content">
            {content}
            {pagination}
          </div>
        </div>
      </Page>,
    );
  }

  return totalPages;
};

const loadArticles = (): ArticleEntry[] => {
  const files = fs
    .readdirSync(articlesPath)
    .filter((file) => file.endsWith(".md"));

  const articles: ArticleEntry[] = [];

  for (const file of files) {
    const raw = fs.readFileSync(path.join(articlesPath, file), "utf-8");
    const { data, content } = parseFrontmatter(raw);
    if (data.draft) continue;

    const slug = file.replace(/\.md$/, "");
    const title = data.title ?? content.match(/^#\s+(.+)$/m)?.[1] ?? slug;
    const description = data.description ?? extractExcerpt(content);

    articles.push({
      slug,
      title,
      date: data.date,
      description,
      content,
    });
  }

  return articles.sort((a, b) =>
    (b.date ?? "").localeCompare(a.date ?? ""),
  );
};

const buildArticlePages = async (
  articles: ArticleEntry[],
  imageDimensions: Record<string, ImageDimension>,
): Promise<void> => {
  await Promise.all(
    articles.map(async (article) => {
      const ogImageOutputPath = path.join(
        distPath,
        "images",
        "og",
        `${article.slug}.png`,
      );
      await generateOGImage(article.title, article.slug, ogImageOutputPath);

      const ogImageUrl = `${SITE_URL}/images/og/${article.slug}.png`;
      const usedIds = new Map<string, number>();

      writeHtmlFile(
        path.join(distPath, article.slug, "index.html"),
        <Page
          title={article.title}
          description={article.description}
          ogImage={ogImageUrl}
          ogType="article"
          canonicalPath={`/${article.slug}/`}
          includePrism
        >
          <Article
            markdownContent={article.content}
            title={article.title}
            date={article.date}
            headingLevel="h1"
            usedIds={usedIds}
            imageDimensions={imageDimensions}
          />
        </Page>,
      );
    }),
  );
};

const buildStaticPages = (articles: ArticleEntry[]): void => {
  writeHtmlFile(path.join(distPath, "index.html"), <HomePage />);
  writeHtmlFile(
    path.join(distPath, "writing.html"),
    <WritingPage articles={articles} />,
  );
  writeHtmlFile(path.join(distPath, "good.html"), <GoodPage />);
  writeHtmlFile(path.join(distPath, "404.html"), <NotFoundPage />);
};

const buildRssFeed = (articles: ArticleEntry[]): void => {
  const items = articles
    .map((article) => {
      const url = `${SITE_URL}/${article.slug}/`;
      const pubDate = article.date
        ? `<pubDate>${new Date(`${article.date}T00:00:00Z`).toUTCString()}</pubDate>`
        : "";
      return [
        "    <item>",
        `      <title>${escapeXml(article.title)}</title>`,
        `      <link>${url}</link>`,
        `      <guid isPermaLink="true">${url}</guid>`,
        pubDate ? `      ${pubDate}` : "",
        article.description
          ? `      <description>${escapeXml(article.description)}</description>`
          : "",
        "    </item>",
      ]
        .filter(Boolean)
        .join("\n");
    })
    .join("\n");

  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${SITE_TITLE}</title>
    <link>${SITE_URL}/</link>
    <description>Writing by Yishu See</description>
    <language>en</language>
    <atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;

  fs.writeFileSync(path.join(distPath, "rss.xml"), rss);
};

const buildSitemap = (articles: ArticleEntry[], notePages: number): void => {
  const urls: Array<{ loc: string; lastmod?: string }> = [
    { loc: `${SITE_URL}/` },
    { loc: `${SITE_URL}/writing` },
    { loc: `${SITE_URL}/good` },
    { loc: `${SITE_URL}/notes/` },
  ];

  for (let page = 2; page <= notePages; page++) {
    urls.push({ loc: `${SITE_URL}/notes/${page}/` });
  }

  for (const article of articles) {
    urls.push({
      loc: `${SITE_URL}/${article.slug}/`,
      lastmod: article.date,
    });
  }

  const entries = urls
    .map(({ loc, lastmod }) =>
      lastmod
        ? `  <url><loc>${loc}</loc><lastmod>${lastmod}</lastmod></url>`
        : `  <url><loc>${loc}</loc></url>`,
    )
    .join("\n");

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</urlset>
`;

  fs.writeFileSync(path.join(distPath, "sitemap.xml"), sitemap);
};

export const build = async (): Promise<void> => {
  const start = performance.now();
  fs.rmSync(distPath, { recursive: true, force: true });
  fs.mkdirSync(distPath, { recursive: true });

  copyAssets();
  const imageDimensions = await optimizeImages();

  const notes = loadNotes();
  const articles = loadArticles();

  const notePages = buildNotesPages(notes, imageDimensions);
  await buildArticlePages(articles, imageDimensions);
  buildStaticPages(articles);
  buildRssFeed(articles);
  buildSitemap(articles, notePages);

  const elapsed = Math.round(performance.now() - start);
  console.log(
    `Built ${articles.length} articles, ${notes.length} notes (${notePages} page${notePages === 1 ? "" : "s"}) in ${elapsed}ms`,
  );
};

if (import.meta.main) {
  await build();
}
