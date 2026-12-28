import Markdown from "react-markdown";
import rehypeRaw from "rehype-raw";
import remarkGfm from "remark-gfm";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import {
  extractNodeText,
  formatDate,
  slugify,
  uniqueSlug,
  type ImageDimension,
} from "./utils";

interface ArticleProps {
  markdownContent: string;
  title?: string;
  date?: string;
  headingLevel?: "h1" | "h2";
  headingId?: string;
  usedIds?: Map<string, number>;
  imageDimensions?: Record<string, ImageDimension>;
}

const Article = ({
  markdownContent,
  title,
  date,
  headingLevel = "h1",
  headingId,
  usedIds,
  imageDimensions,
}: ArticleProps) => {
  const localUsedIds = usedIds ?? new Map<string, number>();

  const renderHeading = (
    Tag: "h2" | "h3",
    props: React.ComponentPropsWithoutRef<"h2"> & { node?: unknown },
  ) => {
    const { children, node: _node, id, className, ...rest } = props;
    const isSrOnly = className?.split(/\s+/).includes("sr-only");
    const resolvedId =
      id ?? uniqueSlug(slugify(extractNodeText(children)), localUsedIds);

    return (
      <Tag id={resolvedId} className={className} {...rest}>
        {children}
        {!isSrOnly && (
          <a
            href={`#${resolvedId}`}
            className="heading-anchor"
            aria-label="Permalink to this heading"
          >
            ¶
          </a>
        )}
      </Tag>
    );
  };

  return (
    <article>
      {title &&
        (headingLevel === "h1" ? (
          <h1>{title}</h1>
        ) : (
          <h2 id={headingId}>
            {title}
            {headingId && (
              <a
                href={`#${headingId}`}
                className="heading-anchor"
                aria-label="Permalink to this heading"
              >
                ¶
              </a>
            )}
          </h2>
        ))}
      {date && (
        <p>
          <time dateTime={date}>{formatDate(date, "short")}</time>
        </p>
      )}
      <Markdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw]}
        components={{
          h2(props) {
            return renderHeading("h2", props);
          },
          h3(props) {
            return renderHeading("h3", props);
          },
          table(props) {
            const { children, node: _node, ...rest } = props;
            return (
              <div className="table-wrapper">
                <table {...rest}>{children}</table>
              </div>
            );
          },
          img(props) {
            const { node: _node, src, ...rest } = props;
            const normalizedSrc = src?.startsWith("../images/")
              ? src.replace("../images/", "/images/")
              : src;
            const dims = normalizedSrc
              ? imageDimensions?.[normalizedSrc]
              : undefined;

            return (
              <img
                src={normalizedSrc}
                width={dims?.width}
                height={dims?.height}
                loading="lazy"
                decoding="async"
                {...rest}
              />
            );
          },
          code(props) {
            const { children, className, node: _node, ...rest } = props;
            const match = /language-(\w+)/.exec(className || "");
            const language = match ? match[1] : "log";
            const isInline = !String(children).includes("\n");

            if (isInline) {
              return (
                <code className={className} {...rest}>
                  {children}
                </code>
              );
            }

            return (
              <SyntaxHighlighter
                language={language}
                PreTag="div"
                useInlineStyles={false}
                codeTagProps={{
                  className: language ? `language-${language}` : undefined,
                  style: {},
                }}
              >
                {String(children).replace(/\n$/, "")}
              </SyntaxHighlighter>
            );
          },
        }}
      >
        {markdownContent}
      </Markdown>
    </article>
  );
};

export default Article;
