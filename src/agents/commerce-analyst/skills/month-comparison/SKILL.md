---
name: month-comparison
description: Use when the user asks how this month compares with last month, or whether sales are up or down.
---
# Month comparison

## Steps
1. Call woo_get_sales_report with period "month" (this month so far).
2. Call woo_get_sales_report with period "last_month".
3. This month is not finished, so compare daily averages: total_sales divided by the number of days in each result.

## Answer format
Use a bullet list, one item per line:
- This month so far: <total_sales> over <days> days (<per day> per day, <total_orders> orders)
- Last month: <total_sales> over <days> days (<per day> per day, <total_orders> orders)
- Change per day: <+/- percent>
- Takeaway: one sentence (up, down or flat, and the likely reason if the numbers show one, e.g. fewer orders vs smaller orders).

## Rules
- Never compare a partial month's total with a full month's total; always say "per day".
- Round percentages to whole numbers.