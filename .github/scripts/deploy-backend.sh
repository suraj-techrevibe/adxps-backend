#!/usr/bin/env bash
set -euo pipefail
umask 077

release_id="$1"
health_port="$2"
[[ "$release_id" =~ ^[0-9a-f]{40}-[0-9]+-[0-9]+$ ]]
[[ "$health_port" =~ ^[0-9]{1,5}$ ]] && (( 10#$health_port > 0 && 10#$health_port <= 65535 ))

root="$(cd "${BACKEND_DEPLOY_ROOT:-/root/adxps-backend}" && pwd -P)"
deploy="$root/.deploy"
incoming="$deploy/incoming/$release_id"
release="$deploy/releases/$release_id"
current="$deploy/current"
previous="$deploy/previous"
apps=(adxps-api adxps-worker)
previous_dir=""
previous_apps=""
retired_dir=""
created_release=false
activated=false

mkdir -p "$deploy/releases"
exec 9>"$deploy/deploy.lock"
flock -x 9

pm2_has_app() {
  pm2 describe "$1" >/dev/null 2>&1
}

stop_apps() {
  local app
  for app in "${apps[@]}"; do
    if pm2_has_app "$app"; then
      pm2 delete "$app" || return 1
    fi
  done
}

start_apps() {
  local config="ecosystem.config.json"
  if [[ -f "$1/ecosystem.release.config.json" ]]; then
    config="ecosystem.release.config.json"
  fi
  (cd "$1" && pm2 start "$config" --only "$2" --update-env)
}

check_health() {
  local expected_dir="$1" expected_apps="$2" attempt consecutive=0
  for ((attempt=1; attempt<=20; attempt++)); do
    if [[ "$(curl --silent --fail --output /dev/null --write-out '%{http_code}' --max-time 4 \
      "http://127.0.0.1:$health_port/v1/health")" == 200 ]] &&
      pm2 jlist | node -e '
        const fs = require("node:fs");
        const path = require("node:path");
        const processes = JSON.parse(fs.readFileSync(0, "utf8"));
        const [dir, names] = process.argv.slice(1);
        const healthy = names.split(",").every((name) =>
          processes.some(({ name: actual, pm2_env: env }) =>
            actual === name && env.status === "online" &&
            path.resolve(env.pm_cwd) === dir
          )
        );
        process.exit(healthy ? 0 : 1);
      ' "$expected_dir" "$expected_apps"; then
      consecutive=$((consecutive + 1))
      if (( consecutive == 3 )); then return 0; fi
    else
      consecutive=0
    fi
    sleep 3
  done
  return 1
}

cleanup() {
  local status=$? rolled_back=true
  trap - EXIT
  if (( status != 0 )) && [[ "$activated" == true ]]; then
    echo "Release $release_id failed. Restoring the previous PM2 processes." >&2
    if ! stop_apps; then
      rolled_back=false
    elif [[ -n "$previous_apps" ]]; then
      if ! start_apps "$previous_dir" "$previous_apps" ||
        ! check_health "$previous_dir" "$previous_apps" || ! pm2 save; then
        rolled_back=false
      fi
    else
      echo "No previous backend processes were registered." >&2
    fi
    if [[ "$rolled_back" == true && -n "$previous_apps" ]]; then
      echo "Previous release restored and healthy."
    elif [[ "$rolled_back" == false ]]; then
      echo "Rollback failed. Inspect PM2 logs and the releases under $deploy." >&2
    fi
  fi
  if (( status != 0 )) && [[ "$created_release" == true && "$rolled_back" == true ]]; then
    rm -rf -- "$release" || true
  fi
  rm -f -- "$incoming/backend-release.tar.gz" "$incoming/deploy-backend.sh" \
    "$incoming/current-link" "$incoming/previous-link" || true
  rmdir -- "$incoming" 2>/dev/null || true
  exit "$status"
}

trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
trap 'exit 129' HUP

[[ -f "$root/.env" ]]
if [[ -L "$current" ]]; then
  previous_dir="$(readlink -f -- "$current")"
  [[ "$previous_dir" == "$deploy/releases/"* && -f "$previous_dir/ecosystem.config.json" ]]
  previous_id="${previous_dir##*/}"
  [[ "$previous_id" =~ ^[0-9a-f]{40}-([0-9]+)-([0-9]+)$ ]]
  previous_run="${BASH_REMATCH[1]}"
  previous_attempt="${BASH_REMATCH[2]}"
  [[ "$release_id" =~ ^[0-9a-f]{40}-([0-9]+)-([0-9]+)$ ]]
  if (( BASH_REMATCH[1] < previous_run ||
    (BASH_REMATCH[1] == previous_run && BASH_REMATCH[2] <= previous_attempt) )); then
    echo "Skipping a release older than or equal to $previous_id."
    exit 0
  fi
  previous_apps="adxps-api,adxps-worker"
else
  # Keep the existing checkout as the rollback target for the first release.
  previous_dir="$root"
  for app in "${apps[@]}"; do
    if pm2_has_app "$app"; then
      previous_apps="${previous_apps:+$previous_apps,}$app"
    fi
  done
  if [[ -n "$previous_apps" ]]; then [[ -f "$previous_dir/ecosystem.config.json" ]]; fi
fi
if [[ -L "$previous" ]]; then retired_dir="$(readlink -f -- "$previous")"; fi

mkdir -- "$release"
created_release=true
tar -xzf "$incoming/backend-release.tar.gz" --no-same-owner -C "$release"
[[ -f "$release/dist/index.js" && -f "$release/dist/worker.js" &&
  -f "$release/ecosystem.config.json" && -d "$release/node_modules" ]]
read -r release_os release_arch release_node < "$release/runtime.txt"
host_platform="$(node -p '[process.platform, process.arch].join(" ")')"
if [[ "$release_os $release_arch" != "$host_platform" ]]; then
  echo "Runtime mismatch. Release: $release_os $release_arch. VPS: $host_platform." >&2
  exit 1
fi
if ! bundled_node_version="$("$release/runtime/node" -p 'process.versions.node')" ||
  [[ "$bundled_node_version" != "$release_node" ]]; then
  echo "The bundled Node.js runtime ($release_node) could not start on this VPS or did not match the release metadata." >&2
  exit 1
fi
node -e '
  const fs = require("node:fs");
  const path = require("node:path");
  const dir = process.argv[1];
  const config = JSON.parse(fs.readFileSync(path.join(dir, "ecosystem.config.json"), "utf8"));
  for (const app of config.apps) app.interpreter = path.join(dir, "runtime", "node");
  fs.writeFileSync(path.join(dir, "ecosystem.release.config.json"), JSON.stringify(config));
' "$release"
ln -s -- "$root/.env" "$release/.env"
if [[ -f "$root/credentials.json" ]]; then
  ln -s -- "$root/credentials.json" "$release/credentials.json"
fi

echo "Starting release $release_id"
activated=true
stop_apps
start_apps "$release" "adxps-api,adxps-worker"
if ! check_health "$release" "adxps-api,adxps-worker"; then
  echo "The new release did not pass health checks." >&2
  exit 1
fi
pm2 save

if [[ -n "$previous_apps" ]]; then
  ln -s -- "$previous_dir" "$incoming/previous-link"
  mv -Tf -- "$incoming/previous-link" "$previous"
fi
ln -s -- "$release" "$incoming/current-link"
mv -Tf -- "$incoming/current-link" "$current"
activated=false

if [[ "$retired_dir" == "$deploy/releases/"* && "$retired_dir" != "$previous_dir" &&
  "$retired_dir" != "$release" && "${retired_dir##*/}" =~ ^[0-9a-f]{40}-[0-9]+-[0-9]+$ ]]; then
  rm -rf -- "$retired_dir" || echo "Could not remove retired release $retired_dir" >&2
fi
echo "Release $release_id is healthy."
