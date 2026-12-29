"use client";

import { useState } from "react";
import { RevealText } from "@/components/ui/reveal-text";
import type { FormEvent } from "react";
function encodeForm(data: Record<string, string>) {
  return Object.keys(data)
    .map((key) => `${encodeURIComponent(key)}=${encodeURIComponent(data[key])}`)
    .join("&");
}

type Status = "idle" | "submitting" | "success" | "error";

export function Contact() {
  const [status, setStatus] = useState<Status>("idle");
  const [mail, setMail] = useState("");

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
      // The static file, not "/": the page answers 200 to any POST, so a lost message looks sent.
      const res = await fetch("/__forms.html", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: encodeForm(payload),
      });
      if (!res.ok) throw new Error(`Status ${res.status}`);
      setStatus("success");
      form.reset();
    } catch {
      setMail(`mailto:vigneshkumaru06@gmail.com?subject=${encodeURIComponent(`Message from ${payload.name}`)}&body=${encodeURIComponent(payload.message)}`);
      setStatus("error");
    }
  }

  return (
    <section id="contact" className="contact" data-act="basin">
      <div className="container contact-grid">
        <div>
          <RevealText as="h2" type="words">Hiring for ML or MLOps?</RevealText>
          <p className="lead">Send me the role and I will reply by email.</p>
          <p className="links contact-links">
            <a href="mailto:vigneshkumaru06@gmail.com">vigneshkumaru06@gmail.com</a>
            <a href="https://linkedin.com/in/vignesh-kumar-u-65442b256">LinkedIn</a>
            <a href="https://github.com/viki22uied">GitHub</a>
          </p>
        </div>

        <form name="contact" data-netlify="true" netlify-honeypot="bot-field" onSubmit={handleSubmit} onInput={() => window.dispatchEvent(new Event("scene:signal"))} className="title-block">
          <input type="hidden" name="form-name" value="contact" />
          <p hidden>
            <label>
              Don&apos;t fill this out: <input name="bot-field" tabIndex={-1} autoComplete="off" />
            </label>
          </p>
          <label><span>Name</span><input name="name" type="text" required autoComplete="name" /></label>
          <label><span>Email</span><input name="email" type="email" required autoComplete="email" /></label>
          <label className="wide"><span>Message</span><textarea name="message" required rows={5} /></label>
          <div className="wide form-foot">
            <button type="submit" className="btn btn--primary" disabled={status === "submitting"}>
              {status === "submitting" ? "Sending" : "Send message"}
            </button>
            <p role="status">
              {status === "success" && "Message sent. I will reply by email."}
              {status === "error" && <>This form is still in progress, so your message was not sent. <a href={mail}>Send it by email</a></>}
            </p>
          </div>
        </form>
      </div>
    </section>
  );
}
