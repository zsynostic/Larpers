Explaining some details i can't say in the files

users.json:

- Weight (kg only)
- The "type" is to know if the user is a student or employed, it is strictly selected through limited choices (Student, Unemployed, Middle Class Worker,...) , not a free-for-all input
- Birthday, Gender should also be limited choices

inventory.json:

- Quantity input should separate the number and words, like "3" then "pieces", SPECIAL CASES like sugar, give the user a choice to skip quantity, and weight total if unable to measure.
- Weight Total (kg only)
- Input date is basically the date the food was input, it is used to calculate how many days before reaching expiry date
- Expiry date if input manually should be limited choices
- Price is in VNĐ

users.json and inventory.json: INFORMATION GIVEN TO THE DATABASE IS MOSTLY USERS DESIRE, ELSE ONLY "name" IS NEEDED TO INPUT BEFORE ADDING TO THE DATABASE

These are not final and can be changed later on.
