---
name: store-overview
description: Use when the user asks for a store overview, store size, or a general summary of the business.
---
# Store overview

## Steps
1. Call woo_get_sales_report with period "year".
2. Call woo_get_products_report, woo_get_customers_report and woo_get_coupons_report.

## Answer format
Use a bullet list, one item per line:
- This year: <total_sales> from <total_orders> orders
- Products: <total> (<simple> simple, <variable> variable, ...)
- Customers: <paying> paying, <non-paying> non-paying
- Coupons: <total> (<by type>)
- Takeaway: one sentence.

## Rules
- Product, customer and coupon counts are all-time; say so.