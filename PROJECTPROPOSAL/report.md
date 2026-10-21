# Course Project Proposal: ChefGuard

## An Intelligent Virtual Assistant for Food Inventory Management & Personalized Meal Optimization

**Course:** CSC10014 - Computational Thinking

**Class:** 25C05

**Faculty:** Information Technology, University of Science, VNU-HCM

**Project Team:** Larpers (Group 8)

***

## Group Information

| # | Full Name | Student ID | Role | Mission |
|---|---|---|---|---|
| 1 | Cao Nguyễn Gia Huy | 25127347 | Team Leader | Project coordination, schedule planning, final decisions on solution directions |
| 2 | Ngô Đại Thiên Phúc | 25127461 | Developer | Core feature development, algorithm implementation (priority scoring, receipt parsing) |
| 3 | Nguyễn Huy Hoàng | 25127338 | Presenter | Presentation design and delivery, demo preparation |
| 4 | Trần Ngọc Dũng | 25127309 | Tester | Test case design, quality checks across environments, evaluation of the baseline |
| 5 | Trần Nguyễn Hoàng Huy | 25127354 | Documentation | Report writing, data collection, meeting minutes, internal document management |

## 1. The Ill-Defined Problem

### 1.1 Context

**Impulsive shopping and stockpiling.** Students and homemakers often shop on impulse, drawn in by last-minute sales or promotional bundles (such as "buy 2, get 1 free"). Food items are then crammed into the refrigerator, where new purchases inadvertently push older items into "dead zones": the back of the fridge or the very bottom of the shelves.

**Oversight and food waste.** Because few people track the shelf life of individual items, vegetables and fresh meat often mold, spoil or rot before they are even noticed. According to the UNEP Food Waste Index Report 2024, roughly 19% of the food available to consumers was wasted in 2022 across retail, food service and household settings.

**The pressure of decision-making ("What should I eat today?").** Every day, the person responsible for cooking faces 20 to 30 minutes of decision fatigue. Opening the refrigerator reveals a pile of random leftovers: half a carrot, a wedge of cabbage, a couple of eggs. Combining them into a complete meal feels unsolvable, so the fridge door gets closed and a delivery app gets opened instead. Living expenses climb, while the food inside the refrigerator sits neglected and unused.

### 1.2 Why is this problem ill-defined?

**Unclear and conflicting goals.** The user's request is vague: "Find something tasty, quick, and light." Terms like "tasty" and "light" are qualitative concepts without quantifiable values. On top of that, the goal of "using up ingredients about to spoil" often conflicts with the goal of "cooking what I actually crave today."

**Missing and uncertain input parameters.** Users rarely know exactly how many grams of meat remain in the fridge, when each vegetable was purchased, or whether an item is still safe to eat. The data the problem depends on is incomplete by nature.

**A dynamic environment.** Eating schedules shift unpredictably (spontaneous invitations to eat out, skipped meals), and the number of people sharing the household changes from day to day.

**Natural language lacks structure.** Everyday phrasing is ambiguous: "there's some meat left," "buy a bunch of greens," "give me something spicy but not fatty." None of these statements maps directly to a computable input.

## 2. The Well-Defined Problem

### 2.1 Problem formulation

| Component | Description |
|---|---|
| **Given** | Fridge inventory: ingredients, quantities, purchase dates and expiry estimates. Household profile: allergies, dietary preferences, daily budget. A Vietnamese recipe database with estimated costs. |
| **Find** | The top 3 daily meal recommendations, plus a shopping list for missing ingredients. |
| **Constraints** | Allergy-safe and diet-compliant. Prioritize items expiring within 3 days. Stay within the daily budget. |
| **Success criteria** | Every suggestion is allergy-safe, uses soon-to-expire ingredients, and helps the user pick a meal in under 1 minute. |
| **Non-goals** | Medical diagnosis, specialized nutrition advice, and precise calorie counting are out of scope. |

### 2.2 From the ill-defined to the well-defined

| Ill-defined (vague reality) | Well-defined (formulated problem) |
|---|---|
| New groceries bury older items, leaving them forgotten in fridge "dead zones." | **Inventory & expiry tracking:** store items with purchase dates and trigger automatic alerts 3 days before expiration. |
| Food gets wasted while nobody notices. | **Expiry-first ranking:** score and rank recipes by prioritizing the usage of soon-to-expire ingredients. |
| Too much time spent deciding what to cook from random leftovers, ending in takeout. | **Constrained search:** automatically filter and return the top 3 Vietnamese meals matchable with available fridge items and budget. |
| Worry about meals that trigger family allergies or violate dietary needs. | **Hard-rule filtering:** strictly block 100% of allergenic ingredients and match basic dietary tags (low-fat, veggie-rich). |

### 2.3 Worked example (input → output)

**Input (example day: October 21):**

- Fridge inventory: tomatoes 4 pcs (2 days left), spring onions 1 bunch (1 day left), tofu 2 blocks (3 days left), eggs 6 pcs (5 days left), fish sauce 1 bottle (6 months left).
- Household profile: 2 members, one with a shrimp allergy, one vegetarian. Extra budget: max 50,000 VND.
- User request: "Cook something quick tonight, use what's about to expire."

**Output:**

- Tonight's meal: Tomato & Egg Stir-Fry with Tofu (20 minutes).
- Uses: tomatoes (2 days left), spring onion (1 day left), eggs, tofu.
- Extra to buy: rice, 8,000 VND (within budget).
- Allergy check: no shrimp, passed. Diet check: vegetarian, passed (fish sauce replaced with soy sauce).
- Source: recipe database, entry #042.

**Design principle:** hard rules (allergy, diet, budget) are always checked by the deterministic algorithm. AI only interprets the natural-language request and explains the recommended result. For example, when asked for a "low-sugar menu for diabetes," the system safely refuses medical advice and suggests consulting a doctor, while still offering allergy- and preference-based suggestions.

## 3. The Four Pillars of Computational Thinking

### 3.1 Decomposition

The system is broken into seven sub-problems, each independently implementable and testable:

| # | Sub-problem | Responsibility |
|---|---|---|
| 1 | Enter food data | Manual text entry + receipt OCR scanning |
| 2 | Manage quantities | Auto-deduction of items upon cooking, stock tracking |
| 3 | Track expiration | Rule-based shelf-life lookup, 3-day alert trigger |
| 4 | Suggest meals | Weighted priority scoring (expiry + price) |
| 5 | Filter health needs | Hard-rule allergen blocking, diet tag matching |
| 6 | Shop within budget | Constrained optimization for missing ingredients |
| 7 | Manage profiles | Multi-user preference and allergy database |

### 3.2 Pattern Recognition

The system identifies and leverages recurring patterns in daily life:

**Food spoilage life-cycle patterns.** Leafy greens (water spinach, lettuce) and fresh herbs spoil fastest (2–3 days); root vegetables (potatoes, carrots) last 7–14 days; frozen goods keep for over 30 days. Recognizing these patterns lets the system assign higher priority to fast-spoiling ingredients when ranking recipes and planning usage.

**Nutritional imbalance patterns.** The system detects repetitive eating behavior among students, for example instant noodles or fried meat three days in a row, and automatically raises the priority of soups and vegetable-based dishes on the following day.

**Retail receipt formatting patterns.** Vietnamese supermarket chains (Co.opmart, WinMart, Bách Hóa Xanh) use similar receipt layouts: `[Item Name] - [Quantity] - [Unit Price] - [Total Amount]`. Recognizing this shared structure keeps the OCR extraction expressions and Vision AI prompts accurate across stores.

### 3.3 Abstraction

To keep computation simple and the database lean, secondary details are dropped and only the attributes the algorithm actually consumes are retained:

- **Retained:** canonical name, food type, quantity, purchase date, expiry date, allergies, budget.
- **Ignored:** manufacturer brand, packaging, box color, distributor barcode.

### 3.4 Algorithm Design

**The design question:** when several ingredients compete for the same meal, should the system prioritize the expensive one or the one about to expire? Three candidate solutions were evaluated.

**Solution 1: Greedy expiry first** (sort by expiry date). Sort ingredients purely by remaining days and use the closest-to-spoiling items first. Simple and easy to implement, and expiring items are handled immediately. But it ignores monetary value: the system might "rescue" a 2,000 VND bunch of scallions while letting a 200,000 VND piece of beef expire the next day.

**Solution 2: Highest value first** (sort by price). Protect the money already spent by prioritizing expensive ingredients. This maximizes budget protection, but ignores time: vegetables can spoil completely while the system waits to finish the expensive dishes.

**Solution 3: Weighted priority scoring** (combined index). Compute a priority score combining urgency and value:

```
Score = w1 × (1 / days_remaining) + w2 × price
```

where w1 and w2 are tunable weights. In implementation, the two terms are normalized to comparable scales before weighting, since raw price (thousands of VND) would otherwise dominate the urgency term (which stays between 0 and 1).

| Solution | Pros | Cons |
|---|---|---|
| 1. Greedy expiry first | Simple; expiring items handled immediately | Ignores monetary value |
| 2. Highest value first | Maximizes budget protection | Ignores time; fresh items can spoil while waiting |
| 3. Weighted priority scoring | Balances time and financial loss; flexible | Requires tuning w1, w2 |

**Decision: Solution 3.** Three reasons support this choice:

1. **Multi-objective optimization:** users both regret losing money and hate wasting food; a weighted score balances both needs in one formula.
2. **Situational flexibility:** when an ingredient crosses a critical threshold (for example 2 days or fewer), w1 automatically drives it to the highest priority; if two items share the same expiry date, the more expensive one is moved ahead.
3. **Course fit:** the formula is a clear, deterministic algorithm, easy to cover with test cases and satisfying requirement R2 of the CT project.

## 4. Several Solutions and Exploration Directions

### 4.1 Candidate approaches across sub-problems

| Sub-problem | Exploration directions |
|---|---|
| System architecture | LLM-only (baseline) / rule-only / hybrid (rule + LLM) |
| Food entry | Manual entry / receipt OCR |
| Expiry estimation | Static shelf-life lookup table / data-driven learning |
| Meal recommendation | Random baseline / greedy by expiry urgency / beam search |
| Allergy filtering | Hard rule-based / LLM-only / pre- and post-LLM rule guardrails |

### 4.2 Idea selection process

| Status | Idea | Reason |
|---|---|---|
| Dropped | Class scheduling | Too demanding; too narrow in scope |
| Rejected | Food-brand recommendations | Did not solve the core problem |
| Rejected | Meal-time alarms | Useful, but users usually remember on their own |

Two main criteria guided the selection: **the idea solves the right problem** and **it is feasible within the course timeline**. Computational thinking drove the decision, not novelty alone.

### 4.3 Risks and mitigation

| Risk | Mitigation |
|---|---|
| Fresh-market food has no receipt | Manual entry + estimated shelf-life tables |
| AI may invent missing information | Recommend only from a prepared recipe database |
| Health advice may be inaccurate | Allergy filters and basic warnings only; guidance is never a substitute for professional medical advice |

### 4.4 Roadmap: from proposal to working system

| Phase | Weeks | Deliverables |
|---|---|---|
| Foundation | 2-4 | Survey and food-waste log; recipe and shelf-life data with sources; allergy and budget filters |
| Build | 5-7 | Meal-planning algorithm vs. random baseline; natural-language input via AI; chat/web interface |
| Evaluate | 8-9 | Benchmark and error analysis; one documented improvement cycle |
| Deliver | 10 | Final report, live demo, team logbook |
