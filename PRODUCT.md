# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: anyone with a long link who wants a short one right now. They paste, shorten, copy, share and leave, often without an account.

Secondary (served by the product, not the design priority): signed-in users who manage links and groups, Pro subscribers who read analytics, and developers who use the public API.

## Product Purpose

quickurl turns long URLs into short ones that can be shared in chats, e-mails or anywhere else. Success is a visitor holding a copied short link within seconds of arriving.

## Operating Context

Home: paste a URL, pass a Cloudflare Turnstile check, shorten, copy. Signed in: dashboard with links and groups, link editing, account settings (2FA, API keys, e-mail change, CSV/XLSX/JSON import and export), subscription management, and analytics (Pro).

## Capabilities and Constraints

- Free plan: 20 links per month, 5 groups. Pro plan ($7.50/month): 200 links per month, 50 groups, custom slug, use limits, expiration date, changing the original URL, analytics, password protection, import/export.
- QR code for links, malicious URL check, public API.
- Stack: Next.js (App Router), React, Tailwind CSS 4, Radix/shadcn components, Prisma, Recharts.
- The interface copy is in English.

## Brand Commitments

- Name written "quickurl" in lowercase, and the existing chain-link logo (`public/assets/logo/`).
- Lime green as the brand colour.
- Dark theme on every screen.
- An animated background is wanted; the earlier WebGL fluid effect itself is not required.
- The product is no longer in beta; no "beta" label.
- Existing voice: lowercase, short, plain.
- Modern, uncluttered screens with fluid motion, glow animation on components and transitions between pages (stated preference).

## Evidence on Hand

Real feature list and plan limits (pricing page), changelog (`changelog.md`), public GitHub repository, privacy policy (`public/privacyPolicy.html`), API documentation page. There are no testimonials, customer logos, usage figures or benchmarks; none may be invented.

## Product Principles

1. The link comes first: shortening needs no account and no detour.
2. Show the result where the person already is, ready to copy.
3. Paid features are labelled honestly and never block the free path.
