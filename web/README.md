# ChefGuard

A kitchen assistant for one household. It keeps track of what is in the fridge, notices which food will spoil
first, and suggests what to cook tonight. It also keeps a shopping list and remembers what the family cannot eat.

## Running it

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # 86 tests
npm run build    # production build in dist/
```

Node.js 20 or newer. The app runs entirely in the browser and stores its data in `localStorage`, so there is no
account to create and nothing to set up. Settings include export and import of the whole dataset as JSON.

## What you can do

- **Add food** by typing a sentence, by speaking, or by scanning a receipt. The app fills in the name, the unit,
  the compartment and the expiry date for you, and you can correct any of them before saving.
- **See the fridge** on one screen: cold compartment, frozen compartment, and items kept outside. The food closest
  to spoiling comes first, and expired items are separated at the bottom.
- **Use food up** by marking half, a third or a quarter used, by marking a container opened, or by reporting it
  spoiled. The expiry date is recalculated each time.
- **Cook something.** Each suggestion shows what is missing and what it costs. Cooking the dish subtracts the
  ingredients from the fridge and records the meal.
- **Stay safe.** Allergies and diets are a hard filter, not a warning. A recipe that conflicts with the household
  is never suggested, and when nothing is safe the app says so instead of offering a compromise.
- **Ask the assistant.** The chat reads the real inventory, so a question about what is left or what to cook gets
  an answer about this fridge, not a generic recipe.
- **Review the week.** Statistics show what was used, what was thrown away, and what the household saved.

The household profile holds the members, their allergies and their diets. Seed data ships with four members and
eleven items so the app is usable the moment it opens.

## Layout

```
src/
  components/   screens, modals and drawers
  data/         recipes, shelf life, prices, seed state
  lib/          scheduling, parsing, chat, storage, receipt reading
  App.tsx       state and main flow
tests/          unit tests for the logic above
server.mjs      optional local server, only needed for Veryfi receipt scanning
```

## Receipt scanning

Two providers are supported, chosen in Settings. OCR.space works with a key the user pastes in, which is kept in
the browser. Veryfi is more accurate but its API does not allow direct browser calls, so it goes through
`server.mjs`; copy `.env.example` to `.env.local`, fill in the three values and run `npm start`. Never commit
`.env.local`.

## Credits

Dish icons come from Microsoft Fluent UI Emoji (MIT). Dish photographs come from Unsplash. Typefaces are Fraunces
and Be Vietnam Pro, served through Fontsource under the OFL. Recipes and shelf-life data come from the group
repository.
