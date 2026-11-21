# ChefGuard MVP Pre-Presentation Documentation

**Team:** Larpers

**Repository:** `zsynostic/Larpers` (branch `dev`)

**Live MVP:** https://chefguard.duckdns.org

**Purpose:** Updated project documentation for the Week 08 MVP demo (Pre-Presentation submission).

**Contents:**

1. Project Analysis (Computational Thinking)
2. Feature Specification
3. System Design
4. MVP Feature Selection (MoSCoW)
5. Testing

## 1. Project Analysis (Problem Analysis Through Computational Thinking)

### 1.1 Real-World Context and User Pain Points

Meal planning and refrigerator inventory management among young households, college students, and shared-apartment dwellers currently face three fundamental real-world paradoxes:

*   **Stockpiling & Dead Zones:** Consumers habitually stockpile groceries during promotional sales or weekend bulk shopping. When stored, freshly purchased items frequently bury older items, inadvertently banishing earlier ingredients into refrigerator "dead zones" (dark corners, lower drawers, or back shelves).
*   **Scale of Food Waste:** According to the *UNEP Food Waste Index Report 2024*, approximately 19% of total food available to consumers globally is wasted. In shared rentals and small households, perishable food items regularly mold and decompose before occupants even remember their existence.
*   **Decision Paralysis:** Home cooks spend 20–30 minutes daily opening the refrigerator, staring at disconnected, fragmented leftovers (half a carrot, a quarter of a cabbage, two eggs), yet fail to mentally synthesize them into a coherent meal. Consequently, they close the fridge and order takeout, driving up living costs while the stored ingredients continue to rot.

---

### 1.2 Why Is This an Ill-Defined Problem?

This problem cannot be solved using conventional algorithms without rigorous formal redefinition, due to three structural barriers:

*   **Competing Goals:** Users simultaneously pursue three conflicting objectives: (1) Rescuing near-expiration items to eliminate food waste, (2) Minimizing out-of-pocket grocery spending, and (3) Cooking appetizing, convenient meals tailored to daily cravings. These objectives frequently conflict and negate one another.
*   **Incomplete & Noisy Information:** Ingredients purchased from traditional wet markets lack printed expiry dates ($D_i^{\text{exp}} = \varnothing$); opened packaging drastically accelerates microbial decay; and current inventory quantities are stored only vaguely in user memory.
*   **No Single Best Answer:** The "optimal" meal continuously shifts in real time: it depends dynamically on current fridge stock, remaining daily budget, and which specific family members are attending the meal.

---

### 1.3 Redefining as a Formal Computational Problem (Formal Specification)

To transform this ambiguous problem into a deterministic computational system, ChefGuard formalizes the entire pipeline under a mathematical contract: **GIVEN → FIND → CONSTRAINTS → OUTPUT**:

### A. GIVEN (Input Data Space)

**Current Food Inventory:**

$$I = \{i_1, i_2, \dots, i_N\}$$

Each ingredient $i_k$ is modeled as a 5-tuple:

$$\text{Tuple}(i_k) = \langle id_k,\; q_k,\; D_k^{\text{exp}},\; C_k,\; O_k \rangle$$

where:

* $id_k$: standardized ingredient identifier (e.g., "beef", "tomato")
* $q_k$: remaining quantity or mass (grams, ml, units)
* $D_k^{\text{exp}}$: printed expiration date on packaging
* $C_k$: food category (vegetables, meat, seafood, dairy, dry goods)
* $O_k$: packaging exposure status (opened: true / false)

**Household User Profiles:**

$$U = \{u_1, u_2, \dots, u_M\}$$

Each household member $u$ has the profile:

$$\text{Profile}(u) = \langle \text{Allergens}(u),\; \text{Diet}(u),\; \text{HealthGoal}(u) \rangle$$

where:

* $\text{Allergens}(u)$: set of critical allergens (e.g., Shrimp, Crab, Peanuts)
* $\text{Diet}(u)$: mandatory dietary restrictions (Vegetarian, KETO, Halal, Low-Fat)
* $\text{HealthGoal}(u)$: health conditions or wellness targets (Diabetes, Gout, Hypertension)

**Recipe Knowledge Base:**

$$R = \{r_1, r_2, \dots, r_K\}$$

Each candidate recipe $r$ consists of:

$$\text{Recipe}(r) = \langle \text{Req}(r),\; \text{Steps}(r),\; \text{PrepTime}(r),\; \text{Nutrition}(r) \rangle$$

where:

* $\text{Req}(r)$: set of mandatory required ingredients for recipe $r$
* $\text{Steps}(r)$: step-by-step cooking instructions
* $\text{PrepTime}(r)$: preparation and cooking time (minutes)
* $\text{Nutrition}(r)$: nutritional breakdown (calories, protein, carbs, fat, sodium)

**Environmental & Spatio-Temporal Degradation Parameters:**

* Ethylene exposure flag `near_ethylene(i)` with coefficient $k_{\text{eth}} \in \{1.0, 0.5\}$ (proximity to ethylene-producing fruit halves effective shelf life)
* Storage compartment correctness flag with coefficient $k_{\text{temp}} \in \{1.0, 0.2\}$ and USDA post-opening baseline $T_{\text{opened}}(C_i)$ (milk 7, meat 2, vegetables 3, eggs 5 days)

---

### B. FIND (Target Optimization Output)

Optimal meal schedule across a planning horizon of $T$ meals:

$$M^\ast = [r^\ast(1), r^\ast(2), \dots, r^\ast(T)], \quad r^\ast(t) \in R$$

Minimal supplemental grocery replenishment list:

$$B^\ast = \bigcup_{t=1}^{T} \big(\text{Req}(r^\ast(t)) \setminus I_t\big)$$

This is the set of missing ingredients required by scheduled recipes that the current inventory $I_t$ cannot fulfill.

---

### C. CONSTRAINTS (Safety & Operational Constraints)

**Deontic Allergen Safety Guardrail (hard constraint, strictly mandatory):**

$$\text{Allergens}_{\text{family}} = \bigcup_{u \in U} \text{Allergens}(u)$$

$$\text{Req}(r) \cap \text{Allergens}_{\text{family}} = \emptyset$$

The suggested recipe must never contain any ingredient allergenic to any participating family member.

**Mandatory Dietary & Cultural Restrictions:**

$$\forall u \in U:\; \text{Req}(r) \subseteq \text{AllowedIngredients}(\text{Diet}(u))$$

**Physical Freshness & Viability Constraint:**

$$\Delta t_{\text{eff}}(i) > 0$$

Ingredients with non-positive effective shelf life are strictly prohibited.

---

### D. OUTPUT (Explicit System Deliverables)

* **Chronological Cooking Schedule:** explicit execution sequence (cook first, cook later) determined by real-time effective shelf life.
* **Minimalist Shopping List:** purchasing recommendation limited strictly to essential missing ingredients required to complete the multi-meal chain without surplus.
* **Status Reporting & Deterministic Safe Refusal (`SAFE_REFUSAL`):** when no recipe satisfies both allergen safety and budget boundaries, the system deterministically refuses generation, issuing exact causal explanations and recovery recommendations rather than hallucinating unsafe alternatives.

---

### 1.4 Updated Requirements (MVP Scope)
* **Functional Requirements (Updated for MVP):**
  * **Inventory & Compartment Management:** Track ingredient quantities, storage compartments (fridge, freezer, pantry), opened status, and expiration dates.
  * **Dynamic Expiry Prioritization:** Automatically flag soon-to-expire ingredients and rank recipes using an Earliest-Deadline-First (EDF) rescue score.
  * **Safety & Budget Guardrails:** Enforce strict allergen exclusion (hard rules) and budget penalties while providing safe refusal fallbacks when no valid dish exists.
The formal problem formulation ($\text{Given} \rightarrow \text{Find} \rightarrow \text{Output}$) remains as specified in Section 1.3, scoped to the MVP features above.

---

### 1.5 The Four Pillars of Computational Thinking

1.  **Decomposition:** Deconstructs the overall system into four decoupled sub-problems with strictly defined I/O contracts:
    *   **SP1 (Input Normalization & Missing Expiry Imputation):** Transforms manual entries and natural language text into standardized ingredient records and auto-imputes default shelf-lives.
    *   **SP2 (Dynamic Shelf-Life & EDF Urgency Modeling):** Calculates true effective shelf-life based on storage compartment, packaging status, and ethylene exposure, converting them into Earliest-Deadline-First urgency weights ($w_i$).
    *   **SP3 (Biometric & Dietary Constraint Filtering):** Applies Constraint Satisfaction Problem (CSP) techniques to eliminate allergen-violating recipes and penalize chronic health contraindications.
    *   **SP4 (Multi-Meal Knapsack Scheduling):** Employs an optimization algorithm to schedule a sequence of T meals, maximizing near-expiry inventory rescue while minimizing supplemental purchasing costs.

2.  **Pattern Recognition:**
    *   *Food Degradation Patterns:* Leafy greens decay within 2–3 days; ethylene-producing fruits (e.g., bananas, apples) double the spoilage rate of adjacent sensitive greens ($k_{\text{eth}} = 0.5$); items stored in incorrect compartments spoil up to 5 times faster ($k_{\text{temp}} = 0.2$).

3.  **Abstraction:**
    *   *Omit:* Barcodes, vendor brand trademarks, packaging artwork, and decorative plating aesthetics.
    *   *Retain:* canonical ingredient identifier $id_i$, mass or quantity $q_i$, remaining effective days $\Delta t_{\text{eff}}(i)$, allergen classifications $\text{Allergens}$, and health contraindication factor $\text{HealthFactor}$.

4.  **Algorithm Design:**
    *   Designs a multi-phase deterministic execution pipeline ensuring local execution latency < 15 ms, completely decoupled from LLM latency or hallucination risks within the decision-making loop.

---

## 2. Feature Specification

| ID | Feature Name | Description | Expected Functionality |
| :--- | :--- | :--- | :--- |
| **F01** | **Smart Food Entry** | Allows users to input newly purchased or existing ingredients with minimal friction and smart defaults. | - **Omni-channel Input:** Support Voice, OCR, and Text entry.<br>- **Smart Defaults:** Auto-select units (e.g., typing "milk" defaults to "bottle") and suggest storage zones (Fridge vs. Freezer). Category tags are abstracted away.<br>- **Low-Friction Tracking:** Estimate small condiments (salt, sugar) based on monthly cooking frequency rather than exact gram inputs. |
| **F02** | **Fridge Management** | Maintains the real-time state of the refrigerator inventory in a unified, single-pane interface. | - **Unified UI:** Display all items in a single view with minimal scrolling.<br>- **Dynamic Updates:** Support partial deductions (e.g., using 2 eggs from a 10-pack updates the existing entry to 8) and dynamic "Mark as Opened" toggles to recalculate shelf life on the fly. |
| **F03** | **Expiry Tracking** | Computes effective remaining shelf life and prioritizes items approaching spoilage. | - Adjust nominal expiry based on compartment, ethylene, and opened duration.<br>- **UI Simplification:** Hide raw mathematical rescue weights ($w_i$) from the user. Instead, sort and group ingredients visually by the nearest expiry date, pushing urgent items (like onions, tomatoes) to the top. |
| **F04** | **Meal Guidance** | Generates an optimal time-phased meal schedule ($M^\ast$) and provides visual, step-by-step cooking instructions. | - Rank feasible recipes from the database to maximize rescue priority while minimizing extra purchases.<br>- **Visual Steps:** Display required ingredients, preparation time, and include reference images for key cooking steps. |
| **F05** | **Allergy Filtering** | Enforces strict deontic pruning to block any recipe containing ingredients that trigger household allergies. | - **CSP Hard Pruning:** Immediately eliminate any dish before scoring ($R_{\text{feasible}} = \{r \in R \mid \text{Req}(r) \cap \text{Allergens}_{\text{family}} = \emptyset\}$).<br>- Trigger a deterministic `SAFE_REFUSAL` alert if no allergy-safe recipe exists. |
| **F06** | **Dietary & Medical Support** | Applies dietary preferences and soft medical risk adjustments to meal scoring. | - Filter or substitute optional ingredients based on dietary tags.<br>- Apply $\text{HealthFactor}(u, r)$ penalties for chronic conditions and emit medical disclaimer warnings when prompted. |
| **F07** | **Budget Shopping** | Produces a minimal supplementary shopping list ($B^\ast$) within a user-defined budget cap. | - Identify missing ingredients and estimate purchase cost.<br>- Automatically suggest restocking frequently used basic condiments (salt, oil) based on relative cooking frequency rather than strict depletion. |
| **F08** | **Personal Profiles** | Stores and manages individual household member profiles ($U$) to support multi-person meal planning. | - Configure per-member allergens, health risks, and dietary preferences.<br>- Aggregate constraints across all active household members during scheduling. |
| **F09** | **Smart Chatbot Router** | Acts as an intelligent conversational interface to navigate the application. | - Analyze user intent via chat (e.g., asking "What's in my fridge?") and automatically redirect the user to the corresponding UI tab. |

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

#### Phase 1: Decision Substrate and Hard Safety Gate

Runtime: $O(N + \lvert R \rvert \cdot K)$. The phase executes:

* **SP1: Input Normalization and Missing Data Imputation.** Transforms structured manual form entries and parsed NL command tuples `(name, quantity, unit, expiry_date)` into canonical representations. `SP1` strips Vietnamese diacritics for matching (`normalize_name("Cá") = "ca"` vs `normalize_name("Cà chua") = "ca chua"`, so fish never matches tomato) and unifies unit aliases (`"gam"` = `"g"`, `"qua"` = `"quả"`). When fresh items lack an explicit expiration date ($D_i^{\text{exp}} = \text{null}$), `SP1` imputes a deterministic baseline shelf life conditioned on food category and storage compartment (`rau`, `thit`, `sua`, `trung`):

$$
D_i^{\text{exp}} = t_{\text{purchase}} + T_{\text{base}}(id_i, C_i)
$$

* **SP2: Dynamic Shelf-Life and Hyperbolic EDF Priority.** Evaluates the effective remaining shelf life $\Delta t_{\text{eff}}(i)$ (in days) by penalizing static expiration dates for opened packages ($T_i^{\text{opened}}$), improper thermal compartments ($k_{\text{temp}}(C_i) \in \lbrace 1.0, 0.2 \rbrace$), and proximity to ethylene emitters ($k_{\text{eth}}(i) \in \lbrace 1.0, 0.5 \rbrace$)

$$
\Delta t_{\text{eff}}(i) =
\begin{cases}
\min\big(D_i^{\text{exp}} - t_{\text{curr}},\; T_{\text{opened}}(C_i)\, k_{\text{temp}}\, k_{\text{eth}}\big), & O_i = \text{True} \\
\big(D_i^{\text{exp}} - t_{\text{curr}}\big)\, k_{\text{temp}}\, k_{\text{eth}}, & O_i = \text{False}
\end{cases}
$$

  Remaining shelf life is mapped to a continuous hyperbolic Earliest-Deadline-First (EDF) urgency weight $w_i \in (0, 10]$ with smoothing constant $\epsilon = 0.1$ days:

$$
w_i = \frac{1}{\max(0,\; \Delta t_{\text{eff}}(i)) + \epsilon}, \quad \epsilon = 0.1, \quad w_i \in (0, 10]
$$

* **SP3: Biometric and Dietary CSP Hard Cut.** Aggregates declared allergies and dietary restrictions across all household members $Allergens_{\text{family}} = \bigcup_{u \in U} Allergens(u)$ and prunes unsafe dishes prior to scoring:

$$
R_{\text{feasible}} = \lbrace r \in R \mid Req(r) \cap Allergens_{\text{family}} = \emptyset \rbrace
$$

  If overlapping constraints reduce $R_{\text{feasible}}$ to $\emptyset$, `SP3` attempts relaxation strictly within optional garnishes $Opt(r)$ before returning a structured `SAFE_REFUSAL` payload (`status`, `reason`, `suggestion`).

#### Phase 2: Iterative Multi-Meal Scheduling

Runtime: $O(T \cdot \lvert R_f \rvert \cdot \log \lvert R_f \rvert)$. The phase executes:

* **Modified Knapsack Utility Scoring:** Evaluates each safe recipe $r \in R_{\text{feasible}}$ at meal step $t$ using urgency rescue rewards, a missing-ingredient shopping penalty ($\lambda = 2.0$), and multiplicative clinical risk demotions (per-member factors: Gout 0.3, Type 2 Diabetes 0.4, multiplied across all affected members):

$$
U(r) = \left( \sum_{i \in Req(r) \cap I_t} w_i - \lambda \cdot \lvert Req(r) \setminus I_t \rvert \right) \times \prod_{u \in U} HealthFactor(u, r)
$$

* **Spatio-Temporal State Inversion:** Selects $r^\ast(t) = \arg\max_{r \in R_f} U(r)$, deducts consumed stock $I_{t+1} = I_t \setminus Req(r^\ast(t))$ with automatic unit conversion (`kg` $\leftrightarrow$ `g`, `lít` $\leftrightarrow$ `ml`), advances the clock by $\Delta t_{\text{meal}} = 0.5$ days (12 hours), and dynamically updates $w_i$ across $T$ meals. Completing a dish deducts stock in real time and logs metrics (`used_count`, `wasted_count`) to the statistics tracker

---

### 3.3 Web Application, NL Router & Alerting Architecture

| Module | Architectural Role | Key Mechanisms & Responsibilities |
| :--- | :--- | :--- |
| **`app_demo.py`** | Main Streamlit Web UI & State Coordinator | Organizes the interface into **4 functional tabs** (*Hồ sơ người dùng*, *Tủ lạnh thông minh*, *Gợi ý nấu ăn*, *Thống kê*) plus a persistent **Sidebar NL Chat** (*"Hỏi ChefGuard"*). Implements defensive module loading with built-in demo fallbacks, unit-aware inventory deduction (`deduct_inventory_quantity`), and visual `SAFE_REFUSAL` / recipe cards. |
| **`src/router.py`** | Deterministic Vietnamese NL Intent Router | Strips Vietnamese diacritics (`strip_accents`) and performs word-boundary regex matching (`has_keyword`) to classify user chat queries into **5 deterministic intents**: (1) `ADD_ITEM` (parses `"thêm <qty> <unit> <name> hạn <days> ngày"` while preserving original Vietnamese accents), (2) `INVENTORY_QUERY`, (3) `AMBIGUOUS` clarification prompts, (4) `RECOMMENDATION` delegation to `plan_meals`, and (5) `OUT_OF_SCOPE` guardrails. |
| **`src/notify.py`** | Proactive Expiry & Allergy Notification Layer | Renders top-level **FEFO Expiry Banners** (`render_expiry_banners`: red danger alert for expired items $\Delta t < 0$; yellow warning banner for items expiring within $\le 2$ days) and dispatches **action-triggered toast notifications** (`notify_action` for `add`, `update`, `delete`), cross-checking newly added ingredients against family allergen profiles (`check_and_toast_allergy`). |

---

### 3.4 Data Layer Architecture & Read/Write Flow

#### JSON Data Schemas (`data/*.json`)

* **`data/recipes.json` (Static Recipe Catalog, Read-Only):** Stores 12 structured Vietnamese recipes (`r01`–`r12`). Each record defines `id`, `name`, `prep_time_min`, `is_vegetarian` (boolean), `risk_tags` (e.g., `["gout"]`, `["tieu_duong"]`), mandatory ingredients `req` (`name`, `amount`, `unit`), optional garnishes `opt`, and step-by-step cooking instructions `steps`.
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
| **Must-Have** | - **F01:** Food Entry *(Manual)*<br>- **F02:** Fridge Management<br>- **F03:** Expiry Tracking<br>- **F04:** Meal Guidance<br>- **F05:** Allergy Filtering *(Hard Pruning & `SAFE_REFUSAL`)*<br>- **F06:** Dietary & Health Support<br>- **F08:** Personal Profiles | **Week 08 (MVP Demo)** | • **Core Loop:** F01–F04 execute the end-to-end flow ($I_t \rightarrow \Delta t_{\text{eff}} \rightarrow U(r) \rightarrow M^\ast$) to reduce food waste using existing fridge items.<br>• **Safety & Personalization:** F05, F06, and F08 are already operational in the MVP build, allowing the system to enforce hard allergen blocking, dietary tags, and user profile constraints during Friday's live demo. |
| **Should-Have** | - **F07:** Budget Shopping<br>- **F09:** Smart Chatbot Router<br>- **F04 (Ext):** Visual Cooking Steps | **Week 10 (Final Presentation)** | • **UX Enhancements:** The Chatbot Router (F09) and visual recipe steps (F04) significantly improve user engagement and navigation fluidity. Budget optimization ($B^\ast$) will be finalized before Week 10 to include relative condiment estimation. |
| **Could-Have** | - **F01 (Ext):** Voice & OCR Input<br>- **F04 (Ext):** Nutrition Tie-Breaking | **Week 10 (Final Presentation)** | • Voice and OCR directly address the feedback to balance input effort with utility, reducing manual friction. While smart default text entry covers the MVP, multimodal input is highly desired for the final release. |
| **Won't-Have** | - Supermarket e-commerce checkout integration<br>- Public recipe-sharing social feed<br>- Clinical medical diet prescription | **Out of Scope** | • E-commerce and social features exceed the 10-week scope of CSC10014.<br>• Clinical medical prescriptions are excluded for user safety (handled via `SAFE_REFUSAL`). |

**Post-Demo Updates & Summary of Changes:**
Based on the MVP demo feedback and Q&A session, the project documentation and feature specifications have been revised to prioritize user experience and minimize input friction. Key updates include:
1. **UI/UX Simplification:** Removed the display of raw mathematical rescue weights ($w_i$). The interface now automatically groups and sorts items purely by nearest expiry date within a unified, no-scroll single-pane view.
2. **Reduced Input Friction:** Upgraded F01 to support smart defaults (e.g., auto-selecting "bottle" for milk, separating Fridge/Freezer contexts) and estimating condiment depletion via cooking frequency to save users from tracking minor quantities. Added dynamic "opened state" toggles and partial quantity deductions (e.g., 10 to 8 eggs).
3. **Navigation & Execution:** Introduced a Smart Chatbot Router (F09) that automatically redirects users to relevant tabs based on queries, and added requirement for visual reference images for cooking steps to improve practical usability.

## 5. Testing

### 5.1 Testing Strategy & Scope
* **Approach:** Executed 6 phases of black-box functional testing and boundary validation on **ChefGuard v1.0.0**, verifying end-to-end compliance with the formal specifications in `report.md` (compartment coefficients $k_{\text{temp}}$, inventory CRUD, filtering, recipe ranking, and input validation).
* **Detailed QA Log:** Full test cases, reproduction steps, and severity classifications are documented in `tests/qa_test_report.md`.

### 5.2 Test Execution Summary
| Metric | Count | Details |
| :--- | :---: | :--- |
| **Total Test Cases Executed** | **17** | Covered 6 core functional testing phases |
| **Test Pass** | **8** | Core happy paths (initial data loading, valid item creation, basic recipe matching, and valid filter execution) passed |
| **Defects Logged (GitHub Issues)** | **9** | Tracked under Issues **`#13`–`#24`** on repository `zsynostic/Larpers` |

### 5.3 Critical Defects & Action Plan
* **Life-Safety Allergen Filter Bypass (Critical, Issue `#20`):** The safety pruning filter (`R_feasible`) failed to block recipes containing *"Trứng gà"* (chicken eggs) when the household profile declared an allergy to *"Trứng"* (eggs) due to substring/synonym matching gaps, posing a critical health safety risk.
* **Storage Compartment Data Inconsistency (Major, Issue `#24`):** The *Add Item* form captures storage compartments ($C_k$) via multi-select checkboxes (*"Để đúng ngăn"*), whereas the *Edit Item* form uses a single-select dropdown (*"Ngăn để"*), causing state mismatch and inaccurate decay coefficient ($k_{\text{temp}}$) calculation upon editing.
* **Resolution Plan:** Developers will prioritize patching Critical Issue `#20` and Major Issue `#24` alongside the remaining logged Issues (`#13`–`#23`) on `dev`, followed by full regression testing prior to the Week 10 final presentation.