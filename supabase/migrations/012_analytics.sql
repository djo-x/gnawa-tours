-- In-house audience measurement, built to need no consent banner (CNIL audience-measurement
-- exemption, GDPR, Algerian law 18-07):
--   * no cookie, nothing stored in the visitor's browser;
--   * no IP address and no full user agent stored, ever;
--   * a visitor is a hash of (secret of the day + IP + browser), and the secret of the day is
--     deleted the next day, so nobody, us included, can link a visitor across days or back to an IP;
--   * raw events are deleted after 13 months.

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

CREATE TABLE IF NOT EXISTS analytics_events (
  id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  type         TEXT NOT NULL CHECK (type IN ('pageview', 'click', 'engagement')),
  path         TEXT NOT NULL,
  name         TEXT,       -- click: what was clicked ("whatsapp", "book_nav"...)
  seconds      INT,        -- engagement: time the page was visible
  scroll       SMALLINT,   -- engagement: deepest scroll, 0/25/50/75/100
  referrer     TEXT,       -- domain only
  utm_source   TEXT,
  utm_medium   TEXT,
  utm_campaign TEXT,
  country      TEXT,       -- ISO code, from the host's geo headers
  region       TEXT,
  city         TEXT,
  device       TEXT,       -- mobile / tablet / desktop
  browser      TEXT,
  os           TEXT,
  lang         TEXT,       -- two letters
  visitor      TEXT NOT NULL -- daily anonymous hash, see analytics_track
);

CREATE INDEX IF NOT EXISTS analytics_events_created_at_idx ON analytics_events (created_at);
CREATE INDEX IF NOT EXISTS analytics_events_visitor_idx ON analytics_events (visitor, created_at);

ALTER TABLE analytics_events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Auth can read analytics" ON analytics_events;
CREATE POLICY "Auth can read analytics" ON analytics_events FOR SELECT USING (auth.role() = 'authenticated');
-- No insert policy: visitors write only through analytics_track below.

-- One random secret per day. No policy: unreadable through the API, even by admins.
CREATE TABLE IF NOT EXISTS analytics_salts (
  day  DATE PRIMARY KEY,
  salt BYTEA NOT NULL
);
ALTER TABLE analytics_salts ENABLE ROW LEVEL SECURITY;

-- Records one event. client_key is sha256(IP + user agent + site) computed by the app; it is hashed
-- again here with the secret of the day, then forgotten. The first event of a day also deletes
-- yesterday's secret and events past retention, so no scheduled job is needed.
CREATE OR REPLACE FUNCTION analytics_track(e JSONB, client_key TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  today DATE := (now() AT TIME ZONE 'UTC')::date;
  s BYTEA;
BEGIN
  IF client_key IS NULL OR length(client_key) <> 64 OR coalesce(e->>'type', '') NOT IN ('pageview', 'click', 'engagement') THEN
    RETURN;
  END IF;

  SELECT salt INTO s FROM analytics_salts WHERE day = today;
  IF s IS NULL THEN
    INSERT INTO analytics_salts (day, salt) VALUES (today, gen_random_bytes(32)) ON CONFLICT (day) DO NOTHING;
    SELECT salt INTO s FROM analytics_salts WHERE day = today;
    DELETE FROM analytics_salts WHERE day < today;
    DELETE FROM analytics_events WHERE created_at < now() - INTERVAL '13 months';
  END IF;

  INSERT INTO analytics_events (
    type, path, name, seconds, scroll, referrer, utm_source, utm_medium, utm_campaign,
    country, region, city, device, browser, os, lang, visitor
  ) VALUES (
    e->>'type',
    left(coalesce(nullif(e->>'path', ''), '/'), 200),
    left(nullif(e->>'name', ''), 60),
    CASE WHEN e->>'seconds' IS NOT NULL THEN least(greatest((e->>'seconds')::int, 0), 1800) END,
    CASE WHEN e->>'scroll' IS NOT NULL THEN least(greatest((e->>'scroll')::int, 0), 100) END,
    left(nullif(e->>'referrer', ''), 100),
    left(nullif(e->>'utm_source', ''), 60),
    left(nullif(e->>'utm_medium', ''), 60),
    left(nullif(e->>'utm_campaign', ''), 60),
    left(nullif(e->>'country', ''), 2),
    left(nullif(e->>'region', ''), 10),
    left(nullif(e->>'city', ''), 60),
    left(nullif(e->>'device', ''), 10),
    left(nullif(e->>'browser', ''), 20),
    left(nullif(e->>'os', ''), 20),
    left(nullif(e->>'lang', ''), 2),
    left(encode(digest(s || convert_to(client_key, 'UTF8'), 'sha256'), 'hex'), 20)
  );
END;
$$;

REVOKE ALL ON FUNCTION analytics_track(JSONB, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION analytics_track(JSONB, TEXT) TO anon, authenticated;

-- Everything the admin page shows for one period, in one call. SECURITY INVOKER: the policy above
-- means only a logged-in admin gets numbers back.
CREATE OR REPLACE FUNCTION analytics_summary(start_at TIMESTAMPTZ, end_at TIMESTAMPTZ)
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  WITH ev AS (
    SELECT * FROM analytics_events WHERE created_at >= start_at AND created_at < end_at
  ),
  pv AS (SELECT * FROM ev WHERE type = 'pageview'),
  per_visitor AS (
    SELECT visitor, count(*) FILTER (WHERE type = 'pageview') AS views, coalesce(sum(seconds), 0) AS secs
    FROM ev GROUP BY visitor
  ),
  trip_viewers AS (SELECT DISTINCT visitor FROM pv WHERE path LIKE '/voyages/%'),
  form_starters AS (SELECT DISTINCT visitor FROM ev WHERE type = 'click' AND name = 'booking_start'),
  senders AS (SELECT DISTINCT visitor FROM ev WHERE type = 'click' AND name = 'booking_submit')
  SELECT jsonb_build_object(
    'visitors',  (SELECT count(*) FROM per_visitor WHERE views > 0),
    'pageviews', (SELECT count(*) FROM pv),
    'bounce',    (SELECT round(100.0 * count(*) FILTER (WHERE views = 1) / nullif(count(*) FILTER (WHERE views > 0), 0)) FROM per_visitor),
    'avg_seconds', (SELECT round(avg(secs)) FROM per_visitor WHERE views > 0),
    'days', coalesce((
      SELECT jsonb_agg(jsonb_build_object('day', d, 'visitors', v, 'pageviews', p) ORDER BY d)
      FROM (
        SELECT (created_at AT TIME ZONE 'Africa/Algiers')::date AS d, count(DISTINCT visitor) AS v, count(*) AS p
        FROM pv GROUP BY 1
      ) x
    ), '[]'::jsonb),
    'pages',     coalesce((SELECT jsonb_agg(r) FROM (SELECT path AS label, count(DISTINCT visitor) AS visitors, count(*) AS n FROM pv GROUP BY path ORDER BY 2 DESC, 3 DESC LIMIT 12) r), '[]'::jsonb),
    'referrers', coalesce((SELECT jsonb_agg(r) FROM (SELECT referrer AS label, count(DISTINCT visitor) AS visitors FROM pv WHERE referrer IS NOT NULL GROUP BY referrer ORDER BY 2 DESC LIMIT 10) r), '[]'::jsonb),
    'campaigns', coalesce((SELECT jsonb_agg(r) FROM (SELECT concat_ws(' · ', utm_source, utm_medium, utm_campaign) AS label, count(DISTINCT visitor) AS visitors FROM pv WHERE utm_source IS NOT NULL OR utm_campaign IS NOT NULL GROUP BY 1 ORDER BY 2 DESC LIMIT 10) r), '[]'::jsonb),
    'countries', coalesce((SELECT jsonb_agg(r) FROM (SELECT coalesce(country, '??') AS label, count(DISTINCT visitor) AS visitors FROM pv GROUP BY 1 ORDER BY 2 DESC LIMIT 15) r), '[]'::jsonb),
    'cities',    coalesce((SELECT jsonb_agg(r) FROM (SELECT city || coalesce(' (' || country || ')', '') AS label, count(DISTINCT visitor) AS visitors FROM pv WHERE city IS NOT NULL GROUP BY 1 ORDER BY 2 DESC LIMIT 12) r), '[]'::jsonb),
    'devices',   coalesce((SELECT jsonb_agg(r) FROM (SELECT coalesce(device, 'autre') AS label, count(DISTINCT visitor) AS visitors FROM pv GROUP BY 1 ORDER BY 2 DESC) r), '[]'::jsonb),
    'browsers',  coalesce((SELECT jsonb_agg(r) FROM (SELECT coalesce(browser, 'Autre') AS label, count(DISTINCT visitor) AS visitors FROM pv GROUP BY 1 ORDER BY 2 DESC LIMIT 8) r), '[]'::jsonb),
    'systems',   coalesce((SELECT jsonb_agg(r) FROM (SELECT coalesce(os, 'Autre') AS label, count(DISTINCT visitor) AS visitors FROM pv GROUP BY 1 ORDER BY 2 DESC LIMIT 8) r), '[]'::jsonb),
    'languages', coalesce((SELECT jsonb_agg(r) FROM (SELECT coalesce(lang, '??') AS label, count(DISTINCT visitor) AS visitors FROM pv GROUP BY 1 ORDER BY 2 DESC LIMIT 8) r), '[]'::jsonb),
    'clicks',    coalesce((SELECT jsonb_agg(r) FROM (SELECT name AS label, count(DISTINCT visitor) AS visitors, count(*) AS n FROM ev WHERE type = 'click' AND name IS NOT NULL GROUP BY name ORDER BY 3 DESC LIMIT 15) r), '[]'::jsonb),
    'scroll',    coalesce((SELECT jsonb_agg(r ORDER BY r.label) FROM (SELECT scroll AS label, count(*) AS n FROM ev WHERE type = 'engagement' AND scroll IS NOT NULL GROUP BY scroll) r), '[]'::jsonb),
    'funnel', jsonb_build_object(
      'visitors',   (SELECT count(*) FROM per_visitor WHERE views > 0),
      'trip_views', (SELECT count(*) FROM trip_viewers),
      'form_start', (SELECT count(*) FROM form_starters),
      'submitted',  (SELECT count(*) FROM senders)
    )
  );
$$;

REVOKE ALL ON FUNCTION analytics_summary(TIMESTAMPTZ, TIMESTAMPTZ) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION analytics_summary(TIMESTAMPTZ, TIMESTAMPTZ) TO authenticated;
