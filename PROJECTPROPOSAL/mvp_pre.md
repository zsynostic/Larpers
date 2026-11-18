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