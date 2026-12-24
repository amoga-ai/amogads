---
name: weekly-sales-report
description: Use when the user asks for a weekly report, weekly summary, or how the store did this week.
---
# Weekly sales report

## Steps
1. Call woo_get_sales_report with period "week".
2. Call woo_list_orders with sort "total", status "any", limit 3.
3. Call woo_get_orders_report.

## Answer format
Use a bullet list, one item per line:
- Weekly sales: <total_sales> (<total_orders> orders, <total_items> items)
- Net after refunds and discounts: <net_sales>
- Biggest recent orders (any date): #<order> <total> (<date>), ... (up to 3)
- Needs attention (all time): <pending> pending, <on-hold> on hold, <failed> failed
- Takeaway: one sentence on the most important point.

## Rules
- Use only numbers returned by the tools. Show money with its currency.
- woo_list_orders cannot filter by date, so never call those orders "this week's"; always label them "biggest recent orders (any date)" and show their dates.
- If this week has 0 orders, say so plainly in the first line and the takeaway.
- If a status count is 0, leave it out of "Needs attention".