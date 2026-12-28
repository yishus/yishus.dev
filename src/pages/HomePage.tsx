import Page, { NavItems } from "../Page";

const HomePage = () => {
  return (
    <Page
      title="Yishu See"
      description="Personal website of Yishu See — tool design, programming languages, puzzles, board games, and coffee."
      canonicalPath="/"
      hideNav
      mainClassName="landing"
    >
      <header>
        <div>
          <h1>Yishu See</h1>
          <nav aria-label="Main navigation">
            <ul>
              <NavItems />
            </ul>
          </nav>
        </div>
        <img
          alt="Picture of Yishu See"
          className="circle-img"
          src="/images/who_is_this.jpg"
          width={150}
          height={150}
          decoding="async"
        />
      </header>
      <h2>About</h2>
      <p>
        My name is Yishu (like a GitHub <i>issue</i>). My interest lies in tool
        design which has led me to explore areas such as programming languages
        and code bundling.
      </p>
      <p>
        Previously I worked on ads and marketplaces at Shopify, built web
        fundamentals at Carousell, and helped early start-up founders scale at
        Shiip.
      </p>
      <p>
        I received my BEng in Electrical Engineering from National University of
        Singapore, concentrating on human-computer interaction.
      </p>
      <p>
        I run a{" "}
        <a href="https://www.instagram.com/figment.coffee">weekend cafe</a> at
        home.
      </p>
      <h3>Highlights</h3>
      <ul>
        <li>
          <a href="https://www.recurse.com/">Recurse Center</a> (2020) where I
          got to meet other language design enthusiasts
        </li>
        <li>
          Talk - JSConf.Asia: Designing Components for Fun, Profit and Sanity
          (2019)
        </li>
      </ul>
      <h3>Interests</h3>
      <p>I&apos;m always excited to talk about:</p>
      <ul>
        <li>
          Tools. Especially personal knowledge management, spaced repetition and
          code editors.
        </li>
        <li>Programming language and type system</li>
        <li>
          Puzzles. I&apos;m a regular attendant at{" "}
          <a href="https://puzzledpint.org/">Puzzled Pint</a> and participated
          in the CMU Puzzle Hunt 2025 and supported the Singapore team at MIT
          Mystery Hunt.
        </li>
        <li>Malleable software, server driven UI</li>
        <li>
          Board games. I own 92 and have{" "}
          <a href="https://boardgamegeek.com/profile/yishus">recorded</a> plays
          of 382 games. My favorite mechanism is dice selection.
        </li>
        <li>Climbing, speed cubing, science of food making and coffee</li>
      </ul>
      <h3>Misc</h3>
      <p>
        This website is made as simple as possible and you can see its history{" "}
        <a href="https://github.com/yishus/yishus.dev">here</a>.
      </p>
    </Page>
  );
};

export default HomePage;
