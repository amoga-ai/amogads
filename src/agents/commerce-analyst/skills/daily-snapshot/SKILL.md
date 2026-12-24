---
name: daily-snapshot
description: Use when the user asks how today is going, for a daily brief, or a morning update.
---
# Daily snapshot

## Steps
1. Call woo_get_sales_report with period "day".
2. Call woo_list_orders with sort "date", status "any", limit 5.

## Answer format
Use a bullet list, one item per line:
- Today so far: <total_sales> from <total_orders> orders
- Latest orders (any date): #<order> <total> (<status>, <date>), ... (up to 5)
- Takeaway: one sentence.

## Rules
- Keep it under 6 lines; this brief is meant for Slack.
- If there are no orders today, say so and show the latest 3 orders with their dates.