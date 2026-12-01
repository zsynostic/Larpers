# ChefGuard

A kitchen assistant for one household. It keeps track of what is in the fridge, notices which food will spoil
first, and suggests what to cook tonight.

Course: CSC10014 - Computational Thinking, class 25C05, University of Science (VNU-HCM).
Group: **Larpers** (Group 8), final defense December 2026.

## Team

| # | Full name | ID | Role |
| - | --------- | -- | ---- |
| 1 | Tran Nguyen Hoang Huy | 25127354 | Leader, web and app developer, documentation |
| 2 | Ngo Dai Thien Phuc | 25127461 | Core engine developer |
| 3 | Nguyen Huy Hoang | 25127338 | Presenter, UI developer |
| 4 | Tran Ngoc Dung | 25127309 | Tester, benchmark |
| 5 | Cao Nguyen Gia Huy | 25127347 | Natural-language input and chat, UI developer |

## The problem

Most households do not throw food away on purpose. They buy it with a plan, push it to the back of a shelf, and
meet it again weeks later as something that has to be scraped into a bin. The second half of the problem arrives at
dinner time: the fridge already holds a meal, but someone has to notice the ingredients, remember which one expires
first, check who is eating, and check what the household avoids. Under time pressure the usual answer is to order
takeout, so the food stays where it was and the money leaves anyway.

ChefGuard treats the fridge as a state that changes, not a list someone has to remember. It estimates how long each
item will really last, keeps only the recipes that are safe for the people at the table, and orders the rest so the
food closest to spoiling is used first.

## What the app does

- Add food by typing a sentence, speaking, or scanning a receipt. Name, unit, compartment and expiry are filled in
  and can be corrected before saving.
- The whole fridge fits on one screen, sorted by how soon each item spoils. Expired items are separated at the end.
- Food is used up by portion, by opening a container, or by reporting it spoiled, and the expiry date follows.
- Suggestions show what is missing and what it costs. Cooking a dish subtracts the ingredients and records the meal.
- Allergies and diets are a hard filter. An unsafe recipe is never suggested, and when nothing is safe the app says
  so instead of offering a compromise.
- The chat reads the real inventory, so questions are answered about this fridge.
- Statistics show what was used, what was thrown away and what was saved.

It runs entirely in the browser, with no account and no server. Data lives in `localStorage` and can be exported and
imported as JSON.

## Repository layout

```
web/                 the app (React 19, Vite, TypeScript)
legacy/              the earlier Streamlit version, kept for reference
docs/                MVP pre-report, proposal report, commit log
PROJECTPROPOSAL/     final deliverables: report and deck, PDF plus source
```

## Running it

```bash
cd web
npm install
npm run dev      # http://localhost:5173
npm test         # 86 tests
npm run build
```

Node.js 20 or newer.

The earlier Streamlit version in `legacy/` still runs, but it is frozen:

```bash
cd legacy
pip install streamlit pandas openpyxl
streamlit run app_demo.py
```

## Documents

| File | Content |
| ---- | ------- |
| `PROJECTPROPOSAL/ChefGuard Report.pdf` | Final report, 36 pages (`.docx` alongside) |
| `PROJECTPROPOSAL/ChefGuard Presentation.pdf` | Final deck, 33 slides (`.pptx` alongside) |
| `docs/mvp_pre.md` | MVP pre-report: problem, pillars, requirements |
| `docs/proposal-report.md` | Course project proposal report, as submitted at the proposal stage |
| `docs/Git Commit Log.md` | Commit history for the proposal stage |

## Use of AI

Tools: ChatGPT, Gemini, Claude.

Used for brainstorming, reviewing the structure and wording of the report and the deck, looking up background
references, and explaining algorithms. All formulas, code and benchmark numbers in this repository were written and
verified by the team.
