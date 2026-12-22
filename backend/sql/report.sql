-- All amounts in kopecks. Filter after FIFO replay. Each join contributes one row per sale.
WITH costs AS (
    SELECT sale_id, SUM(qty * unit_cost)::bigint AS cogs
    FROM fifo_allocations GROUP BY sale_id
), fees AS (
    SELECT sale_id,
           SUM(CASE WHEN type='commission' THEN amount ELSE 0 END)::bigint AS commission,
           SUM(CASE WHEN type='logistics' THEN amount ELSE 0 END)::bigint AS logistics,
           SUM(CASE WHEN type='ads' THEN amount ELSE 0 END)::bigint AS ads,
           SUM(amount)::bigint AS expenses_total
    FROM expenses GROUP BY sale_id
), totals AS (
    SELECT CASE WHEN CAST(:mode AS text)='sale' THEN s.id END AS id,
           CASE WHEN CAST(:mode AS text)='sale' THEN s.date END AS date,
           CASE WHEN CAST(:mode AS text)='sale' THEN s.unit_price END AS unit_price,
           CASE WHEN CAST(:mode AS text) IN ('sale','product','product_marketplace') THEN s.product_id END AS pid,
           CASE WHEN CAST(:mode AS text) IN ('sale','marketplace','product_marketplace') THEN s.marketplace_id END AS mid,
           COUNT(*) AS sales_count, SUM(s.qty) AS qty,
           SUM(s.qty*s.unit_price)::bigint AS revenue, SUM(c.cogs)::bigint AS cogs,
           COALESCE(SUM(f.commission),0)::bigint AS commission,
           COALESCE(SUM(f.logistics),0)::bigint AS logistics,
           COALESCE(SUM(f.ads),0)::bigint AS ads,
           COALESCE(SUM(f.expenses_total),0)::bigint AS expenses_total
    FROM sales s JOIN costs c ON c.sale_id=s.id
    LEFT JOIN fees f ON f.sale_id=s.id
    WHERE (CAST(:start AS date) IS NULL OR s.date>=CAST(:start AS date))
      AND (CAST(:end AS date) IS NULL OR s.date<=CAST(:end AS date))
      AND (CAST(:sale AS integer) IS NULL OR s.id=CAST(:sale AS integer))
    GROUP BY 1,2,3,4,5
), results AS (
    SELECT *, revenue-cogs-expenses_total AS profit FROM totals
)
SELECT r.*, p.name AS product_name, m.code AS marketplace_code, m.name AS marketplace_name,
       ROUND(100.0 * profit / NULLIF(revenue,0), 2) AS margin_pct
FROM results r
LEFT JOIN products p ON p.id=r.pid
LEFT JOIN marketplaces m ON m.id=r.mid
ORDER BY r.date,r.id,r.pid,r.mid;
