<div align="center">

<img src="public/favicon.svg" width="88" alt="Tomato" />

# Tomato

**A browser with companions who actually finish the job.**

No copy-paste. No credit packs. You bring the key.

[Run it](#run-it) · [Companions](#companions) · [Job loops](#job-loops) · [How it works](#how-it-works)

<br />

[![React](https://img.shields.io/badge/React_19-111111?style=flat-square&logo=react&logoColor=61DAFB)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-111111?style=flat-square&logo=typescript&logoColor=3178C6)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-111111?style=flat-square&logo=vite&logoColor=646CFF)](https://vite.dev)
[![Electron](https://img.shields.io/badge/Electron-111111?style=flat-square&logo=electron&logoColor=9FEAF9)](https://www.electronjs.org)
[![Tailwind](https://img.shields.io/badge/Tailwind_v4-111111?style=flat-square&logo=tailwindcss&logoColor=38BDF8)](https://tailwindcss.com)

<br />

<img src="src/assets/hero.png" alt="Tomato — a browser with companions" width="920" />

<p>
  <img src="public/companions/ripe.png" alt="Ripe" height="72" />
  <img src="public/companions/vine.png" alt="Vine" height="72" />
  <img src="public/companions/harvest.png" alt="Harvest" height="72" />
  <img src="public/companions/canopy.png" alt="Canopy" height="72" />
</p>

</div>

---

Tomato is an **agentic browser**. Companions sit next to the live tab, read what you see, click and type when you ask, and stop before anything irreversible.

It is shaped like [Strawberry](https://strawberrybrowser.com) — desktop Chromium, logged-in sessions, approve-before-send — without a staffing-style credit meter. You paste an OpenAI, Anthropic, or OpenRouter key. Browsing is free. The model is yours.

## Why Tomato

| | ChatGPT + Chrome | Credit-metered agent browsers | Tomato |
| --- | --- | --- | --- |
| Sees the current tab | No | Yes | Yes |
| Clicks, types, extracts | No | Yes | Yes |
| Logged-in LinkedIn / Gmail | No | Desktop session | Desktop session |
| Approve before Send | — | Yes | Yes, twice |
| AI billing | Tokens | Credits + overage | **Your key** |
| Memory you can edit | Chats | Hidden | Local markdown files |
| Start now | Yes | Installer | `npm run desktop` |

## Companions

Six roles. Same browser. Different jobs.

| Companion | Job | Ask it |
| --- | --- | --- |
| **Ripe** | General operator | *What is this page?* |
| **Vine** | Sales | *Find 8 VP of Sales leads at Series B startups* |
| **Harvest** | Talent | *Source 10 senior frontend engineers* |
| **Canopy** | Ops | *Morning brief from this page* |
| **Pulp** | Extract | *Pull pricing for every plan into a sheet* |
| **Shade** | Research | *Build a competitive brief on Mixpanel, Amplitude, and PostHog* |

## Job loops

Vine and Harvest do not dump URLs. They run the loop:

1. Hunt public sources (unique hosts, parallel readers)
2. Qualify **fit / maybe / no**
3. Pick a channel — connection, DM, email, or skip
4. Draft **at most 5** notes — nothing sends
5. Log a **local pipeline** (CRM/ATS shape, on this device)
6. Queue follow-ups for **day 5** and **day 14**

On desktop, open a profile you already logged into. Approve to type. Approve again to Send, Connect, or InMail. Cap is **5 profiles per run**. Tomato never asks for a password.

Connect HubSpot or Ashby in the sidebar to label a local artifact. Tomato does **not** write to those APIs.

## Run it

**Desktop** is the real loop — a Chromium window that can hold LinkedIn, Gmail, or HubSpot after *you* sign in.

```bash
git clone https://github.com/alexbieber/tomato.git
cd tomato
npm install
npm run desktop
```

In-browser only (no logged-in sessions):

```bash
npm run dev
```

Then open [http://localhost:5173](http://localhost:5173) and launch `/app`.

### Your key

Settings → paste an OpenAI, Anthropic, or OpenRouter key.

Without a key, **Ripe Lite** still reads the tab, hunts public sources, and drafts local briefs.

### Try these

```
Find 8 VP of Sales leads at Series B startups
Source 10 senior frontend engineers
Build a competitive brief on Mixpanel, Amplitude, and PostHog
Morning brief from this page
Chase follow-ups
```

## How it works

```
┌─────────────────────────────────────────────────────────┐
│  Tomato window                                          │
│  ┌──────────────┐   snapshot / click / type             │
│  │  Live tab    │ ◄─────────────────────────────┐       │
│  │  (you log in)│                               │       │
│  └──────────────┘                               │       │
│         │                                       │       │
│         ▼                                       │       │
│  Companion (Ripe, Vine, …)  ── plan ── Approve ─┘       │
│         │                                               │
│         ├─ parallel readers (public web)                │
│         ├─ local pipeline + day 5 / 14 routines         │
│         └─ artifacts, skills, memory (this device)      │
└─────────────────────────────────────────────────────────┘
```

- **Web** (`npm run dev`) — proxy reader + iframe. Fine for public pages.
- **Desktop** (`npm run desktop`) — Electron webview, `persist:tomato` session. This is how logged-in work happens.
- **Plan mode** — high-stakes tasks show an approach first.
- **Skills** — saved prompts on the companion.
- **Routines** — skills on a schedule, while this window is open.
- **Pipeline** — local CRM/ATS. Open it from the sidebar.

## Safety

Tomato is built to sit next to a live account without becoming a scraper.

- You log in. Tomato never asks for passwords, cookies, or one-time codes in chat.
- Send / Connect / InMail / checkout needs **your** Approve.
- Outreach is capped at 5 per run, human pace — not 100 unattended InMails.
- Memory, vault, and API keys stay in `localStorage` on this device.
- Banking hosts can be excluded in Settings.

## Stack

Vite · React 19 · TypeScript · Tailwind v4 · optional Electron.

| Path | What |
| --- | --- |
| `src/browser/` | The product (`/app`) |
| `src/lib/` | Agent, jobs, pipeline, live session |
| `src/characters/` | Companion portraits |
| `src/marketing/` | Site pages |
| `electron/` | Desktop shell |

## Status

Open prototype. Companions, BYOK agent, desktop live tab, pipeline, and job loops are real. OAuth CRM/ATS writes, cloud routines, and team sync are not — and the credit meter is intentionally absent.

---

<div align="center">

**Finish the job. Keep the key.**

[github.com/alexbieber/tomato](https://github.com/alexbieber/tomato)

</div>
