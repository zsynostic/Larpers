# Legacy Streamlit app (archived)

This is the pre-rebuild version of ChefGuard: a single-file Streamlit app (`app_demo.py`, about 2000 lines) with four
tabs for profile, fridge, cooking and stats. It is kept for reference only.

The active codebase is [`../web`](../web). Do not add features here.

## Run

```bash
cd legacy
pip install streamlit pandas openpyxl
streamlit run app_demo.py
```

## Contents

```
app_demo.py       the whole UI, plus duplicated copies of the engine helpers
src/engine.py     scoring, urgency, allergen filter, meal planner (18 pytest cases)
src/router.py     text normalization and intent keywords
src/notify.py     expiry banners and toast actions
data/             seed data and receipt images used by the OCR demo
tests/            pytest suites for the engine
ingredients.xlsx  reference ingredient sheet
```
