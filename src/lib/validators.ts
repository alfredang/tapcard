import { z } from "zod";
import { THEMES, type ThemeKey } from "@/lib/themes";

// Shared validation schemas used by both client forms and API route handlers.

// Accept string, empty string, null (Prisma's value for unset columns), or
// undefined — so a persisted card round-trips cleanly through PATCH validation.
const optionalUrl = z
  .string()
  .trim()
  .url("Enter a valid URL")
  .or(z.literal(""))
  .nullish();

const optionalStr = z
  .string()
  .trim()
  .max(2000)
  .or(z.literal(""))
  .nullish();

// An image field that may hold either a hosted URL or an inline base64 data URL
// (uploaded photo). Much larger cap than optionalStr so a data URL round-trips.
const optionalImage = z
  .string()
  .trim()
  .max(3_500_000)
  .or(z.literal(""))
  .nullish();

const optionalEmail = z
  .string()
  .trim()
  .email("Enter a valid email")
  .or(z.literal(""))
  .nullish();

// Derived from the theme registry so new templates are accepted without
// touching this file (a hardcoded 6-value enum silently rejected the rest).
const themeSchema = z.enum(Object.keys(THEMES) as [ThemeKey, ...ThemeKey[]]);

export const cardSchema = z.object({
  fullName: z.string().trim().min(1, "Full name is required").max(120),
  jobTitle: optionalStr,
  company: optionalStr,
  department: optionalStr,
  bio: z.string().trim().max(1000).or(z.literal("")).nullish(),
  about: z.string().trim().max(2000).or(z.literal("")).nullish(),
  tagline: optionalStr,

  mobile: optionalStr,
  officePhone: optionalStr,
  whatsapp: optionalStr,
  email: optionalEmail,
  website: optionalUrl,
  address: optionalStr,

  linkedin: optionalStr,
  facebook: optionalStr,
  instagram: optionalStr,
  tiktok: optionalStr,
  twitter: optionalStr,
  telegram: optionalStr,
  youtube: optionalStr,

  profilePhoto: optionalImage,
  companyLogo: optionalImage,
  coverBanner: optionalImage,

  theme: themeSchema.default("MODERN"),
  accentColor: z
    .string()
    .regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, "Use a hex color")
    .or(z.literal(""))
    .nullish(),
  published: z.boolean().optional(),
});

export type CardInput = z.infer<typeof cardSchema>;

/// For PATCH: only the fields sent. Never `cardSchema.partial()` — Zod 4
/// still fills in `.default()`s under partial(), so every update that left
/// out `theme` (the app's changed-fields saves, a LinkedIn photo…) reset the
/// card's design to MODERN.
export const cardUpdateSchema = cardSchema
  .extend({ theme: themeSchema.optional() })
  .partial();

export const leadSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  email: optionalEmail,
  phone: optionalStr,
  company: optionalStr,
  message: z.string().trim().max(1000).or(z.literal("")).nullish(),
});

export type LeadInput = z.infer<typeof leadSchema>;

export const contactSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  company: optionalStr,
  position: optionalStr,
  email: optionalEmail,
  phone: optionalStr,
  whatsapp: optionalStr,
  address: optionalStr,
  // Room for the Office/Website/LinkedIn lines, opportunities and the dated
  // "Before the card scanned on …" history a merge adds.
  notes: z.string().trim().max(10000).or(z.literal("")).nullish(),
  tags: optionalStr,
});

export type ContactInput = z.infer<typeof contactSchema>;

export const dealSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(160),
  value: z.coerce.number().min(0).default(0),
  stage: z
    .enum([
      "NEW_LEAD",
      "CONTACTED",
      "QUALIFIED",
      "PROPOSAL",
      "NEGOTIATION",
      "WON",
      "LOST",
    ])
    .default("NEW_LEAD"),
  contactId: z.string().optional().or(z.literal("")),
  notes: z.string().trim().max(2000).optional().or(z.literal("")),
});

export type DealInput = z.infer<typeof dealSchema>;

export const registerSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(8, "Use at least 8 characters").max(100),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

export const contactFormSchema = z.object({
  name: z.string().trim().min(1).max(120),
  company: optionalStr,
  email: z.string().trim().email(),
  phone: optionalStr,
  message: z.string().trim().min(1).max(2000),
});
