import Page from "../Page";
import { formatDate, SITE_TITLE } from "../utils";

export interface WritingEntry {
  slug: string;
  title: string;
  date?: string;
}

interface WritingPageProps {
  articles: WritingEntry[];
}

const WritingPage = ({ articles }: WritingPageProps) => {
  return (
    <Page
      title={`Writing — ${SITE_TITLE}`}
      description="Articles and essays by Yishu See."
      canonicalPath="/writing"
    >
      <h1>Writing</h1>
      <ul className="writing">
        {articles.map((article) => (
          <li key={article.slug}>
            {article.date && (
              <time dateTime={article.date}>
                {formatDate(article.date, "short").toLowerCase()}
              </time>
            )}
            <a href={`/${article.slug}`}>{article.title}</a>
          </li>
        ))}
      </ul>
    </Page>
  );
};

export default WritingPage;
