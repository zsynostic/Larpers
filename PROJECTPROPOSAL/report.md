# Course Project Proposal: ChefGuard

**Smart Cooking Assistant and Refrigerator Management**

**Course:** CSC10014 - Computational Thinking  
**Class:** 25C05 | **Faculty:** Information Technology, University of Science, VNU-HCM  
**Project Team:** Larpers (Group 8) | *Smart Meal Scheduling & Food Waste Reduction*

---

## Group Information

| # | Full Name | Student ID | Role | Mission |
|---|-----------|------------|------|---------|
| 1 | Cao Nguyễn Gia Huy | 25127347 | Team Leader | Project coordination, schedule planning, final decisions on solution directions |
| 2 | Ngô Đại Thiên Phúc | 25127461 | Developer | Core feature development, algorithm implementation (priority scoring, receipt parsing) |
| 3 | Nguyễn Huy Hoàng | 25127338 | Presenter | Presentation design and delivery, demo preparation |
| 4 | Trần Ngọc Dũng | 25127309 | Tester | Test case design, quality checks across environments, evaluation of the baseline |
| 5 | Trần Nguyễn Hoàng Huy | 25127354 | Documentation | Report writing, data collection, meeting minutes, internal document management |

---

## 1. Introduction

Start with a question for the audience: *who here has ever thrown away food from the fridge because it expired?* Almost everyone has. ChefGuard exists so the answer stops being "yes".

ChefGuard is a smart cooking assistant and refrigerator manager. It tracks what is in the fridge, watches expiry dates, and turns the soonest-to-expire ingredients into concrete meal plans, while respecting allergies, health conditions and a limited budget.

### 1.1 Who Are We Designing For?

**Primary users (students and working professionals living in rented accommodation):**

- Limited food budgets: every wasted item is money in the bin.
- Busy schedules and limited cooking time.
- Need to make better use of the ingredients they already have.

**Secondary users (families):**

- Different food preferences within one household.
- Different dietary requirements.
- Need to consider known food allergies.

---

## 2. Why Is This an Ill-Defined Problem?

### 2.1 The Reality of Everyday Life

- **Behavior:** new items bury the old → food gets forgotten in the "dead zones" of the refrigerator.
- **Scale:** globally, approximately 19% of food available to consumers was wasted in 2022 across retail, food service and household settings (UNEP, Food Waste Index Report 2024).
- **Decision paralysis:** a cupboard full of random items, too much time spent figuring out what to make; the fridge door closes and a delivery app opens instead.

### 2.2 Why It Resists a Straightforward Solution

1. **Competing goals:** users want to reduce food waste, save money, and prepare convenient meals, all at once.
2. **Incomplete information:** food quantities, purchase dates, expiry dates and ingredient labels may be missing or inaccurate.
3. **No single best answer:** the best meal depends on available ingredients, budget, preferences and dietary restrictions.

**Key challenge: how can we balance these needs in one practical solution?**

---

## 3. Formal Problem Specification

This section pins the problem down in mathematical form, mirroring the four-part structure used in the slides: Given → Find → Output → Solution.

### 3.1 Given: Known Input Data

**Leftover food inventory I.** A set of N ingredients I = {i₁, i₂, …, i_N}; each ingredient i_k is specified by the tuple:

```
⟨ id_k, quantity q_k, D_k^exp (nominal expiry), C_k (storage compartment), O_k ∈ {0,1} (opened state) ⟩
```

**Family member profiles U.** A set of M individuals U = {u₁, u₂, …, u_M}; each person is characterized by:

```
⟨ Allergens(u) (allergy = Hard), HealthRisk(u) (medical conditions: Gout / Diabetes = Soft) ⟩
```

**Recipe knowledge base R.** A set of K dishes R = {r₁, r₂, …, r_K}; each recipe contains:

```
⟨ Req(r) (mandatory ingredients), Opt(r) (optional ingredients), standard quantities ⟩
```

**Environment & biochemical decay coefficients** (Secondary Shelf Life & USDA):

- Compartment coefficient: `k_temp = 1.0` (correct compartment), `k_temp = 0.2` (wrong compartment).
- Ethylene gas coefficient: `k_ethylene = 0.5` (sensitive items placed next to emitters such as apples / bananas), otherwise `1.0`.
- Standard opened-package duration: `T_opened`: looked up from the normalized FSIS tables.

**Scheduling cycle length T.** The number of meals to be planned in one cycle (e.g., T = 6 meals).

### 3.2 Find: Solution Space to Search

**Optimal meal schedule M\*.** The ordered sequence of T meals selected from the recipe set R:

```
M* = ⟨ r(1), r(2), …, r(T) ⟩
```

**Minimal supplementary shopping list B\*.** The set of out-of-fridge ingredients that must be purchased additionally:

```
B* ⊆ ⋃_{t=1..T} ( Req(r(t)) ∖ I_t )
```

*Notation: I_t = the remaining fridge inventory at meal step t.*

### 3.3 Output: Explicit Outputs of the Ecosystem

- **Time-phased consumption schedule M\***: the concrete order of every single meal, satisfying full nutritional integrity and safety constraints.
- **Response plan (minimal shopping list B\*):** supplementary ingredients purchased in minimal quantities, so that no new waste cycle is created.
- **Goal state of the fridge S_goal**: no food item with Δt_eff ≤ 0 left wasted: `WasteCost ⟶ 0`.

### 3.4 Solution: Mathematical Model & Algorithmic Strategy

**Step 1. Dynamic expiry computation (Dynamic Decay Kinetics):**

```
Δt_eff(i) = min( D_i^exp − t_curr,  T_i^opened · k_temp · k_ethylene )
→ Rescue weights assigned by EDF priority:  w_i = 1 / (Δt_eff(i) + 0.1)
```

**Step 2. State-space pruning (CSP Hard Pruning: Deontic).** Immediately eliminate every dish that violates life-safety constraints:

```
R_feasible = { r ∈ R | Req(r) ∩ ( ⋃_{u∈U} Allergens(u) ) = ∅ }
```

**Step 3. Optimal sequence scheduling (State-Space Relaxation / Modified Greedy Knapsack).** At each meal-selection step t, choose r* ∈ R_feasible that maximizes the utility function:

```
max U(r) = ( Σ_{i ∈ Req(r) ∩ I_t} w_i  −  λ · |Req(r) ∖ I_t| ) × ∏_{u∈U} HealthFactor(u, r)
```

With λ = 2.0: the penalty coefficient suppressing the cascade-shopping paradox. HealthFactor takes values in {0.3, 0.4, 1.0}: medical-condition penalties calibrated per RDA / WHO.

**Step 4. Inventory state update:**

```
I_{t+1} ← ( I_t ∖ Req(r*) )
```

Transition to state t + 1 and iterate until all T meals are completed.

---

## 4. System Demo: Real-World Input & Output Example

A concrete end-to-end run of the pipeline (the same scenario used for the live demo).

### 4.1 Input

**Fridge inventory (Today = Oct 21):**

- Tomatoes: 4 pcs (2 days left)
- Spring onions: 1 bunch (1 day left)
- Tofu: 2 blocks (3 days left)
- Eggs: 6 pcs (5 days left)
- Fish sauce: 1 bottle (6 months left)

**Household profile:** 2 members (1 with shrimp allergy, 1 vegetarian).  
**Extra budget:** max 50,000 VND.  
**User request (prompt):** *"Cook something quick tonight, use what's about to expire."*

### 4.2 Output

- **Tonight's meal:** Tomato & Egg Stir-Fry with Tofu.
- **Cooking time:** 20 minutes.
- **Uses:** tomatoes (2 days left), spring onion (1 day left), eggs, tofu.
- **Extra to buy:** rice, 8,000 VND (within budget).
- **Allergy check:** no shrimp ✓
- **Diet check:** vegetarian ✓ (fish sauce replaced with soy sauce)
- **Source:** recipe database, entry #042.

> **Note:** hard rules (allergy, diet, budget) are checked by the algorithm. AI only understands the request and explains the result.

### 4.3 Optional: Safe Refusal Example

- **Input:** *"I have diabetes, plan a low-sugar menu for me."*
- **Output:** *"I can't give medical diet advice. Please consult a doctor or dietitian. I can still suggest meals based on your allergies and preferences."*

---

## 5. The Useful Loop: From Receipt to Next Meal

Seven features form one closed loop: enter food → manage the fridge → track expiry → get meal guidance → stay safe → shop smart → repeat per profile.

| # | Feature | What It Does |
|---|---------|--------------|
| 01 | **Food entry** | Scan receipts or add manually |
| 02 | **Fridge management** | Type, quantity, purchase date, auto-deduction |
| 03 | **Expiry tracking** | Estimated dates and timely alerts |
| 04 | **Meal guidance** | Suggestions and cooking instructions |
| 05 | **Health support** | Allergy blocking, basic dietary tags (low-fat), and vegetable reminders |
| 06 | **Budget shopping** | A practical next-buy list |
| 07 | **Personal profiles** | Settings for every household member |

ChefGuard answers four daily questions in one place: **What's in the fridge? What should I cook? What should I buy? What fits my health?**

---

## 6. The Four Pillars of Computational Thinking

### 6.1 Pillar 1: Decomposition

*Break one problem into assignable parts.*

The main problem is expressed as a state-based tuple:

```
P = ⟨ S₀, A, C, J ⟩
```

with S₀ = the initial fridge state; A = available actions (recipes); C = constraints (safety, budget); J = goals (minimum waste, nutrition). It decomposes into four independent, assignable sub-problems; each maps to a module of the useful loop:

- **S1. Decay Modeling:** compute effective shelf-life Δt_eff(i) from nominal expiry, opened-state duration, compartment & ethylene coefficients.
- **S2. CSP Safety:** hard deontic pruning of recipes: enforce allergen & diet constraints; R_feasible must be non-empty.
- **S3. Knapsack Scheduling:** choose the meal sequence maximizing utility U(r) under the shopping-budget penalty λ across T meals.
- **S4. Spatial-to-Temporal Inversion:** convert the static fridge inventory into a time-phased plan M* = ⟨r(1), …, r(T)⟩.

### 6.2 Pillar 2: Pattern Recognition

*Notice the pattern.*

Six reasoning modes recur across the system; each one is formalized, not improvised:

1. **Induction:** from repeated grocery logs to typical shelf-life estimates per food type.
2. **Deduction:** from stated constraints to guaranteed-safe meal sets: allergy rules always hold.
3. **Deontic:** obligations and prohibitions become hard CSP filters: "must never serve shrimp".
4. **Spatio-temporal:** fridge position (compartment, ethylene exposure) translates into decay speed over time.
5. **Abductive:** from "broth smells sour" to the best explanation: early spoilage, so raise its priority.
6. **Probabilistic:** uncertain purchase dates are handled with decay bounds and rescue weights w_i.

Patterns recognized once become rules, coefficients and filters that run on every request.

### 6.3 Pillar 3: Abstraction

*Keep only the signal.*

**ACKNOWLEDGE (entities kept in the model):**

- `Food ⟨ type, quantity, D_exp, C, O ⟩`: decays over time, the core state.
- `Recipe ⟨ Req(r), Opt(r), cost ⟩`: an action that transforms the state.
- `User ⟨ Allergens(u), HealthRisk(u) ⟩`: hard & soft constraints.

**IGNORE (abstraction discards):**

- Manufacturer brand and packaging artwork.
- Barcodes, distributor logos, box colors.
- Anything that never changes the decision.

**State-space DAG.** States are fridge inventories I_t; edges are cooked meals; edge cost `w(u,v) = wasted value + shopping cost − nutrition utility`. Meal planning becomes shortest-path search over this DAG.

### 6.4 Pillar 4: Algorithm Design

*Two-Phase Execution Pipeline.*

Full pseudocode: deterministic, transparent, easy to write test cases for (strictly meeting requirement R2 of the CT project):

```
01  ALGORITHM ChefGuard(I, U, R, T)
02    ▷ PHASE 1: dynamic expiry & deontic pruning
03    for each item i in I do
04        Δt_eff[i] ← min(D_i^exp − t_curr, T_i^opened · k_temp · k_ethylene)
05        w[i]      ← 1 / (Δt_eff[i] + 0.1)
06    end for
07    R_f ← { r ∈ R : Req(r) ∩ ( ⋃_{u∈U} Allergens(u) ) = ∅ }
08    if R_f = ∅ then
09        return SAFE_REFUSAL
10    end if
11    ▷ PHASE 2: utility-driven greedy knapsack
12    M ← ⟨ ⟩ ;  B ← ∅ ;  I_t ← I
13    for t = 1 to T do
14        r*(t) ← argmax over R_f of
                U(r) = ( Σ_{i∈Req(r)∩I_t} w[i] − λ·|Req(r) ∖ I_t| ) × ∏_{u∈U} HealthFactor(u, r)
15        M  ← M · r*(t)
16        B  ← B ∪ (Req(r*(t)) ∖ I_t)
17        I_t ← I_t ∖ Req(r*(t))
18    end for
19    return M, B, S_goal : WasteCost → 0
```

---

## 7. Theoretical Complexity & Formal Verification

### 7.1 Complexity Bounds

| Phase | Complexity | Meaning |
|-------|------------|---------|
| Phase 1: decay scan | **O(N)** | one linear pass over N fridge items; every tuple updated once per cycle |
| Phase 1: safety prune | **O(\|R\| · K)** | allergen-set intersection for every recipe against U user profiles |
| Phase 2: scheduling | **O(T · \|R_f\| · log \|R_f\|)** | heap-backed argmax per meal step t = 1..T over feasible recipes |
| End-to-end latency | **< 15 ms** | a full 6-meal cycle on a mid-range laptop, with no AI call inside the loop |

### 7.2 Formal Edge Cases

**Deadlock (R_f = ∅):** no safe recipe exists. The system must not guess: emit `SAFE_REFUSAL`, relax optional ingredients `Opt(r)` only, then re-prune. If the set is still empty, degrade to a shopping-only plan and inform the user.

**Nutrition-goal conflicts.** Two meals tie on U(r): tie-break by lower shopping cost; escalate λ by +0.5 at most twice; if the budget is still violated, swap out the cheapest optional ingredient. Every resolution is logged for testability.

---

## 8. Several Solutions and Exploration Directions

| Sub-problem | Exploration Directions |
|-------------|------------------------|
| **System Architecture** | LLM-only (baseline) / Rule-only / Hybrid (Rule + LLM) |
| **Food Entry** | Manual entry / Receipt OCR |
| **Expiry Estimation** | Static shelf-life lookup table / Data-driven learning |
| **Meal Recommendation** | Random baseline / Greedy by expiry urgency / Beam search |
| **Allergy Filtering** | Hard rule-based / LLM-only / Pre- & Post-LLM rule guardrails |

---

## 9. Idea Selection Process

- **Dropped: Class scheduling.** Too demanding; narrow scope.
- **Rejected: Food-brand recommendations.** Did not solve the core problem.
- **Rejected: Meal-time alarms.** Useful, but users usually remember.

**2 main criteria:** 1. Solves the right problem. 2. Feasible in the course timeline.

Computational thinking guided the decision, not novelty alone.

---

## 10. Risks and Mitigation

| Risk | Mitigation |
|------|------------|
| Fresh-market food has no receipt | Manual entry + estimated shelf-life tables |
| AI may invent missing information | Recommend only from a prepared recipe database |
| Health advice may be inaccurate | Allergy filters + basic warnings; guidance is not a substitute for professional medical advice |

---

## 11. Differentiation

| App | Food inventory management | Expiry tracking & prioritization | Ingredient-based meal suggestions | Budget-aware recommendations | Diet & allergy filters | Vietnamese recipe focus |
|-----|---------------------------|----------------------------------|-----------------------------------|------------------------------|------------------------|-------------------------|
| **SuperCook** | ◔ Partial/limited | — | ● Confirmed | — | — | — |
| **NoWaste** | ● Confirmed | ● Confirmed | ◔ Partial/limited | — | — | — |
| **Mealime** | ◔ Partial/limited | — | ◔ Partial/limited | ● Confirmed | ● Confirmed | — |
| **ChefGuard\*** | ● | ● | ● | ● | ● | ● |

*● Confirmed or planned. ◔ Partial/limited. — Not verified for this comparison.*

---

## 12. Roadmap: From Proposal to Working System

### 12.1 Phase 01: Foundation (Weeks 2-4)

- Survey and food-waste log
- Recipe and shelf-life data, with sources
- Allergy and budget filters

### 12.2 Phase 02: Build (Weeks 5-7)

- Meal-planning algorithm vs. random baseline
- AI for natural-language input
- Chat/web interface

### 12.3 Phase 03: Evaluate (Weeks 8-9)

- Benchmark and error analysis
- One documented improvement cycle

### 12.4 Phase 04: Deliver (Week 10)

- Final report
- Live demo
- Team logbook

---

## References

1. United Nations Environment Programme (UNEP), *Food Waste Index Report 2024*.
2. USDA Food Safety and Inspection Service, *FoodKeeper App* (secondary shelf-life tables, FSIS).
3. UC Davis Postharvest Technology Center, storage compatibility tables (ethylene classification).
4. FALCPA / Codex Alimentarius, allergen labelling and hard-constraint standards.
5. WHO / American Diabetes Association / National Institute of Nutrition (NIN), dietary guidance for HealthFactor calibration.
