# Connecting a real database

Use an account that belongs to Otvorena komunikacija, not to a person or another company. It will hold members' personal data.

1. **Create a Supabase project** in an EU region.
2. **Create the tables:** paste each file in `supabase/migrations/` into the SQL editor, oldest first, and run it once.
3. **Email:** set up your own SMTP sender under Authentication. The built-in one is meant for testing and only sends a few messages an hour.
4. **Addresses:** under Authentication, URL Configuration, set the site address and add the full address of `portal.html` to the redirect list.
5. **Connect the site:** put the project URL and the *publishable* (anon) key in `web/js/config.js`. That key is meant to be public. Never put the secret or service key there.
6. **Host the `web` folder** on any static host. Make `site.html` the home page. `index.html` is only the concept preview.
7. **First core login:** log in once on the site, then run this in the SQL editor:
   `select public.make_first_core('you@example.org');`
   It works only while there is no core login. After that, the core team approves everyone from "Logins and requests".
8. **Before launch:** remove the "Design concept" bar from `site.html`, update the privacy page, and try each role with a test email. Consider turning on CAPTCHA protection for logins, and add one to the sign-up form if it attracts spam.

## First week

1. Add course groups under Courses, then choose who teaches each one.
2. Load the oldest tab first. When a name in a later file looks like someone already there, the site asks whether it is the same person and remembers the answer.
3. When approving a debater, alum or member, check the suggested name. That link decides whose records they see.

Two different people with exactly the same name need something to tell them apart in the file, such as "Ana Petrović (FON)".
