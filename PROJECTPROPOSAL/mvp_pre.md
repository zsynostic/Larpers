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