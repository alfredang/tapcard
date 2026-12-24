"use client";

import { useState } from "react";
import { Mail, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";

// Feedback with a Title and a Message, sent through the user's own WhatsApp or
// mail app — the same two routes as the iOS app's About tab (1.7.0).
const SUPPORT_WHATSAPP = "6588666375";
const SUPPORT_EMAIL = "enquiry@tertiaryinfotech.com";
const SIGNATURE = "— LahLah Card web";

export function FeedbackForm() {
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [sentVia, setSentVia] = useState<string | null>(null);

  const subject = title.trim() ? `LahLah Card feedback: ${title.trim()}` : "LahLah Card feedback";
  const canSend = message.trim().length > 0;
  const whatsapp = `https://wa.me/${SUPPORT_WHATSAPP}?text=${encodeURIComponent(
    `${subject}\n\n${message.trim()}\n\n${SIGNATURE}`,
  )}`;
  const email = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(
    `${message.trim()}\n\n${SIGNATURE}`,
  )}`;

  return (
    <div className="space-y-4">
      <p className="text-muted-foreground text-sm">
        Tell us what you love or what we can improve. Your note opens in WhatsApp or your mail app,
        ready to send.
      </p>
      <div>
        <Label htmlFor="feedback-title">Title</Label>
        <Input
          id="feedback-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="A short subject"
          maxLength={120}
        />
      </div>
      <div>
        <Label htmlFor="feedback-message">Message</Label>
        <Textarea
          id="feedback-message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Share your thoughts…"
          rows={6}
        />
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <SendLink href={whatsapp} enabled={canSend} external onSend={() => setSentVia("WhatsApp")} variant="secondary" className="border-transparent bg-[#25D366] text-white hover:bg-[#1fb855]">
          <Send className="h-4 w-4" /> Send via WhatsApp
        </SendLink>
        <SendLink href={email} enabled={canSend} onSend={() => setSentVia("your mail app")} variant="primary">
          <Mail className="h-4 w-4" /> Send via Email
        </SendLink>
      </div>
      <p className="text-muted-foreground text-center text-xs" aria-live="polite">
        {sentVia ? `Thanks! Finish sending in ${sentVia}.` : `WhatsApp +65 8866 6375 · ${SUPPORT_EMAIL}`}
      </p>
    </div>
  );
}

function SendLink({
  href,
  enabled,
  external,
  onSend,
  variant,
  className,
  children,
}: {
  href: string;
  enabled: boolean;
  external?: boolean;
  onSend: () => void;
  variant: "primary" | "secondary";
  className?: string;
  children: React.ReactNode;
}) {
  if (!enabled) {
    return (
      <Button type="button" disabled variant={variant} className={className}>
        {children}
      </Button>
    );
  }
  return (
    <Button asChild variant={variant} className={className}>
      <a href={href} onClick={onSend} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
        {children}
      </a>
    </Button>
  );
}
