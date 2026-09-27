"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { Github, Linkedin, Mail, Globe } from "lucide-react";

const links = [
  { label: "LinkedIn", href: "https://linkedin.com/in/vignesh-kumar-u-65442b256", icon: Linkedin },
  { label: "GitHub", href: "https://github.com/viki22uied", icon: Github },
  { label: "Email", href: "mailto:vigneshkumaru24@gmail.com", icon: Mail },
  { label: "Portfolio", href: "https://vignesh-kumar-u.netlify.app", icon: Globe },
];

function encodeForm(data: Record<string, string>) {
  return Object.keys(data)
    .map((key) => `${encodeURIComponent(key)}=${encodeURIComponent(data[key])}`)
    .join("&");
}

type Status = "idle" | "submitting" | "success" | "error";

const inputStyle = {
  background: "var(--bg-primary)",
  borderColor: "var(--border-color)",
  color: "var(--text-primary)",
};

export function Contact() {
  const [status, setStatus] = useState<Status>("idle");

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const payload: Record<string, string> = { "form-name": "contact" };
    data.forEach((value, key) => {
      payload[key] = String(value);
    });

    setStatus("submitting");
    try {
      const res = await fetch("/", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: encodeForm(payload),
      });
      if (!res.ok) throw new Error(`Status ${res.status}`);
      setStatus("success");
      form.reset();
    } catch {
      setStatus("error");
    }
  }


  return (
    <section id="contact" className="section-reveal system-section pb-36">
      <div className="mx-auto max-w-4xl text-center">
        <p
          className="mb-2 flex items-center justify-center gap-3 text-xs uppercase tracking-[0.32em]"
          style={{ color: "var(--text-secondary)", fontFamily: "'JetBrains Mono', 'Fira Code', monospace" }}
        >
          <span style={{ color: "var(--gold)" }}>08</span>
          <span className="h-px w-8" style={{ background: "linear-gradient(90deg, transparent, var(--gold), transparent)" }} />
          The Desk
          <span className="h-px w-8" style={{ background: "linear-gradient(90deg, transparent, var(--gold), transparent)" }} />
        </p>
        <h2 className="text-4xl font-semibold md:text-5xl">Let&apos;s Build Alpha Together</h2>
        <p
          className="mx-auto mt-4 max-w-xl text-sm leading-relaxed"
          style={{ color: "var(--text-secondary)" }}
        >
          Open to quant research, AI engineering, and FinTech opportunities. Based in Bengaluru, India.
        </p>
        <p
          className="mx-auto mt-2 text-sm"
          style={{ color: "var(--text-secondary)", fontFamily: "'JetBrains Mono', 'Fira Code', monospace" }}
        >
          vigneshkumaru24@gmail.com
        </p>
        <div className="mt-10 flex justify-center gap-5">
          {links.map(({ label, href, icon: Icon }) => (
            <a
              key={label}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="gold-glow-hover rounded-full border p-4 transition-all duration-200 hover:text-[var(--gold)]"
              style={{ borderColor: "var(--border-color)", color: "var(--text-secondary)" }}
              aria-label={label}
            >
              <Icon size={20} />
            </a>
          ))}
        </div>

        <form
          name="contact"
          data-netlify="true"
          netlify-honeypot="bot-field"
          onSubmit={handleSubmit}
          className="mx-auto mt-14 flex max-w-md flex-col gap-4 text-left"
        >
          <input type="hidden" name="form-name" value="contact" />
          <p className="hidden" aria-hidden="true">
            <label>
              Don&apos;t fill this out: <input name="bot-field" tabIndex={-1} autoComplete="off" />
            </label>
          </p>
          <input
            name="name"
            type="text"
            required
            placeholder="Name"
            className="rounded-lg border px-4 py-3 text-sm outline-none transition-colors focus:border-[var(--gold)]"
            style={inputStyle}
          />
          <input
            name="email"
            type="email"
            required
            placeholder="Email"
            className="rounded-lg border px-4 py-3 text-sm outline-none transition-colors focus:border-[var(--gold)]"
            style={inputStyle}
          />
          <textarea
            name="message"
            required
            rows={4}
            placeholder="Message"
            className="rounded-lg border px-4 py-3 text-sm outline-none transition-colors focus:border-[var(--gold)]"
            style={inputStyle}
          />
          <button
            type="submit"
            disabled={status === "submitting"}
            className="gold-glow-hover rounded-lg border px-4 py-3 text-sm font-medium uppercase tracking-[0.2em] transition-all duration-200 hover:text-[var(--gold)] disabled:opacity-50"
            style={{ borderColor: "var(--border-color)", color: "var(--text-secondary)" }}
          >
            {status === "submitting" ? "Sending..." : "Send Message"}
          </button>
          {status === "success" && (
            <p className="text-sm" style={{ color: "var(--gold)" }}>
              Message sent. I&apos;ll get back to you soon.
            </p>
          )}
          {status === "error" && (
            <p className="text-sm" style={{ color: "#ff6b6b" }}>
              Something went wrong. Please try again or email me directly.
            </p>
          )}
        </form>

        <p
          className="mt-16 text-xs tracking-[0.2em] uppercase"
          style={{ color: "var(--text-secondary)", fontFamily: "'JetBrains Mono', 'Fira Code', monospace" }}
        >
          Built with precision. Designed for alpha.
        </p>
      </div>
    </section>
  );
}
