# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

React + Vite (owner's choice, 2026-12-10: the same tools as the app, so the app's sky code and components can be reused). Deployed on Vercel. English only.

## Users

Two audiences, weighted equally (owner's answer):

- **People who might use Daylight every day**: students and desk workers in Thailand on a Windows PC who want their tasks, calendar, focus timer and music in one calm window. They arrive, decide whether it is for them, and download the installer.
- **People looking at the owner's work**: classmates, friends, recruiters. They should leave knowing the owner made something crafted and complete.

## Product Purpose

The website introduces Daylight and lets people download it, free. It is the app's only public face: there is no store listing, no source code, no account.

Success: a visitor understands within seconds that Daylight is a desktop dashboard lit by the real sky of the hour, feels the sky and the music, and downloads the .exe.

## Positioning

Daylight is a personal dashboard whose whole window is the real sky over Bangkok at this minute (sunrise, golden hour, night with stars), with every panel a slab of clear glass on top. Music is part of the work: Spotify on the PC plays through a spinning turntable, and the playing song's colour tints the whole app. "Good music comes with good work."

## Operating Context

- Daylight (the app) is a Windows desktop app (Tauri 2 + React), single user, offline-first, data in a local SQLite file. Source: `../daylight-2` (its PRODUCT.md and DESIGN.md hold the app's full product and visual truth).
- Launches for Thailand first (owner, 2026-12-10): the sky follows Bangkok's sun, dates are Bangkok time, weeks start Sunday, money is Thai baht, Thai public holidays are built in. The website says so plainly rather than promising a sky for every city.
- Visitors arrive on desktop mostly (it is a Windows app), but the page must work on phones (a link shared in chat).

## Capabilities and Constraints

What the app really does (claims must stay within this):
- Home: greeting, the sun's arc with the clock, the day's agenda, Next up, tasks, habits, training, money, countdowns, projects.
- Tasks and projects; Calendar (Year/Month/Week/Day), two-way sync with Apple Calendar on iCloud, Thai holidays.
- Focus timer with focus mode, a floating mini timer, rain sound; sticky notes that can float on top of other windows.
- Habits with streak heatmaps; Training planner; Expenses with budgets and recurring bills; Weekly review.
- Music: Spotify on this PC via Windows media controls (no account needed for now playing and controls), a turntable whose record spins and whose arm can be dragged to seek, vinyl colours and finishes, listening history and top songs/artists; optional Spotify sign-in for search, queue and playlists; the song's colour tints the app; "Pulse with the music".
- App launcher (Quick Access) and Screen Time.
- Themes: Bright, Sky, Dark built in; more from a Marketplace (Koi pond, Tide, Jelly, Komorebi, Reeded glass, Glass Block, First snow) that downloads without an app update.
- Idle mode (a quiet full-window clock on the sky), launch animation.

Constraints:
- Free. Only the Windows .exe installer is offered; source code is not published.
- Windows 10/11, x64. The installer is not code-signed (Windows SmartScreen will warn).
- Open questions (undecided, do not invent): where the .exe is hosted, version/size shown, the Spotify sign-in setup for other users, a Mac version (none exists).

## Brand Commitments

- Name: Daylight. Logo: `../daylight-2/src/assets/logo.png` (day) and `logo-night.png` (night artwork); app icon `../daylight-2/app-icon.png`.
- The two selling points to lead with (owner, binding): **the beauty of the sky that changes with the time of day**, and **music: "good music comes with good work."**
- The sky is the Sky theme's (`CLASSIC` in `../daylight-2/src/lib/sky.ts`); the owner's favourite moment is 17:10 (golden hour in December).
- Type: Sora for headings, Onest for body (the app's fonts), Anuphan behind both for Thai.

## Evidence on Hand

- The app itself, runnable as a demo build with fake data (`../daylight-2/demo/seed_demo.py`, identifier `com.phu.daylight2.demo`) for screenshots and recordings.
- The app's React code (sky, glass, turntable) can be recreated live on the page.
- No users, testimonials, download counts, press or ratings exist. Do not invent any.

## Product Principles

1. Show, don't tell: the page itself wears the live sky and plays like the app; screenshots and recreations over adjectives.
2. Two things first: the sky and the music. Everything else is supporting.
3. Honest: Bangkok's sky, Windows only, free, unsigned installer, no invented numbers.
4. Calm like the app: one moving accent, glass over sky, nothing noisy.

## Accessibility & Inclusion

Readable contrast on glass over every sky phase, visible keyboard focus, and respect for reduced motion (the live sky and turntable hold still).
