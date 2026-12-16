#!/bin/bash
# Chạy toàn bộ hệ thống cục bộ và kiểm thử đầu-cuối (một lệnh duy nhất)
set -u
cd "$(dirname "$0")/.."
(cd backend && go build -o /tmp/sos-server ./cmd/server && go build -o /tmp/simteams ./cmd/simteams) || exit 1
(cd frontend && npm run build >/dev/null) || exit 1
pg_ctlcluster 16 main start 2>/dev/null; sleep 1
PGPASSWORD=sos psql -h localhost -U sos sos -q -c "TRUNCATE incident_logs, assignments, incidents, users, teams, incident_types RESTART IDENTITY CASCADE;" >/dev/null
(cd /opt/mtx && MTX_AUTHHTTPADDRESS=http://127.0.0.1:8080/internal/media/auth ./mediamtx $PWD/deploy/mediamtx.yml >/tmp/mtx.log 2>&1 &)
(DATABASE_URL="postgres://sos:sos@localhost:5432/sos?sslmode=disable" SEED_DEMO=true JWT_SECRET=testsecret /tmp/sos-server >/tmp/backend.log 2>&1 &)
(cd frontend && npx vite preview --port 4173 >/tmp/preview.log 2>&1 &)
sleep 4
(/tmp/simteams -api http://localhost:8080 -n 3 -every 3s >/tmp/sim.log 2>&1 &)
sleep 5
python3 e2e/e2e.py; RC=$?
pkill simteams; pkill mediamtx; pkill sos-server; pkill -f "vite preview"
echo "--- backend log (cuối):"; tail -5 /tmp/backend.log
exit $RC
