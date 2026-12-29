import { SiteFrame } from "@/components/site-frame";

export default function NotFound() {
  return (
    <SiteFrame>
      <section className="hero container" data-act="loss">
        <h1>This page is not here</h1>
        <div className="hero-text">
          <p className="lead">The descent stopped in the wrong place. Start again from the top.</p>
          <div className="actions"><a className="btn btn--primary" href="/">Go to the home page</a></div>
        </div>
      </section>
    </SiteFrame>
  );
}
