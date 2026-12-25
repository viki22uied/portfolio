import { RunReadout } from "@/components/run-readout";

export function Hero() {
  return (
    <section id="home" className="hero container" data-act="loss">
      <h1><span className="rise"><span>I build ML systems</span></span> <span className="rise"><span>and test them</span></span></h1>
      <div className="hero-text">
        <p className="lead">AI and data science graduate in Bengaluru, looking for ML engineering and MLOps roles.</p>
        <div className="actions">
          <a className="btn btn--primary" href="#contact">Get in touch</a>
          <a className="btn" href="/resume.pdf" download="Vignesh_Kumar_U_Resume.pdf">Download resume</a>
        </div>
      </div>
      <RunReadout />
    </section>
  );
}
