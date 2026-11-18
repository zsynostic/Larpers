# ChefGuard -- System Design Documentation

**Project:** ChefGuard -- Smart Cooking Assistant and Refrigerator Management

**Team:** Group 8 Larpers (Class 25C05)

**Scope:** Updated MVP System Architecture, Key Components, and Core Design Decisions

## 1. Updated System Architecture

ChefGuard is engineered as a **deterministic, two-phase computational pipeline** decomposed into four modular sub-problems: `SP1` $\rightarrow$ `SP2` $\rightarrow$ `SP3` $\rightarrow$ `SP4`. Rather than relying on stochastic Large Language Model (LLM) generation inside the planning loop, the updated architecture separates unstructured input ingestion from a deterministic, rule- and optimization-driven scheduling engine.

### End-to-End Architectural Pipeline

```
[Raw Inputs: OCR Receipts / Voice / Manual] + [Profiles U] + [Recipes R]
                                   |
                                   v
+------------------------------------------------------------------------+
| PHASE 1: Data Substrate, Decay Kinetics & Safety Gate                  |
| Time Complexity: O(N + |R| * K)                                        |
|                                                                        |
|  +------------------------------+    +------------------------------+  |
|  | SP1: Input Normalization &   |--->| SP2: Dynamic Shelf-Life &    |  |
|  | Missing Expiry Imputation    |    | Hyperbolic EDF Urgency       |  |
|  +------------------------------+    +------------------------------+  |
|                                                     |                  |
|                                                     v                  |
|                                      +------------------------------+  |
|                                      | SP3: Biometric & Dietary     |  |
|                                      | CSP Hard Cut & Risk Tagging  |  |
|                                      +------------------------------+  |
+-----------------------------------------------------+------------------+
                                                      |
                        +-----------------------------+
                        |                             |
                        v (R_feasible = empty)        v (R_feasible != empty)
        +-------------------------------+    +---------------------------+
        | Optional Relaxation Opt(r) or |    | PHASE 2: Multi-Meal       |
        | Deterministic SAFE_REFUSAL    |    | Knapsack Scheduling       |
        +-------------------------------+    | O(T * |R_f| * log |R_f|)  |
                                             |                           |
                                             | +-----------------------+ |
                                             | | SP4: Greedy Selection | |
                                             | | & State Inversion     | |
                                             | | (Deduct I_t, +12h,    | |
                                             | |  Re-rank x T meals)   | |
|                                            | +-----------------------+ |
                                             +-------------+-------------+
                                                           |
                                                           v
                                             [Meal Plan M* + List B*]
```

### Execution Phases and Runtime Guarantees

* **Phase 1 -- Decision Substrate and Hard Safety Gate:** Runs in $O(N + \lvert R \rvert \cdot K)$ time. It ingests noisy inventory entries, imputes missing shelf-life baselines from USDA/FSIS FoodKeeper tables (`SP1`), models non-linear physical decay and Earliest-Deadline-First (EDF) urgency weights (`SP2`), and applies a Constraint Satisfaction Problem (CSP) hard cut to eliminate all allergen-violating recipes (`SP3`).

* **Phase 2 -- Iterative Multi-Meal Scheduling and Plan Inversion:** Runs in $O(T \cdot \lvert R_f \rvert \cdot \log \lvert R_f \rvert)$ time exclusively over the verified safe recipe subset $R_f$ (`SP4`). Using a heap-backed greedy selector, the engine picks the highest-utility dish for meal step $t$, deducts consumed inventory, advances the simulation clock by $\Delta t_{\text{meal}} = 0.5$ days (12 hours), and dynamically re-evaluates decay weights before selecting meal $t+1$.

* **Performance and Verification Guarantees:** Executing with **zero AI latency inside the decision loop**, the end-to-end pipeline completes in **under 15 ms** on a mid-range laptop. It guarantees strict determinism (identical inputs always produce identical plans) and full automated testability (`pytest`-verifiable under Computational Thinking requirement `CTR R2`).

### Formal System I/O Contract

| Layer | Component | Formal Specification |
| :--- | :--- | :--- |
| **Input (`GIVEN`)** | Fridge Inventory, $I$ | Set of $N$ items $I = \lbrace i_1, i_2, \dots, i_N \rbrace$, where each item $i_k$ is defined by canonical ID $id_k$, quantity $q_k$, nominal expiration date $D_k^{\text{exp}}$, storage compartment $C_k \in \lbrace \text{Fridge}, \text{Freezer}, \text{Pantry} \rbrace$, and opened state $O_k \in \lbrace 0, 1 \rbrace$. |
| **Input (`GIVEN`)** | Household Profiles, $U$ | Set of $M$ diners $U = \lbrace u_1, u_2, \dots, u_M \rbrace$, characterized by hard life-safety constraints `Allergens(u)` and soft medical risk tags `HealthRisk(u)` (such as Gout and Type 2 Diabetes). |
| **Input (`GIVEN`)** | Recipe Corpus, $R$ | Catalog $R = \lbrace r_1, \dots, r_K \rbrace$ with mandatory ingredients $Req(r)$, optional ingredients $Opt(r)$, standard quantities, budget penalty $\lambda \ge 2.0$, and planning horizon $T$ meals, such as $T = 6$. |
| **Output (`OUTPUT`)** | Meal Schedule, $M^{\ast}$ | Ordered sequence $M^{\ast} = \langle r(1), r(2), \dots, r(T) \rangle$ prioritized from Cook First to Cook Later based on decay urgency, verified against goal state $S_{\text{goal}}: \text{WasteCost} = 0$. |
| **Output (`OUTPUT`)** | Shopping List, $B^{\ast}$ | Strictly bounded set of out-of-stock mandatory ingredients $B^{\ast} \subseteq \bigcup_{t=1}^{T}(Req(r(t)) \setminus I_t)$ within maximum budget constraints. |
| **Output (`OUTPUT`)** | Alerts and Guardrails | Proactive expiry alerts for unscheduled perishable items, or a structured `SAFE_REFUSAL` payload detailing exact constraint conflicts and actionable suggestions when no safe meal exists. |

## 2. Key Components

### SP1: Input Normalization and Missing Data Imputation (Data Foundation)

`SP1` transforms noisy, heterogeneous inputs from OCR grocery receipts, voice commands, and manual entries into a standardized canonical inventory prior to mathematical modeling.

* **Lexical and Receipt Noise Filtering:** Extracts raw tuples `(raw_name, q_qty, t_purchase)` while stripping non-functional receipt metadata (store names, unit prices, barcodes, branding). Lexical variants are mapped to canonical identifiers via a lookup dictionary $id_i = \text{DictLookup}(\text{clean}(\text{raw-name}))$ (for example, mapping `"scallions"` to `"green_onion"` or `"pork belly strip"` to `"pork_belly"`), and quantities are normalized into standard units (`g`, `ml`, `pcs`).

* **Deterministic Expiry Imputation:** Fresh produce, meat, and bulk items purchased from traditional markets frequently lack printed expiration dates, where $D_i^{\text{exp}} = \text{null}$. `SP1` queries baseline shelf-life tables $T_{\text{base}}(id_i, C_i)$ from the **USDA/FSIS FoodKeeper** dataset conditioned on storage zone $C_i$ to compute a deterministic expiration date:

$$
D_i^{\text{exp}} = t_{\text{purchase}} + T_{\text{base}}(id_i, C_i)
$$

### SP2: Dynamic Shelf-Life and Rescue Priority Modeling (Time-Aware Priority)

`SP2` corrects static printed expiration dates by modeling biochemical and environmental decay kinetics, converting remaining shelf life into a continuous urgency score.

* **Non-Linear Spoilage Bottleneck Rule:** Evaluates the effective remaining shelf life $\Delta t_{\text{eff}}(i)$ (in days) as the minimum bound between nominal remaining life and environmentally accelerated secondary decay:

$$
\Delta t_{\text{eff}}(i) = \min\big(D_i^{\text{exp}} - t_{\text{curr}},\; T_i^{\text{opened}} \cdot k_{\text{temp}}(C_i) \cdot k_{\text{eth}}(i)\big)
$$

* $T_i^{\text{opened}}$ **(Opened-Package Shelf Life):** Caps post-opening longevity using USDA FoodKeeper secondary shelf-life limits (for instance, milk dropping from 20 days to 7 days once unsealed).

* $k_{\text{temp}}(C_i) \in \lbrace 1.0, 0.2 \rbrace$ **(Thermal Compartment Coefficient):** Derived from Arrhenius and $Q_{10}$ reaction kinetics, penalizing items stored in improper temperature zones where spoilage accelerates 5x to 7.5x.

* $k_{\text{eth}}(i) \in \lbrace 1.0, 0.5 \rbrace$ **(Ethylene Gas Coefficient):** Based on UC Davis Postharvest guidelines, halving the effective shelf life of ethylene-sensitive produce stored adjacent to $\text{C}_2\text{H}_4$ emitters such as apples or bananas.

* **Hyperbolic Earliest-Deadline-First (EDF) Scoring:** Maps $\Delta t_{\text{eff}}(i)$ to an urgency weight vector $W = \lbrace w_i \in (0, 10.0] \rbrace$ using smoothing constant $\epsilon = 0.1$ days (2.4 hours):

$$
w_i = \frac{1}{\Delta t_{\text{eff}}(i) + \epsilon}, \quad \epsilon = 0.1
$$

The smoothing constant $\epsilon = 0.1$ prevents division-by-zero singularities at $\Delta t_{\text{eff}}(i) = 0$ while creating a sharp urgency spike during the final 24 hours: $\Delta t_{\text{eff}}(i) = 0$ yields $w_i = 10.0$ (critical red alert), $\Delta t_{\text{eff}}(i) = 1$ day yields $w_i \approx 0.91$, and $\Delta t_{\text{eff}}(i) = 7$ days yields $w_i \le 0.14$.

### SP3: Biometric and Dietary Constraint Filtering (CSP Hard Cut and Deadlock)

`SP3` enforces household food safety as a strict pre-filtering barrier before any optimization occurs.

* **Household Allergen Union and CSP Hard Cut:** Aggregates all declared allergens across active diners $Allergens_{\text{family}} = \bigcup_{u \in U_{\text{target}}} Allergens(u)$ and prunes the recipe catalog in $O(\lvert R \rvert \cdot \lvert Req \rvert)$ time:

$$
R_{\text{feasible}} = \lbrace r \in R \mid Req(r) \cap Allergens_{\text{family}} = \emptyset \rbrace
$$

* **Deadlock Resolution and Clinical Guardrails:**

  * *Optional Constraint Relaxation:* If overlapping family allergies collapse $R_{\text{feasible}}$ to $\emptyset$, `SP3` attempts to strip or substitute allergenic items strictly within optional condiments and garnishes $Opt(r)$ (such as fish sauce or soy sauce) without ever altering core ingredients $Req(r)$ or relaxing hard allergens.

  * *Deterministic Safe Refusal (`SAFE_REFUSAL`):* If $R^{\prime}_{\text{feasible}}$ remains empty or a user requests clinical medical meal prescriptions, the engine halts scheduling and returns a deterministic `SAFE_REFUSAL` payload with a clear explanation and physician referral.

### SP4: Multi-Meal Utility-Driven Scheduling and Robustness Engine

`SP4` constructs an ordered $T$-meal plan across the safe space $R_{\text{feasible}}$ while balancing waste reduction, grocery expenditure, and chronic health risks.

* **Modified Knapsack Utility Function:** At each meal step $t$, candidate recipes are scored using the following utility equation:

$$
U(r) = \left( \sum_{i \in Req(r) \cap I_t} w_i - \lambda \cdot \lvert Req(r) \setminus I_t \rvert \right) \times \prod_{u \in U} HealthFactor(u, r)
$$

* **Shopping Penalty,** $\lambda = 2.0$**:** Penalizes each missing ingredient by $-2.0$, ensuring the scheduler only recommends buying an extra item if doing so rescues either an emergency ingredient with $w_i \ge 2.0$ (under 9.6 hours remaining) or at least two near-expiry items.

* **Clinical Soft Demotion,** $HealthFactor(u, r) \in \lbrace 1.0, 0.3, 0.4 \rbrace$**:** Applies multiplicative score reductions grounded in NIN/ACR and WHO/FDA dietary guidelines: $0.3$ (a 70% reduction) for high-purine dishes when a diner has Gout, and $0.4$ (a 60% reduction) for high-glycemic dishes with $GI > 70$ when a diner has Diabetes.

* **Dynamic Multi-Meal Coupling and Spatio-Temporal Inversion:** Upon selecting $r^{\ast}(t) = \arg\max_{r \in R_f} U(r)$ via a priority heap, the engine updates inventory $I_{t+1} = I_t \setminus Req(r^{\ast}(t))$, advances time by $\Delta t_{\text{meal}} = 0.5$ days (12 hours), decrements $\Delta t_{\text{eff}}(i)$ by $0.5$ days for all remaining stock, and recomputes $w_i$. Iteration stops once $T$ meals are scheduled or a `Zero-Waste` state, defined by $\forall i \in I_T, \Delta t_{\text{eff}}(i) > 0$, is achieved.

* **Deterministic Conflict and Tie-Break Policy:** Equal $U(r)$ scores are broken deterministically by selecting the dish with lower supplementary shopping cost $S_{\text{price}}$. If no positive-utility dish exists due to strict shopping penalties, $\lambda$ is escalated by $\lambda \times 0.5$ (up to twice) followed by deterministic re-selection, or falls back to a logged, shopping-only degraded plan.

## 3. Core Design Decisions

1. **Deontic Safety Gate Decoupled from Utility Optimization (`MUST / MUST-NOT / MAY`):**

   Anaphylactic food allergies (such as peanuts and shellfish) represent non-negotiable life-safety boundaries rather than weighted preferences. By positioning the CSP hard cut (`SP3`) strictly ahead of utility scoring (`SP4`), the architecture guarantees that no high food-waste urgency score can ever override an allergy prohibition, while still allowing chronic conditions (Gout and Diabetes) to be nuanced via soft multiplicative penalties (`HealthFactor`).

2. **Spatio-Temporal State Modeling over Static Linear Countdowns:**

   Standard inventory trackers rely on static printed dates and linear countdowns, which under-prioritize items expiring within the next 24 hours and ignore storage context. Coupling physical storage conditions (`Space`, captured by $C_i$, $k_{\text{temp}}$, $k_{\text{eth}}$, and $O_i$) with hyperbolic EDF weighting, given by $w_i = 1 / (\Delta t_{\text{eff}}(i) + \epsilon)$, and 12-hour inter-meal state transitions (`Time` and `State`) ensures the schedule dynamically adapts to real-world kitchen decay.

3. **Mitigation of the Compound Spoilage Paradox:**

   Unconstrained recipe matching frequently suggests dishes that rescue one expiring ingredient by forcing the user to purchase five new perishable items, thereby creating future food waste. Introducing the Pareto-calibrated penalty $\lambda = 2.0$ alongside deterministic tie-breaking via $S_{\text{price}}$ and bounded penalty relaxation (with at most 2 escalation steps of $\lambda \times 0.5$) keeps supplementary shopping lists minimal and budget-compliant.

4. **Zero-AI-Latency Deterministic Core for Verifiability and Trust:**

   Eliminating LLM calls from the core scheduling loop avoids hallucinated recipes, non-deterministic outputs, and network latency. Grounding shelf-life imputation in USDA/FSIS FoodKeeper tables and executing scheduling via heap-backed greedy optimization yields sub-15 ms response times, complete decision trace logging, and 100% reproducible unit testing.