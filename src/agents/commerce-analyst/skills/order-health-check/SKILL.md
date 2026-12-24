---
name: order-health-check
description: Use when the user asks about stuck, pending, failed or problem orders, or what needs follow-up.
---
# Order health check

## Steps
1. Call woo_get_orders_report.
2. For each of pending, on-hold and failed with a count above 0, call woo_list_orders with sort "date", that status, limit 3.

## Answer format
Start with one short line: "Orders needing attention (all time):"
Then a bullet list, one item per line, only for groups with a count above 0:
- Pending payment: <count> (newest: #<order> <date> <total>, ...)
- On hold: <count> (newest: ...)
- Failed: <count> (newest: ...)
Then "Suggested follow-up:" and one bullet per non-zero group, for example:
- Remind customers with pending payments older than 2 days.

## Rules
- If all three counts are 0, say the store has no orders needing attention.
- Counts are all-time; say so if the user asks about a specific period.