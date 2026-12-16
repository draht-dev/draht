#!/usr/bin/env bash
# The full suite needs rg (ripgrep) and fd on PATH. The isolated home has no tools and coding-agent tests run offline.
set -euo pipefail

# A command supplied instead of the full suite (e.g. CI's Chord tests) has its own prerequisites.
if [[ $# -eq 0 ]] && ! (type -P rg && type -P fd) >/dev/null; then
	echo "./test.sh needs rg (ripgrep) and fd on PATH. Install both or add their directory to PATH." >&2
	exit 1
fi

# Isolate user resources, credentials, temporary files, and tool configuration.
temp_parent="${TMPDIR:-/tmp}"
temp_parent="${temp_parent%/}"
# Unix socket paths are capped at 104 bytes on macOS; the gateway and geist
# suites cannot bind under a deep $TMPDIR such as /var/folders/.../T.
if [[ ${#temp_parent} -gt 24 && -d /tmp && -w /tmp ]]; then
	temp_parent=/tmp
fi
test_root="$(mktemp -d "$temp_parent/draht-test.XXXXXX")"
git_askpass="$(type -P false)"
readonly temp_parent test_root git_askpass

mkdir -p "$test_root/home/.config" "$test_root/tmp" "$test_root/cache/npm"
# Mark the generated root so cleanup can verify ownership before deleting it.
touch "$test_root/.draht-test-owned" "$test_root/npm-userconfig" "$test_root/npm-globalconfig"

# Only remove the marked directory created above, never an unverified path.
cleanup() {
	local status=$?
	trap - EXIT

	case "$test_root" in
		"$temp_parent"/draht-test.*)
			if [[ -d "$test_root" && ! -L "$test_root" && -f "$test_root/.draht-test-owned" ]]; then
				rm -rf -- "$test_root"
			else
				printf "Refusing to remove unverified test directory: %s\n" "$test_root" >&2
				[[ $status -ne 0 ]] || status=1
			fi
			;;
		*)
			printf "Refusing to remove unexpected test directory: %s\n" "$test_root" >&2
			[[ $status -ne 0 ]] || status=1
			;;
	esac

	exit "$status"
}
trap cleanup EXIT

# Start from an empty environment and allow only required platform and test settings.
test_env=(
	"PATH=$PATH"
	"PWD=$PWD"
	"HOME=$test_root/home"
	"USERPROFILE=$test_root/home"
	"TMPDIR=$test_root/tmp"
	"TMP=$test_root/tmp"
	"TEMP=$test_root/tmp"
	"XDG_CONFIG_HOME=$test_root/home/.config"
	"XDG_CACHE_HOME=$test_root/cache"
	"LANG=C"
	"LC_ALL=C"
	"TZ=UTC"
	"GIT_CONFIG_NOSYSTEM=1"
	"GIT_CONFIG_GLOBAL=/dev/null"
	"GIT_TERMINAL_PROMPT=0"
	"GIT_ASKPASS=$git_askpass"
	"GIT_EDITOR=true"
	"GIT_SEQUENCE_EDITOR=true"
	"NPM_CONFIG_USERCONFIG=$test_root/npm-userconfig"
	"NPM_CONFIG_GLOBALCONFIG=$test_root/npm-globalconfig"
	"NPM_CONFIG_CACHE=$test_root/cache/npm"
	"DRAHT_NO_LOCAL_LLM=1"
	"AWS_EC2_METADATA_DISABLED=true"
	# A single machine runs every workspace back to back; the git-backed
	# integration suites need fewer workers and more headroom than CI's shards.
	"VITEST_MAX_FORKS=${VITEST_MAX_FORKS:-6}"
	"DRAHT_TEST_TIMEOUT_MS=${DRAHT_TEST_TIMEOUT_MS:-120000}"
)

# playwright-core looks for Chromium under $HOME, which this script isolates;
# point it at the browsers installed in the real home unless a path is given.
playwright_browsers="${PLAYWRIGHT_BROWSERS_PATH:-}"
if [[ -z "$playwright_browsers" ]]; then
	for candidate in "$HOME/Library/Caches/ms-playwright" "$HOME/.cache/ms-playwright" "${LOCALAPPDATA:-}/ms-playwright"; do
		if [[ -d "$candidate" ]]; then
			playwright_browsers="$candidate"
			break
		fi
	done
fi
[[ -z "$playwright_browsers" ]] || test_env+=("PLAYWRIGHT_BROWSERS_PATH=$playwright_browsers")

# Native Windows needs these inherited values to launch child processes.
for name in SystemRoot SYSTEMROOT WINDIR COMSPEC PATHEXT; do
	value="${!name-}"
	[[ -z "$value" ]] || test_env+=("$name=$value")
done

# Trust extra certificates of proxies that inspect HTTPS (corporate proxies, sandboxes).
# Network tests fail with self-signed certificate errors without it.
value="${NODE_EXTRA_CA_CERTS-}"
[[ -z "$value" ]] || test_env+=("NODE_EXTRA_CA_CERTS=$value")

# Node's compile cache for this run, removed with it: the hundreds of processes the suites start (test workers, the
# servers and workers tests fork) load the same thousands of source files, compiled again by each without it. A cache
# kept across runs would also keep every run's temporary worker bundles. NODE_DISABLE_COMPILE_CACHE=1 turns it off.
if [[ "${NODE_DISABLE_COMPILE_CACHE-}" == 1 ]]; then
	test_env+=("NODE_DISABLE_COMPILE_CACHE=1")
else
	test_env+=("NODE_COMPILE_CACHE=$test_root/cache/node-compile")
fi

# Preserve CI detection only for runner behavior and test reporting.
for name in CI GITHUB_ACTIONS; do
	value="${!name-}"
	[[ -z "$value" ]] || test_env+=("$name=$value")
done

# Arguments replace the command run in the isolated environment (e.g. ./test.sh node scripts/ci-test-matrix.mjs --run <shard>).
[[ $# -gt 0 ]] || set -- npm test
echo "Running tests without API keys in isolated home: $test_root/home"
env -i "${test_env[@]}" "$@"
