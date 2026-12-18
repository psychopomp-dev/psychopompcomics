#!/usr/bin/env bash
set -euo pipefail

IMAGE_NAME="${IMAGE_NAME:-psychopomp-smoke-test}"
CONTAINER_NAME="${CONTAINER_NAME:-psychopomp-smoke-test}"
PORT="${PORT:-3098}"
PLATFORM="${PLATFORM:-linux/amd64}"

cleanup() {
	docker rm -f "$CONTAINER_NAME" >/dev/null 2>&1 || true
}

trap cleanup EXIT

cleanup
docker build --platform "$PLATFORM" -t "$IMAGE_NAME" .

docker run -d --name "$CONTAINER_NAME" -p "${PORT}:3000" "$IMAGE_NAME"

HOMEPAGE_HTML=''
for _ in $(seq 1 90); do
	if docker exec "$CONTAINER_NAME" sh -c 'test "$(readlink /proc/1/exe)" = "$(command -v node)"' &&
		HOMEPAGE_HTML="$(curl -sf "http://127.0.0.1:${PORT}/")" && [ -n "$HOMEPAGE_HTML" ]; then
		break
	fi
	sleep 1
done

if [ -z "$HOMEPAGE_HTML" ]; then
	echo "Homepage did not become ready" >&2
	exit 1
fi

IMAGE_PATH="$(
	printf '%s' "$HOMEPAGE_HTML" |
		grep -o 'src="/_next/image[^"]*"' |
		sed -n '1p' |
		sed 's/^src="//;s/"$//;s/&amp;/\&/g'
)"

if [ -z "$IMAGE_PATH" ]; then
	echo "Could not find a next/image URL on the homepage" >&2
	exit 1
fi

BODY_FILE="$(mktemp)"
HTTP_CODE="$(curl -sS -o "$BODY_FILE" -w '%{http_code}' "http://127.0.0.1:${PORT}${IMAGE_PATH}")"
BODY_SIZE="$(wc -c < "$BODY_FILE" | tr -d ' ')"
rm -f "$BODY_FILE"

if [ "$HTTP_CODE" != "200" ] || [ -z "$BODY_SIZE" ] || [ "$BODY_SIZE" -eq 0 ]; then
	echo "next/image failed (status=${HTTP_CODE}, bytes=${BODY_SIZE:-0})" >&2
	exit 1
fi

CACHE_FILE_COUNT="$(docker exec "$CONTAINER_NAME" find .next/cache/images -name '*.png' -size +0c 2>/dev/null | wc -l | tr -d ' ')"

if [ "${CACHE_FILE_COUNT:-0}" -eq 0 ]; then
	echo "Image cache warmup did not create non-zero cache files" >&2
	exit 1
fi

echo "Smoke test passed: image bytes=${BODY_SIZE}, cache files=${CACHE_FILE_COUNT}"

for slug in comes-an-upsr curse-of-strahd protocol-7 seed-of-cain shoebox the-pilgrim; do
	LEGACY="http://127.0.0.1:${PORT}/${slug}/issue1/0.jpg"
	REDIRECT="$(curl -sS -o /dev/null -w '%{http_code} %{redirect_url}' "$LEGACY")"
	case "$REDIRECT" in
		"307 https://psychopomp-comics-assets.sfo3.cdn.digitaloceanspaces.com/comics/${slug}/issue-1/"*/0.jpg) ;;
		*) echo "Comic image redirect failed for ${slug}: ${REDIRECT}" >&2; exit 1 ;;
	esac
	docker exec "$CONTAINER_NAME" test ! -e "public/${slug}/issue1/0.jpg"
	curl -fsS -o /dev/null "http://127.0.0.1:${PORT}/comics/${slug}/issue1"
done
curl -fsS -o /dev/null "http://127.0.0.1:${PORT}/comics/curse-of-strahd/issue0"
echo "Comic readers passed with CDN redirects and no bundled page JPEGs."

ROBOTS_FILE="$(mktemp)"
ROBOTS_CODE="$(curl -sS -o "$ROBOTS_FILE" -w '%{http_code}' "http://127.0.0.1:${PORT}/robots.txt")"
ROBOTS_BODY="$(tr -d '\r' < "$ROBOTS_FILE")"
rm -f "$ROBOTS_FILE"
if [ "$ROBOTS_CODE" != "200" ] || ! grep -qF 'User-agent: *' <<< "$ROBOTS_BODY"; then
	echo "robots.txt check failed (status=${ROBOTS_CODE}):" >&2
	printf '%s\n' "$ROBOTS_BODY" >&2
	exit 1
fi
echo "robots.txt check passed (status=200)."
