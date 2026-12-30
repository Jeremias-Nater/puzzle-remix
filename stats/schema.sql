-- The database "puzzle-remix-stats" (Cloudflare D1, EU). Safe to run again.
-- env: live (players) or dev. A report is one written row whatever its size, so nothing here may get an index.
CREATE TABLE IF NOT EXISTS reports (id INTEGER PRIMARY KEY, at INTEGER NOT NULL, env TEXT NOT NULL, body TEXT NOT NULL); -- waiting to be summed up, about an hour. body: [[day, game, key, ...numbers]], see ../report.js
CREATE TABLE IF NOT EXISTS sums (env TEXT NOT NULL, day INTEGER NOT NULL, game TEXT NOT NULL, data TEXT NOT NULL, PRIMARY KEY (env, day, game)) WITHOUT ROWID; -- data: [[key, ten numbers]]
CREATE TABLE IF NOT EXISTS seen (hour INTEGER PRIMARY KEY, ids TEXT NOT NULL); -- ids of reports that are summed up already, by the hour they were made: a phone that never got its answer sends again
CREATE TABLE IF NOT EXISTS pace (one INTEGER PRIMARY KEY CHECK (one = 1), next INTEGER NOT NULL, used INTEGER NOT NULL, day INTEGER NOT NULL, full INTEGER NOT NULL, at INTEGER NOT NULL); -- next: seconds until a phone's next report. used: reports on this UTC day
CREATE TABLE IF NOT EXISTS door (one INTEGER PRIMARY KEY CHECK (one = 1), key TEXT NOT NULL); -- the developer's key, scrambled (SHA-256). Empty: the link with the secret SETUP makes a new one, once. Lost it? DELETE FROM door, set a new SETUP
-- what players wrote (../wishes.js). w: the window, n: levels won. letters: how many came on a UTC day, for the limit
CREATE TABLE IF NOT EXISTS messages (id INTEGER PRIMARY KEY, at INTEGER NOT NULL, env TEXT NOT NULL, w INTEGER NOT NULL, text TEXT NOT NULL, de INTEGER NOT NULL, n INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS letters (day INTEGER PRIMARY KEY, n INTEGER NOT NULL);
-- notifications (push.js). n: players new on the live game since the start, told: how many of them were told, sent: when. keys: the Worker's own key pair
CREATE TABLE IF NOT EXISTS news (one INTEGER PRIMARY KEY CHECK (one = 1), n INTEGER NOT NULL, told INTEGER NOT NULL, sent INTEGER NOT NULL, keys TEXT);
CREATE TABLE IF NOT EXISTS devices (endpoint TEXT PRIMARY KEY, p256dh TEXT NOT NULL, auth TEXT NOT NULL) WITHOUT ROWID; -- the developer's, not players'
INSERT OR IGNORE INTO news VALUES (1, 0, 0, 0, NULL);
INSERT OR IGNORE INTO pace VALUES (1, 60, 0, 0, 0, 0);
DROP VIEW IF EXISTS cells; DROP VIEW IF EXISTS fresh; DROP VIEW IF EXISTS kept;
CREATE VIEW fresh AS SELECT r.env, c.value->>0 AS day, c.value->>1 AS game, c.value->>2 AS k, c.value->>3 AS v0, c.value->>4 AS v1, c.value->>5 AS v2, c.value->>6 AS v3, c.value->>7 AS v4, c.value->>8 AS v5, c.value->>9 AS v6, c.value->>10 AS v7, c.value->>11 AS v8, c.value->>12 AS v9 FROM reports r, json_each(r.body) c;
CREATE VIEW kept AS SELECT s.env, s.day, s.game, c.value->>0 AS k, c.value->>1 AS v0, c.value->>2 AS v1, c.value->>3 AS v2, c.value->>4 AS v3, c.value->>5 AS v4, c.value->>6 AS v5, c.value->>7 AS v6, c.value->>8 AS v7, c.value->>9 AS v8, c.value->>10 AS v9 FROM sums s, json_each(s.data) c;
