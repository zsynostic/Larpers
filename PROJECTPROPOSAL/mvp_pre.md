## 1. Project Analysis (Problem Analysis Through Computational Thinking)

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
    *   **SP1 (Input Normalization & Missing Expiry Imputation):** Transforms manual entries and natural language text into standardized ingredient records and auto-imputes default shelf-lives.
    *   **SP2 (Dynamic Shelf-Life & EDF Urgency Modeling):** Calculates true effective shelf-life based on storage compartment, packaging status, and ethylene exposure, converting them into Earliest-Deadline-First urgency weights (w_i).
    *   **SP3 (Biometric & Dietary Constraint Filtering):** Applies Constraint Satisfaction Problem (CSP) techniques to eliminate allergen-violating recipes and penalize chronic health contraindications.
    *   **SP4 (Multi-Meal Knapsack Scheduling):** Employs an optimization algorithm to schedule a sequence of T meals, maximizing near-expiry inventory rescue while minimizing supplemental purchasing costs.

2.  **Pattern Recognition:**
    *   *Food Degradation Patterns:* Leafy greens decay within 2–3 days; ethylene-producing fruits (e.g., bananas, apples) double the spoilage rate of adjacent sensitive greens (k_eth = 0.5); items stored in incorrect compartments spoil up to 5 times faster (k_temp = 0.2).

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

---

## 2. Feature Specification



| ID | Feature Name | Description | Expected Functionality |
| :--- | :--- | :--- | :--- |
| **F01** | **Food Entry** | Allows users to input newly purchased or existing ingredients into the digital refrigerator inventory. | - **Manual Entry:** Input ingredient name, quantity, nominal expiry date, storage compartment, and opened state .<br>- **Receipt OCR (Planned):** Parse grocery receipts automatically to batch-populate inventory items. |
| **F02** | **Fridge Management** | Maintains the real-time state of the refrigerator inventory across meal planning cycles. | - Display, edit, and remove stored items.<br>- Automatically deduct used ingredients once a meal is confirmed as cooked. |
| **F03** | **Expiry Tracking** | Computes effective remaining shelf life and prioritizes soon-to-expire items using Earliest Deadline First (EDF) rescue weights ($w_i$). | - Adjust nominal expiry based on storage compartment ($k_{\text{temp}}$), ethylene exposure ($k_{\text{ethylene}}$), and opened duration ($T_{\text{opened}}$).<br>- Visually highlight urgent ingredients requiring immediate consumption. |
| **F04** | **Meal Guidance** | Generates an optimal time-phased meal schedule ($M^*$) and provides step-by-step cooking instructions. | - Rank feasible recipes from the database ($R_{\text{feasible}}$) using the utility function $U(r)$ to maximize rescue weight while minimizing extra purchases.<br>- Display required ingredients, cooking steps, and preparation time. |
| **F05** | **Allergy Filtering** | Enforces strict deontic pruning to block any recipe containing ingredients that trigger household allergies. | - **CSP Hard Pruning:** Immediately eliminate any dish before scoring.<br>- Trigger a deterministic `SAFE_REFUSAL` alert if no allergy-safe recipe exists ($R_{\text{feasible}} = \emptyset$). |
| **F06** | **Dietary & Medical Support** | Applies dietary preferences (e.g., vegetarian) and soft medical risk adjustments (e.g., gout, diabetes) to meal scoring. | - Filter or substitute ingredients based on dietary tags (e.g., replacing fish sauce with soy sauce for vegetarians).<br>- Apply $\text{HealthFactor}(u, r) \in \{0.3, 0.4, 1.0\}$ penalties for chronic conditions and emit medical disclaimer warnings when prompted. |
| **F07** | **Budget Shopping** | Produces a minimal supplementary shopping list ($B^*$) for missing mandatory ingredients within a user-defined budget cap. | - Identify missing ingredients and estimate purchase cost.<br>- Penalize excessive extra shopping via parameter $\lambda = 2.0$ to prevent cascade food waste. |
| **F08** | **Personal Profiles** | Stores and manages individual household member profiles ($U$) to support multi-person meal planning. | - Configure per-member allergens, health risks, and dietary preferences.<br>- Aggregate constraints across all active household members during scheduling. |

---

## 3. System Design

ChefGuard is engineered as a **layered modular monolith** combining an interactive Streamlit web frontend, a rule-based Natural Language (NL) router, a deterministic two-phase optimization engine (`SP1` $\rightarrow$ `SP2` $\rightarrow$ `SP3` $\rightarrow$ `SP4`), and structured JSON data persistence.

### 3.1 End-to-End Layered System Architecture

Rather than relying on stochastic Large Language Model (LLM) generation inside the decision loop, the MVP separates user interaction (Manual Form inputs and Vietnamese NL chat commands) from a deterministic, rule- and optimization-driven scheduling core.

```
+-----------------------------------------------------------------+
| PRESENTATION & INTERACTION LAYER (app_demo.py)                  |
|  - 4 Tabs: User Profile | Smart Fridge | Meal Plan | Statistics |
|  - Sidebar NL Chat ("Hỏi ChefGuard") & Session State            |
|  - Proactive Alerts (src/notify.py): FEFO Banners & Action Toast|
+--------------------------------+--------------------------------+
                                 |
          +----------------------+----------------------+
          | (Manual Form CRUD)                          | (NL Chat Query)
          v                                             v
+-------------------------------+     +---------------------------+
| DATA & STATE LAYER            |     | NL ROUTER (src/router.py) |
|  - data/recipes.json          |     |  - Accent Strip & Regex   |
|  - data/inventory.json        |<----|  - 5 Intents: ADD_ITEM,   |
|  - data/members.json          |     |    INVENTORY, AMBIGUOUS,  |
|  - Runtime: st.session_state  |     |    RECOMMEND, OUT_OF_SCOPE|
+---------------+---------------+     +-------------+-------------+
                |                                   |
                +-----------------+-----------------+
                                  | (Normalized I, U, R)
                                  v
+-----------------------------------------------------------------+
| CORE DETERMINISTIC ENGINE (src/engine.py)                       |
|                                                                 |
|  [PHASE 1: Substrate, Kinetics & Safety -- O(N + |R| * K)]      |
|   +---------------------------+   +--------------------------+  |
|   | SP1: Lexical Norm &       |-->| SP2: Dynamic Shelf-Life  |  |
|   | Missing Expiry Imputation |   | & Hyperbolic EDF (w_i)   |  |
|   +---------------------------+   +-------------+------------+  |
|                                                 |               |
|                                                 v               |
|                                   +--------------------------+  |
|                                   | SP3: Biometric & Dietary |  |
|                                   | CSP Hard Cut & Risk Tags |  |
|                                   +-------------+------------+  |
|                                                 |               |
|                   +-----------------------------+               |
|                   |                             |               |
|                   v (R_f = empty)               v (R_f != empty)|
|   +-------------------------------+   +----------------------+  |
|   | Optional Relaxation Opt(r) or |   | [PHASE 2: Scheduling]|  |
|   | Deterministic SAFE_REFUSAL    |   | SP4: Greedy Knapsack |  |
|   +-------------------------------+   | & State Inversion    |  |
|                                       | O(T * |R_f| log|R_f|)|  |
|                                       +-----------+----------+  |
+---------------------------------------------------+-------------+
                                                    |
                                                    v
                                       [Meal Schedule M* + Alerts]
```
### 3.2 Core Engine Pipeline (`src/engine.py`)

#### Phase 1 — Decision Substrate and Hard Safety Gate ($O(N + \lvert R \rvert \cdot K)$)

* **SP1 — Input Normalization and Missing Data Imputation:** Transforms structured manual form entries and parsed NL command tuples `(name, quantity, unit, expiry_date)` into canonical representations. `SP1` strips diacritics and normalizes Vietnamese lexical variants (e.g., mapping `"đậu hũ"` $\rightarrow$ `"đậu phụ"` or unifying `"g"`/`"gam"`/`"gram"` and `"kg"`). When fresh items lack an explicit expiration date ($D_i^{\text{exp}} = \text{null}$), `SP1` imputes a deterministic baseline shelf life conditioned on food category and storage compartment (`rau`, `thit`, `sua`, `trung`):

$$
D_i^{\text{exp}} = t_{\text{purchase}} + T_{\text{base}}(id_i, C_i)
$$

* **SP2 — Dynamic Shelf-Life and Hyperbolic EDF Priority:** Evaluates the effective remaining shelf life $\Delta t_{\text{eff}}(i)$ (in days) by penalizing static expiration dates for opened packages ($T_i^{\text{opened}}$), improper thermal compartments ($k_{\text{temp}}(C_i) \in \lbrace 1.0, 0.2 \rbrace$), and proximity to ethylene emitters ($k_{\text{eth}}(i) \in \lbrace 1.0, 0.5 \rbrace$)

$$
\Delta t_{\text{eff}}(i) = \min\big(D_i^{\text{exp}} - t_{\text{curr}},\; T_i^{\text{opened}} \cdot k_{\text{temp}}(C_i) \cdot k_{\text{eth}}(i)\big)
$$

  Remaining shelf life is mapped to a continuous hyperbolic Earliest-Deadline-First (EDF) urgency weight $w_i \in (0, 10.0]$ with smoothing constant $\epsilon = 0.1$ days:

$$
w_i = \frac{1}{\Delta t_{\text{eff}}(i) + \epsilon}, \quad \epsilon = 0.1
$$

* **SP3 — Biometric and Dietary CSP Hard Cut:** Aggregates declared allergies and dietary restrictions across all household members $Allergens_{\text{family}} = \bigcup_{u \in U} Allergens(u)$ and prunes unsafe dishes prior to scoring:

$$
R_{\text{feasible}} = \lbrace r \in R \mid Req(r) \cap Allergens_{\text{family}} = \emptyset \rbrace
$$

  If overlapping constraints reduce $R_{\text{feasible}}$ to $\emptyset$, `SP3` attempts relaxation strictly within optional garnishes $Opt(r)$ before returning a structured `SAFE_REFUSAL` payload (`status`, `reason`, `suggestion`).

#### Phase 2 — Iterative Multi-Meal Scheduling (`SP4`, $O(T \cdot \lvert R_f \rvert \cdot \log \lvert R_f \rvert)$)

* **Modified Knapsack Utility Scoring:** Evaluates each safe recipe $r \in R_{\text{feasible}}$ at meal step $t$ using urgency rescue rewards, a missing-ingredient shopping penalty ($\lambda = 2.0$), and multiplicative clinical risk demotions ($HealthFactor \in \lbrace 1.0, 0.3, 0.4 \rbrace$ for Gout and Type 2 Diabetes):

$$
U(r) = \left( \sum_{i \in Req(r) \cap I_t} w_i - \lambda \cdot \lvert Req(r) \setminus I_t \rvert \right) \times \prod_{u \in U} HealthFactor(u, r)
$$

* **Spatio-Temporal State Inversion:** Selects $r^{\ast}(t) = \arg\max_{r \in R_f} U(r)$, deducts consumed stock $I_{t+1} = I_t \setminus Req(r^{\ast}(t))$ with automatic unit conversion (`kg` $\leftrightarrow$ `g`, `lít` $\leftrightarrow$ `ml`), advances the clock by $\Delta t_{\text{meal}} = 0.5$ days (12 hours), and dynamically updates $w_i$ across $T$ meals. Completing a dish deducts stock in real time and logs metrics (`used_count`, `wasted_count`) to the statistics tracker

---

### 3.3 Web Application, NL Router & Alerting Architecture

| Module | Architectural Role | Key Mechanisms & Responsibilities |
| :--- | :--- | :--- |
| **`app_demo.py`** | Main Streamlit Web UI & State Coordinator | Organizes the interface into **4 functional tabs** (*Hồ sơ người dùng*, *Tủ lạnh thông minh*, *Gợi ý nấu ăn*, *Thống kê*) plus a persistent **Sidebar NL Chat** (*"Hỏi ChefGuard"*)[cite: 12]. Implements defensive module loading with built-in demo fallbacks, unit-aware inventory deduction (`deduct_inventory_quantity`), and visual `SAFE_REFUSAL` / recipe cards[cite: 12]. |
| **`src/router.py`** | Deterministic Vietnamese NL Intent Router | Strips Vietnamese diacritics (`strip_accents`) and performs word-boundary regex matching (`has_keyword`) to classify user chat queries into **5 deterministic intents**: (1) `ADD_ITEM` (parses `"thêm <qty> <unit> <name> hạn <days> ngày"` while preserving original Vietnamese accents), (2) `INVENTORY_QUERY`, (3) `AMBIGUOUS` clarification prompts, (4) `RECOMMENDATION` delegation to `plan_meals`, and (5) `OUT_OF_SCOPE` guardrails[cite: 17]. |
| **`src/notify.py`** | Proactive Expiry & Allergy Notification Layer | Renders top-level **FEFO Expiry Banners** (`render_expiry_banners`: red danger alert for expired items $\Delta t < 0$; yellow warning banner for items expiring within $\le 2$ days) and dispatches **action-triggered toast notifications** (`notify_action` for `add`, `update`, `delete`), cross-checking newly added ingredients against family allergen profiles (`check_and_toast_allergy`)[cite: 16]. |

---

### 3.4 Data Layer Architecture & Read/Write Flow

#### JSON Data Schemas (`data/*.json`)

* **`data/recipes.json` (Static Recipe Catalog — Read-Only):** Stores 12 structured Vietnamese recipes (`r01`–`r12`). Each record defines `id`, `name`, `prep_time_min`, `is_vegetarian` (boolean), `risk_tags` (e.g., `["gout"]`, `["tieu_duong"]`), mandatory ingredients `req` (`name`, `amount`, `unit`), optional garnishes `opt`, and step-by-step cooking instructions `steps`.
* **`data/inventory.json` (Fridge Stock Schema):** Stores ingredient entries (`inv_01`–`inv_04`) with fields `id`, `name`, `category` (`rau`, `thit`, `sua`, `trung`), `qty`, `unit`, remaining nominal shelf life `d_exp` (days), and environmental decay flags (`opened`, `correct_compartment`, `near_ethylene`).
* **`data/members.json` (Household Profile Schema):** Stores household diner profiles (`m_01`–`m_04`) containing `id`, `name`, hard allergy constraints `allergens` (e.g., `["Tôm"]`), dietary rules `diet` (e.g., `["chay"]`), and chronic conditions `health_risks` (e.g., `["gout"]`, `["tieu_duong"]`).

#### Runtime Read/Write Execution Flow

1. **Initialization (Read):** On startup, `app_demo.py` loads the recipe catalog from `data/recipes.json` via `@st.cache_data` (`load_json_data`) and initializes interactive user profiles (`user_profile`), fridge inventory (`inventory`), and consumption logs (`meal_history`) in `st.session_state`.
2. **Mutation & Validation (Write):** Adding, editing, or deleting items via Tab 2 forms or `ADD_ITEM` chat commands mutates `st.session_state.inventory` in memory, immediately triggering `notify_action` allergy checks and recalculating `effective_expiry` status badges.
3. **Meal Execution & Statistics Logging (Write):** Clicking *"Nấu món này ngay"* invokes `find_inventory_for_requirement` and `deduct_inventory_quantity` to decrement `st.session_state.inventory` (pruning items reaching `quantity <= 0`) and appends a consumption record to `st.session_state.meal_history` to update the weekly anti-waste charts in Tab 4.

---

### 3.5 Core Design Decisions

1. **Deontic Safety Gate Decoupled from Utility Optimization (`MUST / MUST-NOT / MAY`):**
   Life-threatening food allergies and strict vegetarian diets are enforced as hard CSP pruning filters (`SP3`) strictly ahead of utility scoring (`SP4`), ensuring high food-waste urgency weights can never override safety boundaries, while chronic conditions (Gout, Diabetes) apply soft multiplicative penalties (`HealthFactor`).
2. **Spatio-Temporal Decay Modeling over Static Linear Countdowns:**
   Coupling storage context (`opened`, `correct_compartment`, `near_ethylene`) with hyperbolic EDF weighting $w_i = 1 / (\Delta t_{\text{eff}}(i) + \epsilon)$ and 12-hour inter-meal state transitions accurately prioritizes perishable items within their final 24 hours.
3. **Deterministic Core with Graceful Fallback Resilience:**
   Executing both NL routing (`src/router.py`) and meal scheduling (`src/engine.py`) deterministically eliminates LLM hallucination and network latency (completing in $< 15\text{ ms}$). Additionally, `app_demo.py` wraps module imports with self-contained fallback implementations so the web UI remains fully functional end-to-end during integration.

## 4. MVP Feature Selection (MoSCoW Prioritization)

| Priority | Feature ID & Name | Target Milestone | Rationale (Why MVP vs. Week 10?) |
| :--- | :--- | :--- | :--- |
| **Must-Have** | - **F01:** Food Entry *(Manual)*<br>- **F02:** Fridge Management<br>- **F03:** Expiry Tracking<br>- **F04:** Meal Guidance<br>- **F05:** Allergy Filtering *(Hard Pruning & `SAFE_REFUSAL`)*<br>- **F06:** Dietary & Health Support<br>- **F08:** Personal Profiles | **Week 08 (MVP Demo)** | • **Core Loop:** F01–F04 execute the end-to-end flow ($I_t \rightarrow \Delta t_{\text{eff}} \rightarrow U(r) \rightarrow M^*$) to reduce food waste using existing fridge items.<br>• **Safety & Personalization:** F05, F06, and F08 are already operational in the MVP build, allowing the system to enforce hard allergen blocking, dietary tags, and user profile constraints during Friday's live demo.<br>|
| **Should-Have** | - **F07:** Budget Shopping *(Not yet implemented in MVP)* | **Week 10 (Final Presentation)** | • **Budget Shopping (F07)** is not yet implemented in the Week 08 build; the MVP focuses strictly on maximizing utility from available fridge inventory ($I_t$) without multi-cycle price tracking or extra-purchase budget optimization ($B^*$ with penalty $\lambda$), which will be completed in Weeks 8–9. |
| **Could-Have** | - **F01 (Ext):** Receipt OCR Parsing<br>- **F04 (Ext):** Nutrition Tie-Breaking | **Week 10 (Final Presentation)** | • Receipt OCR accelerates bulk entry, and tie-breaking resolves rare equal-utility conflicts, but manual input and primary utility ranking are sufficient and less error-prone for the 20-minute MVP demo. |
| **Won't-Have** | - Supermarket e-commerce checkout integration<br>- Public recipe-sharing social feed<br>- Clinical medical diet prescription | **Out of Scope** | • E-commerce and social features exceed the 10-week scope of CSC10014.<br>• Clinical medical prescriptions are excluded for user safety (handled via `SAFE_REFUSAL`). |

## 5. Testing

### 5.1 Testing Strategy & Scope
* **Approach:** Executed 6 phases of black-box functional testing and boundary validation on **ChefGuard v1.0.0**, verifying end-to-end compliance with the formal specifications in `report.md` (compartment coefficients $k_{\text{temp}}$, inventory CRUD, filtering, recipe ranking, and input validation).
* **Detailed QA Log:** Full test cases, reproduction steps, and severity classifications are documented in `tests/qa_test_report.md`.

### 5.2 Test Execution Summary
| Metric | Count | Details |
| :--- | :---: | :--- |
| **Total Test Cases Executed** | **17** | Covered 6 core functional testing phases |
| **Test Pass** | **8** | Core happy paths (initial data loading, valid item creation, basic recipe matching, and valid filter execution) passed |
| **Defects Logged (GitHub Issues)** | **9** | Tracked under Issues **`#13` – `#24`** on repository `zsynostic/Larpers` |

### 5.3 Critical Defects & Action Plan
* **Life-Safety Allergen Filter Bypass (Critical — Issue `#20`):** The safety pruning filter (`R_feasible`) failed to block recipes containing *"Trứng gà"* (chicken eggs) when the household profile declared an allergy to *"Trứng"* (eggs) due to substring/synonym matching gaps—posing a critical health safety risk.
* **Storage Compartment Data Inconsistency (Major — Issue `#24`):** The *Add Item* form captures storage compartments ($C_k$) via multi-select checkboxes (*"Để đúng ngăn"*), whereas the *Edit Item* form uses a single-select dropdown (*"Ngăn để"*), causing state mismatch and inaccurate decay coefficient ($k_{\text{temp}}$) calculation upon editing.
* **Resolution Plan:** Developers will prioritize patching Critical Issue `#20` and Major Issue `#24` alongside the remaining logged Issues (`#13`–`#23`) on `dev`, followed by full regression testing prior to the Week 10 final presentation.