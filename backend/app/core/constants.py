"""Named constants (no magic numbers)."""

KOPECKS_PER_RUBLE = 100
PERCENT = 100
MARGIN_DECIMALS = 2
API_PREFIX = "/api/v1"
FIFO_REBUILD_LOCK_ID = 7_001_001
"""pg_advisory_xact_lock key: serializes concurrent writes that trigger a full FIFO replay."""
