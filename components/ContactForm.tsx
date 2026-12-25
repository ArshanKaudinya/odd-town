"use client";
import { useAuth } from "@workos-inc/authkit-nextjs/components";
import { useMutation } from "convex/react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { api } from "@/convex/_generated/api";
import { useAttempt } from "@/lib/attempt";
import { useVisitor } from "@/lib/visitor";
import { Alert } from "./Alert";
import { Notice } from "./Notice";

export const ContactForm = () => {
  const { user } = useAuth();
  const visitor = useVisitor();
  const send = useMutation(api.contact.send);
  const { attempt, problem, busy } = useAttempt();
  const [typedEmail, setTypedEmail] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [wrong, setWrong] = useState({ email: "", message: "" });
  const [sent, setSent] = useState(false);
  const email = typedEmail ?? user?.email ?? "";

  if (sent) return <Notice title="Your message is in."><p>If it needs an answer, it will go to {email}.</p><Link href="/" className="ot-btn ot-btn--pop">Back to the town</Link></Notice>;
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const fields = event.currentTarget.elements as HTMLFormControlsCollection & { email: HTMLInputElement; message: HTMLTextAreaElement };
    const found = { email: fields.email.validity.valid ? "" : "Check your email address, so we can reply.", message: text.trim() ? "" : "Write a message first." };
    setWrong(found);
    if (found.email) return fields.email.focus();
    if (found.message) return fields.message.focus();
    if (visitor && (await attempt(() => send({ visitor, email, text })))) setSent(true);
  };
  return (
    <main className="ot-wrap ot-plain">
      <h1>Contact</h1>
      <p className="ot-soft">Ask a question, or say what went wrong.</p>
      <form className="ot-form" onSubmit={submit} noValidate>
        <label htmlFor="email">Your email</label>
        <input id="email" type="email" autoComplete="email" className="ot-field" required pattern=".+@.+\..+" maxLength={254} aria-invalid={Boolean(wrong.email)} aria-describedby="email-problem" value={email} onChange={(event) => { setTypedEmail(event.target.value); setWrong({ ...wrong, email: "" }); }} />
        <p id="email-problem" className="ot-wrong">{wrong.email}</p>
        <label htmlFor="message">Message</label>
        <textarea id="message" className="ot-field" rows={6} required maxLength={2000} aria-invalid={Boolean(wrong.message)} aria-describedby="message-problem" value={text} onChange={(event) => { setText(event.target.value); setWrong({ ...wrong, message: "" }); }} />
        <p id="message-problem" className="ot-wrong">{wrong.message}</p>
        {problem && <Alert>{problem}</Alert>}
        <button type="submit" className="ot-btn ot-btn--pop" disabled={busy || !visitor}>Send message</button>
      </form>
    </main>
  );
};
