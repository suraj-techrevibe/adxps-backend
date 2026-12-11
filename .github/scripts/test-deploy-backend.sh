#!/usr/bin/env bash
set -euo pipefail

scripts="$(cd "$(dirname "$0")" && pwd -P)"
temp="$(mktemp -d)"
temp="$(cd "$temp" && pwd -P)"
trap 'rm -rf -- "$temp"' EXIT
export BACKEND_DEPLOY_ROOT="$temp/backend"
export MOCK_STATE="$temp/pm2.json"
export PATH="$temp/bin:$PATH"
mkdir -p "$BACKEND_DEPLOY_ROOT/dist" "$temp/bin" "$temp/artifact/dist" "$temp/artifact/node_modules" "$temp/artifact/runtime"
printf 'PORT="8181"\n' > "$BACKEND_DEPLOY_ROOT/.env"
touch "$temp/artifact/dist/index.js" "$temp/artifact/dist/worker.js"
cp -R "$(node -p 'require("node:path").dirname(require.resolve("dotenv/package.json"))')" "$temp/artifact/node_modules/dotenv"
cp "$scripts/../../ecosystem.config.json" "$BACKEND_DEPLOY_ROOT/"
cp "$BACKEND_DEPLOY_ROOT/ecosystem.config.json" "$temp/artifact/"
printf '#!/bin/sh\nexec "%s" "$@"\n' "$(node -p 'process.execPath')" > "$temp/artifact/runtime/node"
chmod +x "$temp/artifact/runtime/node"
node -p '[process.platform, process.arch, process.versions.node].join(" ")' > "$temp/artifact/runtime.txt"

cat > "$temp/bin/pm2" <<'MOCK'
#!/usr/bin/env node
const fs = require("node:fs");
const [action, name, only, names] = process.argv.slice(2);
const file = process.env.MOCK_STATE;
let apps = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : [];
if (action === "describe") process.exit(apps.some((app) => app.name === name) ? 0 : 1);
if (action === "jlist") { console.log(JSON.stringify(apps)); process.exit(0); }
if (action === "start" && only === "--only") {
  const config = JSON.parse(fs.readFileSync(name, "utf8"));
  apps = names.split(",").map((name) => ({
    name,
    pm2_env: {
      status: "online",
      pm_cwd: process.cwd(),
      exec_interpreter: config.apps.find((app) => app.name === name).interpreter,
      exec_mode: config.apps.find((app) => app.name === name).exec_mode,
    },
  }));
} else if (action === "delete") {
  apps = apps.filter((app) => app.name !== name);
} else if (action !== "save") {
  process.exit(1);
}
fs.writeFileSync(file, JSON.stringify(apps));
MOCK

cat > "$temp/bin/curl" <<'MOCK'
#!/usr/bin/env node
const fs = require("node:fs");
const args = process.argv.slice(2);
if (args.at(-1) !== "http://127.0.0.1:" + (process.env.MOCK_HEALTH_PORT || "8080") + "/v1/health") process.exit(7);
const apps = JSON.parse(fs.readFileSync(process.env.MOCK_STATE));
const api = apps.find(({ name }) => name === "adxps-api");
const unhealthy = !api || fs.existsSync(api.pm2_env.pm_cwd + "/unhealthy");
process.stdout.write(unhealthy ? "503" : "200");
fs.writeFileSync(args[args.indexOf("--output") + 1], JSON.stringify({
  checks: { mongo: "up", redis: unhealthy ? "down" : "up" },
}));
MOCK

printf '#!/bin/sh\nexit 0\n' > "$temp/bin/sleep"
# Use the Linux tools in CI. Provide local stand-ins for the two GNU commands
# that differ on macOS, where the test still covers activation and rollback.
if [[ "$(uname -s)" == Darwin ]]; then
  printf '#!/bin/sh\nexit 0\n' > "$temp/bin/flock"
  printf '#!/usr/bin/env node\nrequire("node:fs").renameSync(process.argv[4], process.argv[5]);\n' > "$temp/bin/mv"
fi
chmod +x "$temp/bin/"*

prepare() {
  local id="$1"
  local incoming="$BACKEND_DEPLOY_ROOT/.deploy/incoming/$id"
  mkdir -p "$incoming"
  tar -czf "$incoming/backend-release.tar.gz" -C "$temp/artifact" .
}

first="$(printf '%040d' 1)-1-1"
failed_first="$(printf '%040d' 1)-1-0"
second="$(printf '%040d' 2)-2-1"
stale="$(printf '%040d' 3)-1-2"
third="$(printf '%040d' 4)-3-1"
wrong_platform="$(printf '%040d' 5)-4-1"
deploy="$BACKEND_DEPLOY_ROOT/.deploy"

(cd "$BACKEND_DEPLOY_ROOT" && pm2 start ecosystem.config.json --only adxps-api)
touch "$temp/artifact/unhealthy"
prepare "$failed_first"
if bash "$scripts/deploy-backend.sh" "$failed_first" 8080; then
  echo "Expected first deployment failure and rollback to the legacy checkout" >&2
  exit 1
fi
[[ ! -e "$deploy/current" && ! -e "$deploy/releases/$failed_first" ]]
pm2 describe adxps-api
if pm2 describe adxps-worker; then
  echo "Rollback should only start the previously registered processes" >&2
  exit 1
fi
rm "$temp/artifact/unhealthy"

prepare "$first"
MOCK_HEALTH_PORT=8181 bash "$scripts/deploy-backend.sh" "$first"
[[ "$(readlink "$deploy/current")" == "$deploy/releases/$first" ]]
[[ "$(readlink "$deploy/previous")" == "$BACKEND_DEPLOY_ROOT" ]]

touch "$temp/artifact/unhealthy"
prepare "$second"
if failed_release_log="$(bash "$scripts/deploy-backend.sh" "$second" 8080 2>&1)"; then
  echo "Expected deployment failure and rollback" >&2
  exit 1
fi
[[ "$failed_release_log" == *"HTTP 503"* && "$failed_release_log" == *"redis: down"* ]]
[[ "$(readlink "$deploy/current")" == "$deploy/releases/$first" ]]
[[ ! -e "$deploy/releases/$second" ]]
pm2 jlist | node -e '
  const assert = require("node:assert/strict");
  const apps = JSON.parse(require("node:fs").readFileSync(0, "utf8"));
  assert.deepEqual(apps.map((app) => app.name), ["adxps-api", "adxps-worker"]);
  assert.ok(apps.every((app) => app.pm2_env.pm_cwd === process.argv[1]));
  assert.ok(apps.every((app) => app.pm2_env.exec_interpreter === process.argv[1] + "/runtime/node"));
  assert.ok(apps.every((app) => app.pm2_env.exec_mode === "fork"));
' "$deploy/releases/$first"

rm "$temp/artifact/unhealthy"
prepare "$third"
bash "$scripts/deploy-backend.sh" "$third" 8080
prepare "$stale"
bash "$scripts/deploy-backend.sh" "$stale" 8080
[[ "$(readlink "$deploy/current")" == "$deploy/releases/$third" ]]
[[ "$(readlink "$deploy/previous")" == "$deploy/releases/$first" ]]
[[ ! -e "$deploy/releases/$stale" ]]

printf 'unsupported-platform unsupported-arch 20.0.0\n' > "$temp/artifact/runtime.txt"
prepare "$wrong_platform"
if bash "$scripts/deploy-backend.sh" "$wrong_platform" 8080; then
  echo "Expected incompatible release to fail" >&2
  exit 1
fi
[[ "$(readlink "$deploy/current")" == "$deploy/releases/$third" ]]
[[ ! -e "$deploy/releases/$wrong_platform" ]]
echo "Deployment activation, rollback, stale release, and platform checks passed."
