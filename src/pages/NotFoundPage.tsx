import Page from "../Page";
import { SITE_TITLE } from "../utils";

const NotFoundPage = () => {
  return (
    <Page title={`Dead end — ${SITE_TITLE}`} description="Page not found.">
      <h1>Dead end</h1>
      <p>
        You have reached a dead end. Check out my{" "}
        <a href="https://puzzledpint.org/events/september-2024/">
          favourite puzzled pint event
        </a>{" "}
        or go somewhere by clicking the links above.
      </p>
    </Page>
  );
};

export default NotFoundPage;
