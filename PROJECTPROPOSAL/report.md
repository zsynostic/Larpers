# COURSE PROJECT PROPOSAL: CHEFGUARD
## An Intelligent Virtual Assistant for Food Inventory Management & Personalized Meal Optimization
**Course:** CSC10014 – Computational Thinking  
**Class:** 25C05 | **Faculty:** Information Technology – University of Science, VNU-HCM  
**Project Team:** Larpers
    
-------------------

## Group Information

| STT | FULLNAME             | ID       | ROLE          | MISSION |
| --- | -------------------- | -------- | ------------- | ------- |
|  1  | Cao Nguyễn Gia Huy   | 25127347 | Leader        | [SUB]   |
|  2  | Ngô Đại Thiên Phúc   | 25127461 | Developer     | [SUB]   |
|  3  | Nguyễn Huy Hoàng     | 25127338 | Presenter     | [SUB]   |
|  4  | Trần Ngọc Dũng       | 25127309 | Tester        | [SUB]   |
|  5  | Trần Nguyễn Hoàng Huy| 25127354 | Documentation | [SUB]   |

## 1. THE ILL-DEFINED PROBLEM

# 1.1 Context
    -Impulsive shopping and stockpiling:Students and homemakers often shop based on impulse, drawn in by last-minute sales or promotional bundles (such as "buy 2, get 1 free"). Food items are then crammed into the refrigerator, where new purchases inadvertently push older items into "dead zones"—the back or the very bottom of the fridge.
    -The issue of oversight and food waste:Due to a failure to track the shelf life of individual food items, many vegetables and fresh meats end up molding, spoiling, or rotting before they are even discovered.
    -The Pressure of Decision-Making ("What should I eat today?"):Every single day, the person responsible for cooking faces 20 to 30 minutes of "decision fatigue." Upon opening the refrigerator, they are confronted with a collection of random, leftover ingredients—half a carrot, a wedge of cabbage, a couple of eggs—yet they struggle to figure out how to combine them into a complete meal. Consequently, they end up closing the fridge door and ordering takeout via a delivery app; this causes living expenses to skyrocket, while the food inside the refrigerator remains neglected and unused.

# 1.2 "Ill-defined Problem"?
    -Unclear and conflicting goals:The user provides only a very vague request: *"Find something tasty, quick, and light."* Terms like "tasty" and "light" are qualitative concepts that lack specific, quantifiable values. Furthermore, the objective of "using up ingredients that are about to spoil" often conflicts with the goal of "preparing a dish that matches today’s specific cravings."
    -Missing and Uncertain Input Parameters (Uncertainty & Incompleteness):Users do not know exactly how many grams of meat remain in their refrigerator, when specific vegetables were purchased, or the safety status of individual food items.
    -Dynamic Environment:Eating schedules fluctuate unpredictably (e.g., spontaneous invitations to dine out, skipped meals), and the number of people eating in the shared living space changes from day to day.
    -Natural language lacks structure: User interactions are often fraught with ambiguity (e.g:"there's some meat left," "buy a bunch of greens," "give me something spicy but not fatty").

## 2. THE WELL-DEFINED PROBLEM
[SUB]

## 3. THE FOUR PILLARS OF COMPUTATIONAL THINKING

# 3.1. Decomposition
[SUB]

# 3.2. Pattern Recognition
**The system identifies and leverages recurring patterns in daily life:**
    +Food spoilage life-cycle patterns:Leafy greens (such as water spinach or lettuce) and fresh herbs spoil the fastest (2–3 days); root vegetables (like potatoes or carrots) have a longer shelf life (7–14 days); and frozen goods can last for over 30 days. Recognizing these patterns allows the system to automatically assign priority weights for relief or distribution efforts.
    +Nutritional imbalance patterns:The system identifies repetitive dietary behaviors among students—for instance, consuming instant noodles or fried meat for three consecutive days—and automatically increases the priority weight for soups or vegetable-based dishes on the fourth day.
    +Retail receipt formatting patterns:Supermarket chains in Vietnam (such as Co.opmart, WinMart, and Bách Hóa Xanh) utilize similar receipt layouts: `[Item Name] - [Quantity] - [Unit Price] - [Total Amount]`. Recognizing this pattern ensures high accuracy when developing extraction expressions and designing prompts for Vision AI.

# 3.3. Abstraction
**To simplify calculations and avoid bloating the database, the team removed secondary details, retaining only the core attributes required for computation:**
    -IGNORE:
        +Exclude manufacturer brand
        +Disregard the packaging, the color of the box, and the distributor's barcode.
    -Retain:
        +Canonical Name
        +Food type  
        +Quantity
        +Purchase date  
        +Expiry date
        +Allergies  
        +Budget

# 3.4. Algorithm Design
[SUB]

## 4.SEVERAL SOLUTIONS AND EXPLORATION DIRECTIONS
[SUB]