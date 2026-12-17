"use client";
// components/contact/ChatLeadForm.tsx: the follow-up step inside the chat. Shown once, after the bot's first answer, so the visitor has
// seen what the chat does before it asks for anything. Optional: "No thanks" removes it for the rest of the conversation.
import { type FormEvent, type ReactElement, useId, useState } from "react";
import { CONTACT_LEAD } from "@/content/contact";
import { captureLead, EMAIL_PATTERN } from "@/lib/oyechats-chat";

interface Props {
  readonly sessionId: string;
  readonly botKey: string;
  readonly onSent: () => void;
  readonly onSkip: () => void;
}

type FieldError = "name" | "email" | "failed";

export function ChatLeadForm({ sessionId, botKey, onSent, onSkip }: Props): ReactElement {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<FieldError | null>(null);
  const [sending, setSending] = useState(false);
  const nameId = useId();
  const emailId = useId();
  const errorId = useId();

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    if (cleanName === "") return setError("name");
    if (!EMAIL_PATTERN.test(cleanEmail)) return setError("email");
    setError(null);
    setSending(true);
    try {
      await captureLead({ name: cleanName, email: cleanEmail, sessionId, botKey });
      onSent();
    } catch {
      setError("failed");
      setSending(false);
    }
  }

  return (
    <form onSubmit={(event) => void submit(event)} noValidate className="ct-lead" aria-describedby={error === null ? undefined : errorId}>
      <p className="ct-lead-prompt">{CONTACT_LEAD.prompt}</p>
      <label htmlFor={nameId} className="ct-lead-label">{CONTACT_LEAD.name}</label>
      <input id={nameId} type="text" value={name} onChange={(event) => setName(event.target.value)} maxLength={120} autoComplete="name" aria-invalid={error === "name"} className="ct-chat-input" />
      <label htmlFor={emailId} className="ct-lead-label">{CONTACT_LEAD.email}</label>
      <input id={emailId} type="email" value={email} onChange={(event) => setEmail(event.target.value)} maxLength={254} autoComplete="email" inputMode="email" aria-invalid={error === "email"} className="ct-chat-input" />
      {error === null ? null : <p id={errorId} role="alert" className="ct-lead-error">{CONTACT_LEAD.errors[error]}</p>}
      <div className="ct-lead-actions">
        <button type="submit" disabled={sending} className="ct-lead-submit">{sending ? CONTACT_LEAD.sending : CONTACT_LEAD.submit}</button>
        <button type="button" disabled={sending} onClick={onSkip} className="ct-lead-skip">{CONTACT_LEAD.skip}</button>
      </div>
    </form>
  );
}
