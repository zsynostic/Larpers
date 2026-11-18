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
