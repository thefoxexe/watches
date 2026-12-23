#!/bin/sh
# Teste les migrations et les règles d'accès sur un PostgreSQL local (base jetable « dixdix_rls »).
set -e; cd "$(dirname "$0")/.."
P="${PSQL:-psql} -v ON_ERROR_STOP=1 -q"
$P -d postgres -c 'drop database if exists dixdix_rls' -c 'create database dixdix_rls'
cat tests/stub.sql migrations/*.sql tests/rls.sql | $P -d dixdix_rls >/dev/null
echo 'Règles d’accès : OK'
