export default function PortfolioPage() {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="site-header">
        <a className="wordmark" href="#main">
          Portfolio<span> / Projects</span>
        </a>
        <nav aria-label="Main navigation">
          <a href="#projects">Selected work</a>
        </nav>
      </header>
      <main id="main">
        <section className="intro" aria-labelledby="intro-title">
          <p className="eyebrow">Projects & experiments</p>
          <h1 id="intro-title">
            Small habits.
            <br />
            <span>Thoughtful software.</span>
          </h1>
          <p className="intro-copy">
            A place for the tools I build, starting with a project for everyday routines.
          </p>
          <a className="button" href="#projects">
            Explore the work
          </a>
        </section>
        <section id="projects" className="projects" aria-labelledby="projects-title">
          <div className="section-heading">
            <h2 id="projects-title">Selected work</h2>
            <p>One project. Several ways to use it.</p>
          </div>
          <article className="project">
            <div className="project-art" aria-hidden="true">
              <div className="habit-mark">
                h<span>.</span>
              </div>
              <div className="habit-grid">
                {Array.from({ length: 35 }, (_, index) => (
                  <span key={index} />
                ))}
              </div>
              <p>A little progress, every day.</p>
            </div>
            <div className="project-copy">
              <p className="eyebrow">Personal productivity</p>
              <h3>Habit Tracker</h3>
              <p>
                A project for organizing habits and goals, with a web application and mobile and
                desktop builds.
              </p>
              <ul className="tags" aria-label="Technologies">
                <li>Next.js</li>
                <li>TypeScript</li>
                <li>React</li>
              </ul>
            </div>
          </article>
        </section>
      </main>
      <footer>
        <p>Built one step at a time.</p>
        <a href="#main">Back to top</a>
      </footer>
    </>
  );
}
