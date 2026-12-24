# Otvorena komunikacija: website and members area (concept)

A redesign concept for [ok.org.rs](https://ok.org.rs/) with a members area behind a login. English and Serbian. This is a proposal, not the official website.

## See it

**Live preview:** https://djongo92.github.io/ok-website-concept/

Or open the files:

- **Website:** `web/site.html`
- **Members area:** `web/portal.html`
- **Tournament app (trial):** `web/app.html`, one invented tournament that every role shares
- **How it all works:** `web/how.html`, a map of the whole site and the app
- **Both, with a phone preview in the footer:** `web/index.html`

Run `npm start` and open the address it prints. Opening the files directly mostly works too, but the language choice may not carry over between pages.

## What is real and what isn't

The same code runs in two ways, depending on `web/js/config.js`.

| | Demo (as delivered) | Connected to a database |
|---|---|---|
| Login | Pick a role, no account | Link sent by email, core team approves each role |
| People, scores, courses, budget | Invented | Yours |
| Changes | Gone on reload (dates and news stay in that browser) | Saved |
| Who sees what | For show only | Enforced by the database |
| Sign-up form | Sends nothing | Saves the sign-up for the core team |

**No database is connected yet.** `docs/SETUP.md` explains how. Until then, don't put real names in.

## Not built yet

- Emails to people who sign up (confirmations, reminders, asking a parent or guardian). The core team has to write to them.
- Written answers to any question in "Ask the archive". The suggested questions have ready answers; anything else finds matching records. Inside Claude, Claude writes the answers.
- Direct import from Tabbycat. Results come in as a CSV file.
- Automatic deletion of old sign-ups.

## The editor

The core team edits the website from the members area. **News and dates** has articles (formatting, a photo, drafts, a day to appear) and dates that can repeat. **Page texts** reads the website and lets them reword any line, with a way back to the original. The rules are in `js/content-rules.js`, the screens in `js/portal-editor.js`. In the trial everything stays in the browser.

## The guide

A journey in five short chapters that points at things on the real page. It starts by itself on a first visit to the website, and the yellow button on every page brings it back. Add `?tour` to the address to start it again for someone who has been there before. The text is in `js/tour.js`. It switches itself off once a database is connected, because it describes the trial.

## The tournament app

It is a trial. Nothing is connected to Tabbycat, and the tournament lives in your browser. Open it in two windows of the same browser to be two people at once. The rules are in `js/app-demo.js`, the screens in `js/app.js`.

**Practice** in the same app is for the time between tournaments: timed speeches, a log, and team prep for a big competition. The rules, topics and motions are in `js/practice.js`, the screens in `js/app-practice.js`. What people write stays in their browser.

## Folders

- `web/`: the pages. No build step. `js/portal.js` holds the sections, `js/portal-forms.js` the forms, `js/store.js` saving and loading, `js/sr.js` the Serbian text.
- `supabase/migrations/`: the database and its access rules.
- `tests/`: checks the access rules as each role, and the rules of the trial tournament. Run `npm install`, then `npm test`.
- `docs/`: setup, data protection, questions for OK.
