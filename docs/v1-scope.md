# Calorie Tracker — V1 Scope

## Objectives

Give users a simple way to see whether they're over or under their daily calorie goal, with minimal friction to log a meal. Support real accounts so data isn't tied to one browser or device. Make the app installable so it feels native, without app store overhead. Keep the data model and codebase simple enough to extend cleanly into v2 (food database, macros, trends).

## Functionality

**Accounts and sessions.** Email/password sign-up and login via Supabase Auth, plus password reset. Sessions persist via cookies and refresh automatically; signed-out users are redirected to login, signed-in users are redirected away from the auth pages. Each user's data is isolated at the database level via row-level security — no user can read or write another user's rows.

**Daily calorie goal.** User sets a daily calorie target from Settings. New accounts default to 2000 calories. The goal can be changed at any time and immediately affects the dashboard.

**Meal logging.** From the dashboard, add a meal with name, calorie count, and type (breakfast, lunch, dinner, snack) for the current day, using the user's own profile timezone to decide what "today" is. Today's meals list updates instantly, each removable individually. A progress bar shows consumed vs. goal, turning red when over.

**Food database search and nutrition tracking.** Typing a food name searches USDA FoodData Central (generic/whole foods), Open Food Facts (branded/packaged products), and a curated Nigerian/African dish list together, merging results into one list. Picking a result autofills name and calories, with a quantity field to scale servings; manual entry is still available for anything not found. Where a provider reports them, protein, carbs, fat, fiber, sugar, and sodium are captured alongside calories and scale with the chosen quantity — each nutrient is independently nullable, so an unknown value stays unknown rather than being guessed. The local dish list adds estimated protein/carbs/fat (no fiber/sugar/sodium yet), clearly marked as estimates rather than sourced values. The dashboard shows a macro summary once at least one of the day's meals has that data.

**History.** Pick any past date to see that day's goal, total consumed, remaining, and full meal list. Read-only — for reviewing trends day to day, not editing past entries.

**Reusable meal plans.** Save named plans made of reusable food items (built via food search or manual entry, carrying the same nutrition data as a logged meal). Reorder, edit, or remove a plan's items from the Plans page. Applying a plan to any date inserts each of its items as independent, freshly-dated meals in one atomic step — it never overwrites meals already logged that day, and later edits to the plan don't change meals already applied.

**Meal schedule and future-dated logging.** Separately from reusable plans, the Plans page also supports a user-defined daily meal schedule (custom, reorderable slots such as "Afternoon snack") and logging meals against any future date.

**Reminders.** Set a time and label (e.g. "7:00 PM — Log dinner"), toggle reminders on/off, delete them. Reminders fire as real background push notifications via a service worker and a server-side cron, evaluated in the user's own profile timezone — they work even when the app isn't open in a tab.

**Installable app.** Manifest, icons, and a service worker let the app be installed to a phone or desktop home screen and cache a basic offline shell.

**Data and sync.** All data lives in Postgres via Supabase rather than local device storage, so it's available on any device the user logs into.

## Known limitations (deferred, not v1 bugs)

Food search is text-only, no barcode or camera scanning. Local-dish nutrition values (calories and macros) are estimates, not sourced from a nutrition database or lab-measured. No AI-powered guidance. Weekly trend charts beyond the existing progress page are limited.

## Planned for V2

Barcode/camera food scanning, fiber/sugar/sodium estimates for local dishes, deeper trend charts, and personalized AI guidance.
