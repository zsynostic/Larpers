# Algorithm for prioritizing ingredients based on expiry date and price

1. Check how long ingredients has been stored and their expiry date

2. Calculate how long before the ingredients expire and put the answer in a condition checking algorithm built for general different types of food ingredients

3. Calculating points based on condition:

If ingredientCondition = Normal, then gives it 0 points. Else if ingredientCondition = Alarming, then gives it -1 points.

4. Check for the ingredients' price and user status

5.  Calculating points based on price:

If userStatus == STATUS and userStatus == highestStatus, then if ingredientPrice >= expensiveBasedOnStatus, then if points == 0, then gives it (ingredientPrice/expensiveBasedOnStatus) points, else if points == -1, multiply by the same number.

6. Prioritizing based on scenarios:

If ingredientPoints  < 0, then put it in First Priority list, else if ingredientsPoints > 0, then put it in Expensive list, else if ingredientsPoints == 0, put it in Normal list

7. Prioritizing based on points:

*Using insertion sort, we will sort ingredients in the First Priority and Expensive lists from 0 to n - 1, so the result is 0 as the most expensive and n - 1 as the least*

# Logic for expiry date
Adding the expiry date:
* If the product already has an expiry date added from the input, then do nothing
* Else if the product doesn't have an expiry date, then add its food ingredients type approximate expiry date taken from an existing list

Determing whether the ingredients are consumable or not before the expiry date:
* Add another data type to the existing general food types list that contains the expiry date, which is named potential early expiry date (pExpiryDate)
* Using this newly added date, we can calculate when the ingredients is at its Alarming condition, which is before potential early expiry date.
* Approximating alarming time:

(expiryDate - firstStoredDate) / (pExpiryDate - firstStoredDate) * (expiryDate - pExpiryDate) = (days before reaching potential expiration)

E.g:

Expiry Date: 22/10/2026

pExpiry Date: 20/10/2026

First Stored inside the database Date: 7/10/2026

Alarming time: (22 - 7) / (20 - 7) * (22 - 20) = ~2.3 (days before reaching potential expiration => ~18/10/2026)

* This will help as a safe layer to protect users from using ingredients that may have expired before reaching its expiry date and instead use them early on.
