-- +goose Up
-- +goose StatementBegin
CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE teams (
    id          BIGSERIAL PRIMARY KEY,
    code        TEXT NOT NULL UNIQUE,
    name        TEXT NOT NULL,
    kind        TEXT NOT NULL DEFAULT 'rescue',
    status      TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available','busy')),
    location    geography(Point,4326),
    last_seen   TIMESTAMPTZ,
    active      BOOLEAN NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_teams_location ON teams USING GIST (location);

CREATE TABLE users (
    id            BIGSERIAL PRIMARY KEY,
    username      TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    full_name     TEXT NOT NULL,
    role          TEXT NOT NULL CHECK (role IN ('dispatcher','team','admin')),
    team_id       BIGINT REFERENCES teams(id),
    active        BOOLEAN NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK ((role = 'team') = (team_id IS NOT NULL))
);

CREATE TABLE incident_types (
    id               BIGSERIAL PRIMARY KEY,
    code             TEXT NOT NULL UNIQUE,
    name             TEXT NOT NULL,
    default_priority SMALLINT NOT NULL DEFAULT 2 CHECK (default_priority BETWEEN 1 AND 3),
    active           BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE incidents (
    id             BIGSERIAL PRIMARY KEY,
    code           TEXT NOT NULL UNIQUE,
    type_id        BIGINT REFERENCES incident_types(id),
    priority       SMALLINT NOT NULL DEFAULT 2 CHECK (priority BETWEEN 1 AND 3),
    status         TEXT NOT NULL DEFAULT 'new'
                   CHECK (status IN ('new','verified','dispatched','in_progress','closed','false_alarm')),
    description    TEXT NOT NULL DEFAULT '',
    reporter_name  TEXT NOT NULL DEFAULT '',
    reporter_phone TEXT NOT NULL DEFAULT '',
    location       geography(Point,4326) NOT NULL,
    accuracy_m     REAL NOT NULL DEFAULT 0,
    client_ip      TEXT NOT NULL DEFAULT '',
    device_id      TEXT NOT NULL DEFAULT '',
    duplicate_of   BIGINT REFERENCES incidents(id),
    stream_active  BOOLEAN NOT NULL DEFAULT FALSE,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    verified_at    TIMESTAMPTZ,
    closed_at      TIMESTAMPTZ
);
CREATE INDEX idx_incidents_location ON incidents USING GIST (location);
CREATE INDEX idx_incidents_status ON incidents (status);
CREATE INDEX idx_incidents_created ON incidents (created_at DESC);

CREATE TABLE assignments (
    id           BIGSERIAL PRIMARY KEY,
    incident_id  BIGINT NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
    team_id      BIGINT NOT NULL REFERENCES teams(id),
    status       TEXT NOT NULL DEFAULT 'assigned'
                 CHECK (status IN ('assigned','accepted','en_route','arrived','working','completed','rejected')),
    note         TEXT NOT NULL DEFAULT '',
    assigned_by  BIGINT REFERENCES users(id),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (incident_id, team_id)
);
CREATE INDEX idx_assignments_team ON assignments (team_id, status);

CREATE TABLE incident_logs (
    id           BIGSERIAL PRIMARY KEY,
    incident_id  BIGINT NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
    actor_type   TEXT NOT NULL CHECK (actor_type IN ('reporter','user','system')),
    actor_name   TEXT NOT NULL DEFAULT '',
    action       TEXT NOT NULL,
    from_status  TEXT NOT NULL DEFAULT '',
    to_status    TEXT NOT NULL DEFAULT '',
    note         TEXT NOT NULL DEFAULT '',
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_logs_incident ON incident_logs (incident_id, created_at);
CREATE INDEX idx_logs_created ON incident_logs (created_at DESC);
-- +goose StatementEnd

-- +goose Down
DROP TABLE IF EXISTS incident_logs;
DROP TABLE IF EXISTS assignments;
DROP TABLE IF EXISTS incidents;
DROP TABLE IF EXISTS incident_types;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS teams;
