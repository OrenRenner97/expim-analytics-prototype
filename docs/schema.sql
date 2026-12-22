-- GENERATED from Alembic migrations (PostgreSQL): make schema. Do not edit by hand.
BEGIN;

CREATE TABLE alembic_version (
    version_num VARCHAR(32) NOT NULL, 
    CONSTRAINT alembic_version_pkc PRIMARY KEY (version_num)
);

-- Running upgrade  -> 0001

CREATE TABLE products (
    id SERIAL NOT NULL, 
    sku VARCHAR(64) NOT NULL, 
    name VARCHAR(255) NOT NULL, 
    PRIMARY KEY (id), 
    UNIQUE (sku)
);

CREATE TABLE marketplaces (
    id SERIAL NOT NULL, 
    code VARCHAR(16) NOT NULL, 
    name VARCHAR(64) NOT NULL, 
    PRIMARY KEY (id), 
    UNIQUE (code)
);

CREATE TABLE product_marketplace_ids (
    marketplace_id INTEGER NOT NULL, 
    external_id VARCHAR(64) NOT NULL, 
    product_id INTEGER NOT NULL, 
    PRIMARY KEY (marketplace_id, external_id), 
    FOREIGN KEY(marketplace_id) REFERENCES marketplaces (id), 
    FOREIGN KEY(product_id) REFERENCES products (id)
);

CREATE INDEX ix_product_marketplace_ids_product_id ON product_marketplace_ids (product_id);

INSERT INTO alembic_version (version_num) VALUES ('0001') RETURNING alembic_version.version_num;

-- Running upgrade 0001 -> 0002

INSERT INTO marketplaces (code, name) VALUES ('ozon', 'Ozon');

INSERT INTO marketplaces (code, name) VALUES ('wb', 'Wildberries');

UPDATE alembic_version SET version_num='0002' WHERE alembic_version.version_num = '0001';

-- Running upgrade 0002 -> 0003

CREATE TABLE purchases (
    id SERIAL NOT NULL, 
    product_id INTEGER NOT NULL, 
    date DATE NOT NULL, 
    qty INTEGER NOT NULL, 
    unit_cost BIGINT NOT NULL, 
    supplier VARCHAR(255), 
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
    PRIMARY KEY (id), 
    CONSTRAINT ck_purchases_qty_positive CHECK (qty > 0), 
    CONSTRAINT ck_purchases_cost_non_negative CHECK (unit_cost >= 0), 
    FOREIGN KEY(product_id) REFERENCES products (id)
);

CREATE INDEX ix_purchases_product_date ON purchases (product_id, date, id);

UPDATE alembic_version SET version_num='0003' WHERE alembic_version.version_num = '0002';

-- Running upgrade 0003 -> 0004

CREATE TABLE sales (
    id SERIAL NOT NULL, 
    marketplace_id INTEGER NOT NULL, 
    product_id INTEGER NOT NULL, 
    date DATE NOT NULL, 
    qty INTEGER NOT NULL, 
    unit_price BIGINT NOT NULL, 
    external_id VARCHAR(64), 
    source VARCHAR(16) DEFAULT 'manual' NOT NULL, 
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
    PRIMARY KEY (id), 
    CONSTRAINT ck_sales_qty_positive CHECK (qty > 0), 
    CONSTRAINT ck_sales_price_non_negative CHECK (unit_price >= 0), 
    CONSTRAINT uq_sales_marketplace_external UNIQUE (marketplace_id, external_id), 
    FOREIGN KEY(marketplace_id) REFERENCES marketplaces (id), 
    FOREIGN KEY(product_id) REFERENCES products (id)
);

CREATE INDEX ix_sales_date ON sales (date);

CREATE INDEX ix_sales_product_date ON sales (product_id, date);

CREATE TABLE returns (
    id SERIAL NOT NULL, 
    sale_id INTEGER NOT NULL, 
    date DATE NOT NULL, 
    qty INTEGER NOT NULL, 
    external_id VARCHAR(64), 
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
    PRIMARY KEY (id), 
    CONSTRAINT ck_returns_qty_positive CHECK (qty > 0), 
    FOREIGN KEY(sale_id) REFERENCES sales (id) ON DELETE CASCADE
);

CREATE INDEX ix_returns_sale_id ON returns (sale_id);

CREATE TABLE expenses (
    id SERIAL NOT NULL, 
    sale_id INTEGER, 
    marketplace_id INTEGER NOT NULL, 
    product_id INTEGER, 
    date DATE NOT NULL, 
    type VARCHAR(16) NOT NULL, 
    amount BIGINT NOT NULL, 
    external_id VARCHAR(64), 
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
    PRIMARY KEY (id), 
    CONSTRAINT ck_expenses_type CHECK (type IN ('commission','logistics','ads','storage','other')), 
    CONSTRAINT uq_expenses_marketplace_external UNIQUE (marketplace_id, external_id), 
    FOREIGN KEY(sale_id) REFERENCES sales (id) ON DELETE CASCADE, 
    FOREIGN KEY(marketplace_id) REFERENCES marketplaces (id), 
    FOREIGN KEY(product_id) REFERENCES products (id)
);

CREATE INDEX ix_expenses_sale_id ON expenses (sale_id);

UPDATE alembic_version SET version_num='0004' WHERE alembic_version.version_num = '0003';

-- Running upgrade 0004 -> 0005

CREATE TABLE fifo_allocations (
    id SERIAL NOT NULL, 
    sale_id INTEGER NOT NULL, 
    purchase_id INTEGER NOT NULL, 
    qty INTEGER NOT NULL, 
    unit_cost BIGINT NOT NULL, 
    PRIMARY KEY (id), 
    CONSTRAINT ck_alloc_qty_positive CHECK (qty > 0), 
    FOREIGN KEY(sale_id) REFERENCES sales (id) ON DELETE CASCADE, 
    FOREIGN KEY(purchase_id) REFERENCES purchases (id) ON DELETE CASCADE
);

CREATE INDEX ix_fifo_allocations_sale_id ON fifo_allocations (sale_id);

CREATE INDEX ix_fifo_allocations_purchase_id ON fifo_allocations (purchase_id);

UPDATE alembic_version SET version_num='0005' WHERE alembic_version.version_num = '0004';

-- Running upgrade 0005 -> 0006

CREATE TABLE raw_api_events (
    id SERIAL NOT NULL, 
    marketplace_id INTEGER NOT NULL, 
    endpoint VARCHAR(128) NOT NULL, 
    external_id VARCHAR(64) NOT NULL, 
    payload_hash VARCHAR(64) NOT NULL, 
    payload JSONB NOT NULL, 
    received_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
    PRIMARY KEY (id), 
    CONSTRAINT uq_raw_event_version UNIQUE (marketplace_id, endpoint, external_id, payload_hash), 
    FOREIGN KEY(marketplace_id) REFERENCES marketplaces (id)
);

UPDATE alembic_version SET version_num='0006' WHERE alembic_version.version_num = '0005';

COMMIT;

