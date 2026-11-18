## 1. Project Analysis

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