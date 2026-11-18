# SECTION 1: PROJECT ANALYSIS (Problem Analysis Through Computational Thinking)(Gia Huy)

## 1.1. Real-World Context and User Pain Points (Everyday Pain Points)

Meal planning and refrigerator inventory management among young households, college students, and shared-apartment dwellers currently face three fundamental real-world paradoxes:

*   **Stockpiling & Dead Zones:** Consumers habitually stockpile groceries during promotional sales or weekend bulk shopping. When stored, freshly purchased items frequently bury older items, inadvertently banishing earlier ingredients into refrigerator "dead zones" (dark corners, lower drawers, or back shelves).
*   **Scale of Food Waste:** According to the *UNEP Food Waste Index Report 2024*, approximately 19% of total food available to consumers globally is wasted. In shared rentals and small households, perishable food items regularly mold and decompose before occupants even remember their existence.
*   **Decision Paralysis:** Home cooks spend 20–30 minutes daily opening the refrigerator, staring at disconnected, fragmented leftovers (half a carrot, a quarter of a cabbage, two eggs), yet fail to mentally synthesize them into a coherent meal. Consequently, they close the fridge and order takeout—driving up living costs while the stored ingredients continue to rot.

---

## 1.2. Why is this an "Ill-Defined Problem"?

This problem cannot be solved using conventional algorithms without rigorous formal redefinition, due to three structural barriers:

*   **Competing Goals:** Users simultaneously pursue three conflicting objectives: (1) Rescuing near-expiration items to eliminate food waste, (2) Minimizing out-of-pocket grocery spending, and (3) Cooking appetizing, convenient meals tailored to daily cravings. These objectives frequently conflict and negate one another.
*   **Incomplete & Noisy Information:** Ingredients purchased from traditional wet markets lack printed expiry dates (D_i^exp = ∅); opened packaging drastically accelerates microbial decay; and current inventory quantities are stored only vaguely in user memory.
*   **No Single Best Answer:** The "optimal" meal continuously shifts in real time: it depends dynamically on current fridge stock, remaining daily budget, and which specific family members are attending the meal.

---

## 1.3. Redefining as a Formal Computational Problem (Formal Specification)

To transform this ambiguous problem into a deterministic computational system, ChefGuard formalizes the entire pipeline under a mathematical contract: **GIVEN → FIND → CONSTRAINTS → OUTPUT**:

### A. GIVEN (Input Data Space):

*   **Current Food Inventory (Inventory):**
    I = {i₁, i₂, ..., i_N}
    Where each ingredient i_k is modeled as a 5-tuple attribute set:
    Tuple(i_k) = ⟨id_k, q_k, D_k^exp, C_k, O_k⟩
      - id_k   : Standardized ingredient identifier (e.g., "beef", "tomato")
      - q_k    : Remaining quantity / mass (grams, ml, units)
      - D_k^exp: Printed expiration date on packaging (Expiry Date)
      - C_k    : Food category (Category: Vegetables, Meat, Seafood, Dairy, Dry Goods...)
      - O_k    : Packaging exposure status (Opened: True / False)

*   **Household User Profiles (Users):**
    U = {u₁, u₂, ..., u_M}
    The profile of each household member u is defined as:
    Profile(u) = ⟨Allergens(u), Diet(u), HealthGoal(u)⟩
      - Allergens(u) : Set of critical allergens (e.g., {Shrimp, Crab, Peanuts})
      - Diet(u)      : Mandatory dietary restrictions (Vegetarian, KETO, Halal, Low-Fat...)
      - HealthGoal(u): Health conditions / wellness targets (Diabetes, Gout, Hypertension...)

*   **Recipe Knowledge Base:**
    R = {r₁, r₂, ..., r_K}
    Each candidate recipe r consists of:
    Recipe(r) = ⟨Req(r), Steps(r), PrepTime(r), Nutrition(r)⟩
      - Req(r)      : Set of mandatory required ingredients for recipe r
      - Steps(r)    : Step-by-step cooking instructions
      - PrepTime(r) : Preparation and cooking time (minutes)
      - Nutrition(r): Nutritional breakdown (Calories, Protein, Carbs, Fat, Sodium)

*   **Environmental & Spatio-Temporal Degradation Parameters:**
    - Ethylene gas interaction matrix: E ∈ ℝ^(P × P) across produce types
    - Storage temperature degradation coefficient k_temp and packaging exposure factor k_open

---

### B. FIND (Target Optimization Output):

*   **Optimal meal schedule across a planning horizon of T meals:**
    M* = [r*(1), r*(2), ..., r*(T)]  where r*(t) ∈ R

*   **Minimal supplemental grocery replenishment list:**
    B* ⊆ ⋃_(t=1..T) (Req(r*(t)) \ I_t)
    (The set of missing ingredients required by scheduled recipes that current inventory I_t cannot fulfill).

---

### C. CONSTRAINTS (Safety & Operational Constraints):

*   **Deontic Allergen Safety Guardrail (Hard Constraint - Strictly Mandatory):**
    Allergens_family = ⋃_(u ∈ U) Allergens(u)
    Constraint: Req(r) ∩ Allergens_family = ∅
    *(The suggested recipe must strictly never contain any ingredient allergenic to any participating family member).*

*   **Mandatory Dietary & Cultural Restrictions:**
    ∀ u ∈ U: Req(r) ⊆ AllowedIngredients(Diet(u))

*   **Physical Freshness & Viability Constraint:**
    Strictly prohibit ingredients with non-positive effective shelf-life: Δt_eff(i) ≤ 0.

---

### D. OUTPUT (Explicit System Deliverables):

*   **Chronological Cooking Schedule:** Explicit execution sequence (Cook First → Cook Later) determined by real-time effective shelf-life.
*   **Minimalist Shopping List:** Recommends purchasing strictly the essential missing ingredients required to complete the multi-meal chain without surplus.
*   **Status Reporting & Deterministic Safe Refusal (SAFE_REFUSAL):** When no recipe satisfies both allergen safety and budget boundaries, the system deterministically refuses generation, issuing exact causal explanations and recovery recommendations rather than hallucinating unsafe alternatives.

---

## 1.4. The Four Pillars of Computational Thinking (The 4 Pillars of CT)

1.  **Decomposition:** Deconstructs the overall system into four decoupled sub-problems with strictly defined I/O contracts:
    *   **SP1 (Input Normalization & Missing Expiry Imputation):** Transforms receipt images or natural language text into standardized ingredient records and auto-imputes default shelf-lives.
    *   **SP2 (Dynamic Shelf-Life & EDF Urgency Modeling):** Calculates true effective shelf-life based on storage compartment, packaging status, and ethylene exposure, converting them into Earliest-Deadline-First urgency weights (w_i).
    *   **SP3 (Biometric & Dietary Constraint Filtering):** Applies Constraint Satisfaction Problem (CSP) techniques to eliminate allergen-violating recipes and penalize chronic health contraindications.
    *   **SP4 (Multi-Meal Knapsack Scheduling):** Employs an optimization algorithm to schedule a sequence of T meals, maximizing near-expiry inventory rescue while minimizing supplemental purchasing costs.

2.  **Pattern Recognition:**
    *   *Food Degradation Patterns:* Leafy greens decay within 2–3 days; ethylene-producing fruits (e.g., bananas, apples) double the spoilage rate of adjacent sensitive greens (k_eth = 0.5); items stored in incorrect compartments spoil up to 5 times faster (k_temp = 0.2).
    *   *Receipt Structural Patterns:* Supermarket receipts (e.g., Co.opmart, WinMart, Bach Hoa Xanh) follow consistent tabular token layouts: `[Item Name] - [Quantity] - [Unit Price] - [Total Amount]`.

3.  **Abstraction:**
    *   *Omit:* Barcodes, vendor brand trademarks, packaging artwork, and decorative plating aesthetics.
    *   *Retain:* Canonical ingredient identifier id_i, mass/quantity q_i, remaining effective days Δt_eff(i), allergen classifications Allergens, and health contraindication factor HealthFactor.

4.  **Algorithm Design:**
    *   Designs a multi-phase deterministic execution pipeline ensuring local execution latency < 15 ms, completely decoupled from LLM latency or hallucination risks within the decision-making loop.
---
## 1. Project Analysis(Dũng)

### 1.1 Problem Statement & Target Users
Households frequently waste food due to forgotten items buried in refrigerator "dead zones," missing expiry tracking, and decision paralysis during meal planning—contributing to ~19% of global consumer-level food waste (UNEP, 2024). **ChefGuard** addresses this ill-defined problem by centralizing fridge inventory, modeling dynamic food decay, and generating safe, budget-aware meal recommendations while minimizing waste.

* **Primary Users (Students & young working professionals):** Constrained budgets, limited cooking time, and high need to maximize available ingredients before spoilage.
* **Secondary Users (Families):** Diverse household preferences, chronic medical conditions (e.g., Diabetes, Gout), and strict life-safety food allergies.

### 1.2 Updated Requirements & Formal Specification (MVP Scope)
* **Functional Requirements (Updated for MVP):**
  * **Inventory & Compartment Management:** Track ingredient quantities, storage compartments (fridge, freezer, pantry), opened status, and expiration dates.
  * **Dynamic Expiry Prioritization:** Automatically flag soon-to-expire ingredients and rank recipes using an Earliest-Deadline-First (EDF) rescue score.
  * **Safety & Budget Guardrails:** Enforce strict allergen exclusion (hard rules) and budget penalties while providing safe refusal fallbacks when no valid dish exists.
* **Formal Problem Formulation ($Given \rightarrow Find \rightarrow Output$):**
  * **Given:** Inventory set $I = \{i_1, \dots, i_N\}$ where each item $i_k = \langle \text{id}_k, q_k, D_k^{\text{exp}}, C_k, O_k \rangle$ with biochemical decay factors ($k_{\text{temp}} \in \{1.0, 0.2\}$, $k_{\text{ethylene}} \in \{0.5, 1.0\}$, opened duration $T_{\text{opened}}$); user profiles $U$ with $\text{Allergens}(u)$ and $\text{HealthRisk}(u)$; recipe base $R$; and planning horizon $T$.
  * **Find & Output:** Optimal meal schedule $M^* = \langle r(1), \dots, r(T) \rangle$ and minimal supplementary shopping list $B^* \subseteq \bigcup_{t=1..T} (\text{Req}(r(t)) \setminus I_t)$ driving $\text{WasteCost} \rightarrow 0$.

### 1.3 Computational Thinking Application
1. **Decomposition:** The state-based problem $P = \langle S_0, A, C, J \rangle$ is decomposed into four modular sub-problems:
   * *S1. Dynamic Decay Modeling:* Compute effective remaining shelf life $\Delta t_{\text{eff}}(i) = \min(D_i^{\text{exp}} - t_{\text{curr}}, T_i^{\text{opened}} \cdot k_{\text{temp}} \cdot k_{\text{ethylene}})$.
   * *S2. CSP Deontic Safety Pruning:* Eliminate recipes violating life-safety allergies to form $R_{\text{feasible}}$.
   * *S3. Utility-Driven Knapsack Scheduling:* Maximize meal utility $U(r)$ under shopping penalty $\lambda = 2.0$.
   * *S4. Spatial-to-Temporal Inversion:* Transform static inventory $I_t$ into an ordered meal sequence $M^*$.
2. **Pattern Recognition:** Standardized shelf-life rules (`shelf_life.json`) and safety filters using six recurring reasoning modes: *Induction* (historical shelf-life lookup), *Deduction* (guaranteed-safe recipe filtering), *Deontic rules* (strict allergen bans), *Spatio-temporal decay* (compartment/ethylene impact), *Abductive adjustments* (early spoilage prioritization), and *Probabilistic rescue weights* $w_i = \frac{1}{\Delta t_{\text{eff}}(i) + 0.1}$.
3. **Abstraction:** Modeled refrigerator state transitions as a State-Space DAG where nodes represent inventory states $I_t$ and edges represent cooked meals. Non-essential packaging attributes (brands, barcodes, box artwork) are stripped away, retaining only decision-relevant properties $\langle \text{type}, q, D^{\text{exp}}, C, O \rangle$.
4. **Algorithmic Thinking:** Designed a deterministic two-phase execution pipeline (`src/engine.py`):
   * *Phase 1 ($O(N + |R|\cdot K)$):* Linear decay scan to assign rescue weights $w_i$, followed by hard allergen pruning ($R_f$), triggering `SAFE_REFUSAL` if $R_f = \emptyset$.
   * *Phase 2 ($O(T \cdot |R_f| \log |R_f|)$):* Greedy knapsack selection maximizing $U(r) = \left(\sum_{i \in \text{Req}(r) \cap I_t} w_i - \lambda \cdot |\text{Req}(r) \setminus I_t|\right) \times \prod_{u \in U} \text{HealthFactor}(u, r)$ and updating state $I_{t+1} \leftarrow I_t \setminus \text{Req}(r^*)$.
