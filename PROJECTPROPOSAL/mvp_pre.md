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