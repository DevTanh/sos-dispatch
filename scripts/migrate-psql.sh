#!/bin/sh
# Phương án dự phòng khi không dùng Goose: áp dụng phần "Up" của migration bằng psql.
# Dùng:  DATABASE_URL=postgres://sos:sos@localhost:5432/sos ./scripts/migrate-psql.sh
set -e
: "${DATABASE_URL:?cần đặt DATABASE_URL}"
for f in backend/migrations/*.sql; do
  echo "Áp dụng $f"
  sed '/-- +goose Down/,$d' "$f" | psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q
done
