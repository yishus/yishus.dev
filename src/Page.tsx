import type { PropsWithChildren } from "react";
import { SITE_TITLE, SITE_URL } from "./utils";

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('theme');if(!t){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}document.documentElement.setAttribute('data-theme',t);}catch(e){}})();`;

export const ThemeToggle = () => (
  <button id="theme-toggle" type="button" aria-label="Toggle dark mode">
    <svg
      className="theme-icon theme-icon-sun"
      xmlns="http://www.w3.org/2000/svg"
      width="16"
      height="16"
      fill="currentColor"
      viewBox="0 0 16 16"
      aria-hidden="true"
    >
      <path d="M8 11a3 3 0 1 1 0-6 3 3 0 0 1 0 6m0 1a4 4 0 1 0 0-8 4 4 0 0 0 0 8M8 0a.5.5 0 0 1 .5.5v2a.5.5 0 0 1-1 0v-2A.5.5 0 0 1 8 0m0 13a.5.5 0 0 1 .5.5v2a.5.5 0 0 1-1 0v-2A.5.5 0 0 1 8 13m8-5a.5.5 0 0 1-.5.5h-2a.5.5 0 0 1 0-1h2a.5.5 0 0 1 .5.5M3 8a.5.5 0 0 1-.5.5h-2a.5.5 0 0 1 0-1h2A.5.5 0 0 1 3 8m10.657-5.657a.5.5 0 0 1 0 .707l-1.414 1.415a.5.5 0 1 1-.707-.708l1.414-1.414a.5.5 0 0 1 .707 0m-9.193 9.193a.5.5 0 0 1 0 .707L3.05 13.657a.5.5 0 0 1-.707-.707l1.414-1.414a.5.5 0 0 1 .707 0m9.193 2.121a.5.5 0 0 1-.707 0l-1.414-1.414a.5.5 0 0 1 .707-.707l1.414 1.414a.5.5 0 0 1 0 .707M4.464 4.465a.5.5 0 0 1-.707 0L2.343 3.05a.5.5 0 1 1 .707-.707l1.414 1.414a.5.5 0 0 1 0 .708" />
    </svg>
    <svg
      className="theme-icon theme-icon-moon"
      xmlns="http://www.w3.org/2000/svg"
      width="16"
      height="16"
      fill="currentColor"
      viewBox="0 0 16 16"
      aria-hidden="true"
    >
      <path d="M6 .278a.77.77 0 0 1 .08.858 7.2 7.2 0 0 0-.878 3.46c0 4.021 3.278 7.277 7.318 7.277q.792-.001 1.533-.16a.79.79 0 0 1 .81.316.73.73 0 0 1-.031.893A8.35 8.35 0 0 1 8.344 16C3.734 16 0 12.286 0 7.71 0 4.266 2.114 1.312 5.124.06A.75.75 0 0 1 6 .278M4.858 1.311A7.27 7.27 0 0 0 1.025 7.71c0 4.02 3.279 7.276 7.319 7.276a7.32 7.32 0 0 0 5.205-2.162q-.506.063-1.029.063c-4.61 0-8.343-3.714-8.343-8.29 0-1.167.242-2.278.681-3.286" />
    </svg>
  </button>
);

export const NavItems = () => (
  <>
    <li>
      <a href="/notes">Notes</a>
    </li>
    <li>
      <a href="/writing">Writing</a>
    </li>
    <li>
      <a href="/good">Good stuff</a>
    </li>
    <li>
      <ThemeToggle />
    </li>
  </>
);

interface PageProps {
  title: string;
  description?: string;
  ogImage?: string;
  ogType?: "website" | "article";
  canonicalPath?: string;
  includePrism?: boolean;
  hideNav?: boolean;
  mainClassName?: string;
}

const Page = ({
  children,
  title,
  description,
  ogImage,
  ogType = "website",
  canonicalPath,
  includePrism = false,
  hideNav = false,
  mainClassName,
}: PropsWithChildren<PageProps>) => {
  const canonicalUrl = canonicalPath ? `${SITE_URL}${canonicalPath}` : undefined;

  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{title}</title>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <link rel="stylesheet" href="/styles/main.css" />
        {includePrism && (
          <link rel="stylesheet" href="/styles/prism-colddark.css" />
        )}
        <link
          rel="alternate"
          type="application/rss+xml"
          title={SITE_TITLE}
          href="/rss.xml"
        />
        {canonicalUrl && <link rel="canonical" href={canonicalUrl} />}
        <script src="/main.js" defer />
        <meta property="og:type" content={ogType} />
        <meta property="og:title" content={title} />
        <meta name="twitter:title" content={title} />
        {canonicalUrl && <meta property="og:url" content={canonicalUrl} />}
        {description && (
          <>
            <meta name="description" content={description} />
            <meta property="og:description" content={description} />
            <meta name="twitter:description" content={description} />
          </>
        )}
        {ogImage && (
          <>
            <meta property="og:image" content={ogImage} />
            <meta property="og:image:width" content="1200" />
            <meta property="og:image:height" content="630" />
            <meta name="twitter:card" content="summary_large_image" />
            <meta name="twitter:image" content={ogImage} />
          </>
        )}
      </head>

      <body>
        {!hideNav && (
          <nav className="site-nav" aria-label="Main navigation">
            <a className="nav-home" href="/">
              {SITE_TITLE}
            </a>
            <ul>
              <NavItems />
            </ul>
          </nav>
        )}
        <main className={mainClassName}>{children}</main>
        <footer>
          <ul>
            <li>
              <a href="https://github.com/yishus">github</a>
            </li>
            <li>
              <a href="https://twitter.com/yishusee">twitter</a>
            </li>
            <li>
              <a href="/rss.xml">rss</a>
            </li>
          </ul>
        </footer>
      </body>
    </html>
  );
};

export default Page;
