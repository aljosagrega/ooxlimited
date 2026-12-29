"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, CheckCircle2 } from "lucide-react";

export default function Enquiry({ newsletter = false }: { newsletter?: boolean }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError("");
    const data = new FormData(event.currentTarget);
    try {
      const response = await fetch(newsletter ? "/api/newsletter/" : "/api/contact/", {
        method: "POST",
        body: data,
      });
      const result = await response.json();
      if (response.ok && result.status === "OK") setSuccess(true);
      else setError(result.error || "Please check your details and try again.");
    } catch {
      setError("Couldn’t reach the studio. Please try again.");
    } finally {
      setPending(false);
    }
  }
  if (success)
    return (
      <div className="enquiry" role="status">
        <CheckCircle2 size={42} color="#63f6af" />
        <h2>{newsletter ? "Signup received!" : "Message received!"}</h2>
        <p>{newsletter ? "Look out for a confirmation email." : "Thanks for getting in touch with OOX."}</p>
        <Link className="plain" href="/#games">
          Explore games <ArrowRight />
        </Link>
      </div>
    );
  return (
    <form className="enquiry" onSubmit={submit}>
      {!newsletter && (
        <label>
          Your name
          <input name="name" autoComplete="name" required maxLength={140} />
        </label>
      )}
      <label>
        Email address
        <input name="email" type="email" autoComplete="email" required maxLength={254} />
      </label>
      {!newsletter && (
        <>
          <label>
            Tell us about your project
            <textarea name="message" rows={5} required maxLength={6000} />
          </label>
          <label className="opt-in">
            <input name="optIn" type="checkbox" /> Send me occasional studio news.
          </label>
        </>
      )}
      <div className="actions">
        <button className="btn" disabled={pending}>
          {pending ? "Sending…" : newsletter ? "Subscribe" : "Send message"} <ArrowRight size={19} />
        </button>
        <Link href="/privacy/">Privacy policy</Link>
      </div>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
