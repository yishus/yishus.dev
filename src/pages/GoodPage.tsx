import Page from "../Page";
import { SITE_TITLE } from "../utils";

const GoodPage = () => {
  return (
    <Page
      title={`Good stuff — ${SITE_TITLE}`}
      description="Links, articles, and tools I've enjoyed."
      canonicalPath="/good"
    >
      <h1>Good stuff</h1>
      <p>Things that I&apos;ve enjoyed a lot.</p>
      <ul>
        <li>
          <a href="https://johnsalvatier.org/blog/2017/reality-has-a-surprising-amount-of-detail">
            Reality has a surprising amount of detail
          </a>
        </li>
        <li>
          <a href="https://github.com/ronami/minipack">Minipack</a>
        </li>
      </ul>
      <h2>Interesting</h2>
      <p>Ephemeral list of interesting-ness ordered by year</p>
      <h3>2026</h3>
      <ul>
        <li>
          <a href="https://typst.app">Typst</a>
        </li>
        <li>
          <a href="https://danluu.com/game/qwertyuiop">QWERTYUIOP</a>
        </li>
      </ul>
    </Page>
  );
};

export default GoodPage;
