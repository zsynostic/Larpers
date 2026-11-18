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