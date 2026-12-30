"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight } from "lucide-react";
import { Button, ErrorMessage, Input, Textarea } from "@/components/ui";
import { isValidEmail, normalizePhone } from "@/lib/validation";

interface ContactErrors {
  fullName?: string;
  email?: string;
  phone?: string;
  subject?: string;
  message?: string;
}

export function ContactForm() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<ContactErrors>({});
  const [gatewayNotice, setGatewayNotice] = useState<string | null>(null);

  const validate = (): ContactErrors => {
    const next: ContactErrors = {};
    if (fullName.trim().length < 2) {
      next.fullName = "Please enter your full name.";
    }
    if (!isValidEmail(email)) {
      next.email = "Please enter a valid email address.";
    }
    if (phone.trim() && !normalizePhone(phone)) {
      next.phone =
        "Enter a valid Ethiopian phone number (e.g. 0911223344 or +251911223344) or international number.";
    }
    if (subject.trim().length < 3) {
      next.subject = "Please provide a brief subject.";
    }
    if (message.trim().length < 10) {
      next.message = "Please include at least 10 characters in your message.";
    }
    return next;
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setGatewayNotice(null);

    const validationErrors = validate();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    // Do NOT fabricate a successful backend submission.
    // The public inquiry endpoint contract is pending backend implementation.
    setGatewayNotice(
      "Your inquiry could not be submitted yet because the public contact inquiry endpoint is pending integration with the StayEase API Gateway. Please reach our reception team once backend services are connected."
    );
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-5 rounded-xl border border-border bg-surface p-6 shadow-card sm:p-8"
    >
      <div>
        <h2 className="font-display text-2xl font-normal text-primary">
          Send us a message
        </h2>
        <p className="mt-1.5 text-sm text-muted">
          Questions about room categories, arrival times, or upcoming stays?
          Share your inquiry below.
        </p>
      </div>

      {gatewayNotice ? (
        <ErrorMessage
          title="Backend endpoint pending"
          message={gatewayNotice}
        />
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Full name"
          required
          placeholder="Your full name"
          value={fullName}
          error={errors.fullName}
          onChange={(e) => setFullName(e.target.value)}
        />
        <Input
          label="Email address"
          type="email"
          required
          placeholder="you@example.com"
          value={email}
          error={errors.email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Phone number"
          type="tel"
          placeholder="Optional"
          value={phone}
          error={errors.phone}
          onChange={(e) => setPhone(e.target.value)}
        />
        <Input
          label="Subject"
          required
          placeholder="Reservation inquiry"
          value={subject}
          error={errors.subject}
          onChange={(e) => setSubject(e.target.value)}
        />
      </div>

      <Textarea
        label="Message"
        required
        rows={5}
        placeholder="Tell us how we can help plan your stay..."
        value={message}
        error={errors.message}
        onChange={(e) => setMessage(e.target.value)}
      />

      <Button
        type="submit"
        size="lg"
        rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
        className="w-full sm:w-auto"
      >
        Send message
      </Button>
    </form>
  );
}
