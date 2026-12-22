-- Sector 09 initial schema
-- Scope: curated creative collective + events + ticket orders and tickets.
-- This migration does not create login credentials or payment-card storage.

-- -----------------------------------------------------------------------------
-- 1. Creative departments
-- Departments are seeded from the existing Eleventy departments.json file.
-- Deactivate departments with is_active = 0 rather than deleting used departments.
-- -----------------------------------------------------------------------------
CREATE TABLE departments (
  slug TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- -----------------------------------------------------------------------------
-- 2. Curated creative collective members
-- These are selected Sector 09 creatives, not general audience accounts.
-- Private login/contact credentials are intentionally not stored here.
-- -----------------------------------------------------------------------------
CREATE TABLE members (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  public_role TEXT NOT NULL DEFAULT '',
  bio TEXT NOT NULL DEFAULT '',
  portrait_url TEXT,
  portrait_alt TEXT,
  location TEXT,
  website_url TEXT,
  instagram_url TEXT,
  vimeo_url TEXT,
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('invited', 'active', 'inactive', 'archived')),
  is_public INTEGER NOT NULL DEFAULT 1 CHECK (is_public IN (0, 1)),
  sort_order INTEGER NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE member_departments (
  member_id TEXT NOT NULL,
  department_slug TEXT NOT NULL,
  department_role TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (member_id, department_slug),
  FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE,
  FOREIGN KEY (department_slug) REFERENCES departments(slug) ON DELETE RESTRICT
);

CREATE TABLE member_credits (
  id TEXT PRIMARY KEY,
  member_id TEXT NOT NULL,
  project_slug TEXT,
  project_title TEXT NOT NULL,
  credit_role TEXT NOT NULL,
  project_year INTEGER CHECK (project_year IS NULL OR project_year BETWEEN 1888 AND 2100),
  project_url TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  is_public INTEGER NOT NULL DEFAULT 1 CHECK (is_public IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE
);

-- -----------------------------------------------------------------------------
-- 3. Events and ticket categories
-- Store event times as ISO-8601 strings and retain the event's IANA time zone.
-- -----------------------------------------------------------------------------
CREATE TABLE events (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  event_type TEXT NOT NULL DEFAULT 'screening'
    CHECK (event_type IN ('screening', 'premiere', 'workshop', 'community', 'other')),
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'published', 'cancelled', 'completed')),
  venue_name TEXT,
  venue_address TEXT,
  venue_city TEXT,
  venue_region TEXT,
  venue_postal_code TEXT,
  venue_country TEXT NOT NULL DEFAULT 'US',
  starts_at TEXT NOT NULL,
  ends_at TEXT NOT NULL,
  timezone TEXT NOT NULL DEFAULT 'America/Los_Angeles',
  poster_url TEXT,
  published_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE ticket_types (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  price_minor INTEGER NOT NULL DEFAULT 0 CHECK (price_minor >= 0),
  currency TEXT NOT NULL DEFAULT 'USD' CHECK (length(currency) = 3),
  quantity_total INTEGER CHECK (quantity_total IS NULL OR quantity_total >= 0),
  max_per_order INTEGER NOT NULL DEFAULT 10 CHECK (max_per_order > 0),
  sales_start_at TEXT,
  sales_end_at TEXT,
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'paused', 'hidden')),
  sort_order INTEGER NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (event_id, name),
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE RESTRICT
);

-- -----------------------------------------------------------------------------
-- 4. Orders and individual tickets
-- Never store card numbers, security codes, or payment-provider secrets here.
-- QR codes will contain a random token; the Worker should store only its hash.
-- -----------------------------------------------------------------------------
CREATE TABLE orders (
  id TEXT PRIMARY KEY,
  order_number TEXT NOT NULL UNIQUE,
  event_id TEXT NOT NULL,
  buyer_name TEXT NOT NULL,
  buyer_email TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'paid', 'cancelled', 'refunded', 'failed')),
  currency TEXT NOT NULL DEFAULT 'USD' CHECK (length(currency) = 3),
  subtotal_minor INTEGER NOT NULL DEFAULT 0 CHECK (subtotal_minor >= 0),
  total_minor INTEGER NOT NULL DEFAULT 0 CHECK (total_minor >= 0),
  payment_provider TEXT,
  payment_reference TEXT,
  idempotency_key TEXT UNIQUE,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  paid_at TEXT,
  cancelled_at TEXT,
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE RESTRICT
);

CREATE TABLE order_items (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  ticket_type_id TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price_minor INTEGER NOT NULL CHECK (unit_price_minor >= 0),
  line_total_minor INTEGER NOT NULL CHECK (line_total_minor >= 0),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (order_id, ticket_type_id),
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (ticket_type_id) REFERENCES ticket_types(id) ON DELETE RESTRICT
);

CREATE TABLE tickets (
  id TEXT PRIMARY KEY,
  ticket_number TEXT NOT NULL UNIQUE,
  order_id TEXT NOT NULL,
  event_id TEXT NOT NULL,
  ticket_type_id TEXT NOT NULL,
  attendee_name TEXT,
  attendee_email TEXT,
  status TEXT NOT NULL DEFAULT 'issued'
    CHECK (status IN ('issued', 'redeemed', 'cancelled', 'refunded')),
  qr_token_hash TEXT NOT NULL UNIQUE,
  issued_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  redeemed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE RESTRICT,
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE RESTRICT,
  FOREIGN KEY (ticket_type_id) REFERENCES ticket_types(id) ON DELETE RESTRICT
);

-- -----------------------------------------------------------------------------
-- 5. Indexes for common lookup and administration screens
-- -----------------------------------------------------------------------------
CREATE INDEX idx_members_status_public_order
  ON members(status, is_public, sort_order);

CREATE INDEX idx_member_departments_department
  ON member_departments(department_slug, sort_order);

CREATE INDEX idx_member_credits_member_order
  ON member_credits(member_id, sort_order);

CREATE INDEX idx_events_status_start
  ON events(status, starts_at);

CREATE INDEX idx_ticket_types_event_status
  ON ticket_types(event_id, status, sort_order);

CREATE INDEX idx_orders_event_status_created
  ON orders(event_id, status, created_at);

CREATE INDEX idx_orders_buyer_email
  ON orders(buyer_email);

CREATE INDEX idx_order_items_order
  ON order_items(order_id);

CREATE INDEX idx_tickets_event_status
  ON tickets(event_id, status);

CREATE INDEX idx_tickets_order
  ON tickets(order_id);

-- -----------------------------------------------------------------------------
-- 6. Seed the ten departments already present in src/_data/departments.json
-- -----------------------------------------------------------------------------
INSERT INTO departments (slug, name, description, sort_order) VALUES
  ('direction', 'Direction', 'Creative leadership, performance, tone and the overall vision guiding a production.', 1),
  ('production', 'Production', 'Producing, executive production, coordination and the development and realization of each production.', 2),
  ('cinematography', 'Cinematography', 'Image-making, camera movement, lighting and the visual language of a film.', 3),
  ('performance', 'Performance', 'Acting, on-camera performance, character work and the interpretation of stories through performance.', 4),
  ('production-design', 'Production Design', 'The physical world of a story: locations, objects, environments and visual detail.', 5),
  ('sound', 'Sound', 'Production sound, sound design, dialogue, atmosphere and the sonic character of a film.', 6),
  ('editing', 'Editing', 'Structure, rhythm, pacing and the assembly of images and sound into a finished work.', 7),
  ('writing', 'Writing', 'Story development, screenwriting, research and the construction of a film''s ideas.', 8),
  ('photography', 'Photography', 'Still imagery, unit photography, portraiture and visual documentation.', 9),
  ('color-finishing', 'Color & Finishing', 'Color grading, finishing and the final visual consistency of a production.', 10);
