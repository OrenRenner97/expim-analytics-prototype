from concurrent.futures import ThreadPoolExecutor
from threading import Barrier

import pytest
from fastapi.testclient import TestClient

API = "/api/v1"
SALE = {"product_id": 1, "qty": 1, "date": "2026-12-10", "marketplace_code": "wb", "unit_price": "1400.35"}


def test_seed_summary_matches_reference(client: TestClient) -> None:
    assert client.get(API + "/summary").json() == {
        "revenue": 6900,
        "cogs": 4000,
        "profit": 1610,
        "margin_pct": 23.33,
        "sales_count": 3,
        "expenses": {"commission": 690, "logistics": 270, "ads": 330, "total": 1290},
        "stock_value": 2800,
        "stock_qty": 4,
        "period": {"from": None, "to": None},
    }
    assert [s["cogs"] for s in client.get(API + "/sales").json()] == [1800, 1000, 1200]
    detail = client.get(API + "/sales/1").json()
    assert [a["amount"] for a in detail["allocations"]] == [800, 1000]
    assert sum(e["amount"] for e in detail["expense_items"]) == 550
    assert [p["value"] for p in client.get(API + "/stock").json()] == [1000, 1800]


@pytest.mark.parametrize(
    ("group", "profits"),
    [("product", [850, 760]), ("marketplace", [1410, 200]), ("product_marketplace", [650, 200, 760])],
)
def test_report_grouping_preserves_profit(client: TestClient, group: str, profits: list[int]) -> None:
    rows = client.get(API + "/report", params={"group": group}).json()
    assert [r["profit"] for r in rows] == profits
    assert sum(r["expenses_total"] for r in rows) == 1290


@pytest.mark.parametrize(("qty", "day"), [(2, "2026-12-10"), (1, "2026-11-30"), (2, "2026-12-04")])
def test_sale_shortage_rolls_back_history(client: TestClient, qty: int, day: str) -> None:
    paths = ["/summary", "/stock", "/sales", "/sales/1"]
    before = [client.get(API + p).json() for p in paths]
    response = client.post(API + "/sales", json=dict(SALE, qty=qty, date=day, commission=100))
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "INSUFFICIENT_STOCK"
    assert before == [client.get(API + p).json() for p in paths]


def test_purchase_backdated_rebuilds_fifo(client: TestClient) -> None:
    response = client.post(API + "/purchases", json={"product_id": 1, "date": "2026-11-30", "qty": 2, "unit_cost": 500})
    assert response.status_code == 201
    assert response.json()["remaining_qty"] == 0
    assert client.get(API + "/summary").json()["cogs"] == 3000
    assert client.get(API + "/summary").json()["stock_value"] == 4800
    assert client.delete(API + "/purchases/4").status_code == 409
    assert client.post(API + "/demo/reset").is_success
    assert client.get(API + "/summary").json()["cogs"] == 4000


def test_period_inclusive_uses_cumulative_inventory(client: TestClient) -> None:
    query = "?from=2026-12-06&to=2026-12-06"
    summary = client.get(API + "/summary" + query).json()
    assert (summary["profit"], summary["cogs"], summary["stock_value"]) == (200, 1000, 4000)
    assert client.get(API + "/purchases" + query).json() == []
    assert client.get(API + "/summary?to=2026-12-01").json()["margin_pct"] is None
    assert client.get(API + "/summary?from=2026-12-07&to=2026-12-01").status_code == 422


def test_sale_kopecks_delete_restores_inventory(client: TestClient) -> None:
    response = client.post(API + "/sales", json=dict(SALE, ads="0.36"))
    assert response.status_code == 201
    assert response.json()["profit"] == 399.99
    assert client.delete(API + "/sales/4").status_code == 204
    assert client.get(API + "/sales/4").status_code == 404
    assert client.get(API + "/summary").json()["stock_value"] == 2800


def test_endpoints_invalid_requests_have_error_codes(client: TestClient) -> None:
    assert client.get("/health").is_success and client.get("/ready").is_success
    assert client.get("/openapi.json").is_success
    assert client.post(API + "/sales", json=dict(SALE, product_id=999)).status_code == 404
    response = client.post(API + "/sales", json=dict(SALE, qty=0, ads=-1))
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "VALIDATION_ERROR"


def test_competing_sales_last_unit_only_one_commits(client: TestClient) -> None:
    """Both requests compete for the single remaining unit of product A."""
    barrier = Barrier(2)

    def submit() -> int:
        barrier.wait(timeout=10)
        return client.post(API + "/sales", json=SALE).status_code

    with ThreadPoolExecutor(max_workers=2) as pool:
        requests = [pool.submit(submit) for _ in range(2)]
        assert sorted(req.result(timeout=20) for req in requests) == [201, 422]
    assert client.get(API + "/stock").json()[0]["qty"] == 0
    assert client.get(API + "/summary").json()["sales_count"] == 4


def test_validation_lists_all_fields_and_localizes_shortage(client: TestClient) -> None:
    """Return field-level errors and stock counts without a transient sale ID."""
    invalid = client.post(API + "/sales", json=dict(SALE, qty=-1, ads=-2))
    assert {d["field"] for d in invalid.json()["error"]["details"]} == {"qty", "ads"}
    shortage = client.post(API + "/sales", json=dict(SALE, product_id=2, qty=10))
    assert shortage.json()["error"]["message"] == (
        "Недостаточно товара «Товар Б» на 10.12.2026: нужно 10 шт., доступно 3 шт."
    )


def test_catalog_uses_marketplace_codes_and_external_ids(client: TestClient) -> None:
    """Verify both external SKU mappings and channels from the reference migration."""
    assert {r["code"] for r in client.get(API + "/marketplaces").json()} == {"ozon", "wb"}
    assert [r["external_ids"] for r in client.get(API + "/products").json()] == [
        {"ozon": "OZ-A", "wb": "101"},
        {"ozon": "OZ-B", "wb": "102"},
    ]


@pytest.mark.parametrize("request_id", ["nginx-ABC-123", "a" * 64])
def test_request_id_valid_header_returned(client: TestClient, request_id: str) -> None:
    """Keep the upstream request identifier for cross-service tracing."""
    response = client.get("/health", headers={"X-Request-ID": request_id})
    assert response.headers["X-Request-ID"] == request_id


@pytest.mark.parametrize("request_id", [None, "", "bad_id", "a" * 65])
def test_request_id_missing_or_invalid_generates_uuid(client: TestClient, request_id: str | None) -> None:
    """Generate a fresh identifier when the upstream header cannot be used."""
    from uuid import UUID

    headers = {} if request_id is None else {"X-Request-ID": request_id}
    response = client.get("/health", headers=headers)
    assert UUID(response.headers["X-Request-ID"]).version == 4
