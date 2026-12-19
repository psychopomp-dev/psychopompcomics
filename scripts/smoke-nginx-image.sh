#!/usr/bin/env bash
set -euo pipefail

IMAGE_NAME="${IMAGE_NAME:-psychopomp-nginx-smoke-test}"
CONTAINER_NAME="${CONTAINER_NAME:-psychopomp-nginx-smoke-test}"
HTTP_PORT="${HTTP_PORT:-8080}"
HTTPS_PORT="${HTTPS_PORT:-8443}"
PLATFORM="${PLATFORM:-linux/amd64}"
TMP_DIR=""

cleanup() {
	docker rm -f "$CONTAINER_NAME" >/dev/null 2>&1 || true
	if [ -n "$TMP_DIR" ]; then
		rm -rf "$TMP_DIR"
	fi
}

trap cleanup EXIT

cleanup
TMP_DIR="$(mktemp -d)"

CERT_DIR="${TMP_DIR}/live/psychopompcomics"
DH_DIR="${TMP_DIR}/dhparams"
mkdir -p "$CERT_DIR" "$DH_DIR"

cat > "${TMP_DIR}/openssl.cnf" <<'EOF'
[req]
default_bits = 2048
prompt = no
default_md = sha256
x509_extensions = v3_req
distinguished_name = dn

[dn]
CN = psychopompcomics.com

[v3_req]
subjectAltName = DNS:psychopompcomics.com,DNS:www.psychopompcomics.com
basicConstraints = critical,CA:TRUE
keyUsage = critical,digitalSignature,keyEncipherment,keyCertSign
EOF

openssl req -x509 -newkey rsa:2048 -nodes -days 1 \
	-keyout "${CERT_DIR}/privkey.pem" \
	-out "${CERT_DIR}/fullchain.pem" \
	-config "${TMP_DIR}/openssl.cnf" 2>/dev/null
cp "${CERT_DIR}/fullchain.pem" "${CERT_DIR}/chain.pem"
openssl dhparam -dsaparam -out "${DH_DIR}/dhparam.pem" 2048 2>/dev/null
chmod -R a+rX "$TMP_DIR"

docker build --platform "$PLATFORM" --build-arg APP_ENV=prod -t "$IMAGE_NAME" ./nginx

docker run -d \
	--name "$CONTAINER_NAME" \
	--add-host psychopompcomics:127.0.0.1 \
	-v "${TMP_DIR}:/etc/letsencrypt:ro" \
	-p "${HTTP_PORT}:80" \
	-p "${HTTPS_PORT}:443" \
	--entrypoint sh \
	"$IMAGE_NAME" \
	-c 'tail -f /dev/null'

docker exec "$CONTAINER_NAME" ln -sf /etc/nginx/user_conf.d/psychopompcomics.conf /etc/nginx/conf.d/psychopompcomics.conf

NGINX_V="$(docker exec "$CONTAINER_NAME" nginx -V 2>&1)"
if ! printf '%s\n' "$NGINX_V" | grep -q 'OpenSSL 3\.'; then
	echo "Expected nginx built with OpenSSL 3.x, got:" >&2
	printf '%s\n' "$NGINX_V" >&2
	exit 1
fi
if printf '%s\n' "$NGINX_V" | grep -q 'OpenSSL 1\.1\.1'; then
	echo "Unexpected EOL OpenSSL 1.1.1 in nginx -V" >&2
	exit 1
fi
printf '%s\n' "$NGINX_V" | grep -E 'built with OpenSSL'
echo "nginx -V OpenSSL check passed."

NGINX_T="$(docker exec "$CONTAINER_NAME" nginx -t 2>&1)"
if printf '%s\n' "$NGINX_T" | grep -qE '\[(warn|error|emerg)\]'; then
	echo "nginx -t emitted warnings or errors:" >&2
	printf '%s\n' "$NGINX_T" >&2
	exit 1
fi
echo "nginx -t config check passed with zero warnings/errors."

docker exec "$CONTAINER_NAME" nginx

READY=0
for _ in $(seq 1 30); do
	if curl -sS -o /dev/null "http://127.0.0.1:${HTTP_PORT}/"; then
		READY=1
		break
	fi
	sleep 0.5
done
if [ "$READY" -ne 1 ]; then
	echo "nginx did not start listening on port ${HTTP_PORT}" >&2
	docker exec "$CONTAINER_NAME" cat /var/log/nginx/error.log >&2 || true
	exit 1
fi

for host in psychopompcomics.com www.psychopompcomics.com; do
	REDIRECT="$(curl -sS -o /dev/null -w '%{http_code} %{redirect_url}' -H "Host: ${host}" "http://127.0.0.1:${HTTP_PORT}/")"
	if [ "$REDIRECT" != "301 https://${host}/" ]; then
		echo "HTTP redirect failed for ${host}: ${REDIRECT}" >&2
		exit 1
	fi
	echo "HTTP->HTTPS redirect passed for ${host}: ${REDIRECT}"

	for tls_flag in -tls1_3 -tls1_2; do
		PROTO_EXPECTED="TLSv1.3"
		if [ "$tls_flag" = "-tls1_2" ]; then
			PROTO_EXPECTED="TLSv1.2"
		fi
		TLS_OUT="$(openssl s_client -connect "127.0.0.1:${HTTPS_PORT}" -servername "$host" -CAfile "${CERT_DIR}/fullchain.pem" "$tls_flag" </dev/null 2>&1)"
		if ! printf '%s\n' "$TLS_OUT" | grep -qE "Protocol[[:space:]]*:[[:space:]]*${PROTO_EXPECTED}"; then
			echo "Expected ${PROTO_EXPECTED} for ${host}, got:" >&2
			printf '%s\n' "$TLS_OUT" >&2
			exit 1
		fi
		if ! printf '%s\n' "$TLS_OUT" | grep -qE '(Cipher[[:space:]]*:[[:space:]]*|Cipher is )[^[:space:]]*(GCM|CHACHA20|POLY1305)'; then
			echo "Expected AEAD cipher for ${host} (${PROTO_EXPECTED}), got:" >&2
			printf '%s\n' "$TLS_OUT" >&2
			exit 1
		fi
		echo "${PROTO_EXPECTED} AEAD handshake passed for ${host}."
	done
done

MLKEM_OUT=""
if openssl list -tls-groups 2>/dev/null | grep -qi 'X25519MLKEM768'; then
	MLKEM_OUT="$(openssl s_client -connect "127.0.0.1:${HTTPS_PORT}" -servername psychopompcomics.com -CAfile "${CERT_DIR}/fullchain.pem" -groups X25519MLKEM768:X25519 -msg </dev/null 2>&1)"
elif docker exec "$CONTAINER_NAME" sh -c 'openssl list -tls-groups 2>/dev/null | grep -qi X25519MLKEM768'; then
	MLKEM_OUT="$(docker exec "$CONTAINER_NAME" openssl s_client -connect 127.0.0.1:443 -servername psychopompcomics.com -CAfile /etc/letsencrypt/live/psychopompcomics/fullchain.pem -groups X25519MLKEM768:X25519 -msg </dev/null 2>&1)"
fi

if [ -n "$MLKEM_OUT" ]; then
	if ! printf '%s\n' "$MLKEM_OUT" | grep -qE 'Protocol[[:space:]]*:[[:space:]]*TLSv1\.3'; then
		echo "X25519MLKEM768:X25519 handshake failed:" >&2
		printf '%s\n' "$MLKEM_OUT" >&2
		exit 1
	fi
	CLIENT_HELLO_COUNT="$(printf '%s\n' "$MLKEM_OUT" | grep -c ', ClientHello' || true)"
	if [ "$CLIENT_HELLO_COUNT" != "1" ]; then
		echo "Expected 1 ClientHello (no HelloRetryRequest), got ${CLIENT_HELLO_COUNT}:" >&2
		printf '%s\n' "$MLKEM_OUT" >&2
		exit 1
	fi
	if ! printf '%s\n' "$MLKEM_OUT" | grep -qE '(Peer Temp Key|Server Temp Key|Negotiated TLS1\.3 group).*X25519MLKEM768'; then
		echo "Expected X25519MLKEM768 group negotiation, got:" >&2
		printf '%s\n' "$MLKEM_OUT" >&2
		exit 1
	fi
	printf '%s\n' "$MLKEM_OUT" | grep -E 'Peer Temp Key|Server Temp Key|Negotiated TLS1\.3 group'
	echo "X25519MLKEM768 handshake passed (ClientHello count=${CLIENT_HELLO_COUNT}, no HelloRetryRequest)."
else
	echo "Skipping X25519MLKEM768 check (neither host nor container openssl supports X25519MLKEM768)."
fi

LEGACY_OUT="$(openssl s_client -connect "127.0.0.1:${HTTPS_PORT}" -servername psychopompcomics.com -CAfile "${CERT_DIR}/fullchain.pem" -tls1_2 -alpn h2 -cipher ECDHE-RSA-AES256-SHA384 </dev/null 2>&1 || true)"
if printf '%s\n' "$LEGACY_OUT" | grep -qE '(Cipher[[:space:]]*:[[:space:]]*|Cipher is )ECDHE-RSA-AES256-SHA384'; then
	echo "Unexpectedly negotiated legacy CBC cipher ECDHE-RSA-AES256-SHA384:" >&2
	printf '%s\n' "$LEGACY_OUT" >&2
	exit 1
fi
echo "Legacy CBC cipher ECDHE-RSA-AES256-SHA384 rejection check passed."

PROBE_HEADERS_FILE="${TMP_DIR}/reboot-check-headers.txt"
PROBE_CODE="$(curl -sS --cacert "${CERT_DIR}/fullchain.pem" --resolve "psychopompcomics.com:${HTTPS_PORT}:127.0.0.1" -D "$PROBE_HEADERS_FILE" -o /dev/null -w '%{http_code}' "https://psychopompcomics.com:${HTTPS_PORT}/_ops/reboot-check/0123456789abcdef0123456789abcdef0123456789abcdef")"
if [ "$PROBE_CODE" != "404" ]; then
	echo "Expected 404 from /_ops/reboot-check over HTTPS, got ${PROBE_CODE}" >&2
	exit 1
fi
PROBE_HEADERS="$(tr -d '\r' < "$PROBE_HEADERS_FILE")"
for expected_header in \
	'strict-transport-security:[[:space:]]*max-age=31536000;[[:space:]]*includeSubdomains' \
	'x-content-type-options:[[:space:]]*nosniff' \
	'x-frame-options:[[:space:]]*SAMEORIGIN' \
	'referrer-policy:[[:space:]]*strict-origin-when-cross-origin' \
	"content-security-policy:[[:space:]]*default-src 'self';.*script-src 'self' https://www\.googletagmanager\.com;.*upgrade-insecure-requests"; do
	if ! grep -qiE "^${expected_header}$" <<< "$PROBE_HEADERS"; then
		echo "Missing expected header (${expected_header}) in HTTPS /_ops/reboot-check response:" >&2
		printf '%s\n' "$PROBE_HEADERS" >&2
		exit 1
	fi
done
echo "HTTPS /_ops/reboot-check probe check passed (status=404, security headers present)."

ROOT_HEADERS_FILE="${TMP_DIR}/root-headers.txt"
curl -sS --cacert "${CERT_DIR}/fullchain.pem" --resolve "psychopompcomics.com:${HTTPS_PORT}:127.0.0.1" -D "$ROOT_HEADERS_FILE" -o /dev/null "https://psychopompcomics.com:${HTTPS_PORT}/" || true
ROOT_HEADERS="$(tr -d '\r' < "$ROOT_HEADERS_FILE")"
if ! grep -qiE "^content-security-policy:[[:space:]]*default-src 'self';.*script-src 'self' https://www\.googletagmanager\.com;.*upgrade-insecure-requests$" <<< "$ROOT_HEADERS"; then
	echo "Missing expected Content-Security-Policy header in HTTPS / response:" >&2
	printf '%s\n' "$ROOT_HEADERS" >&2
	exit 1
fi
echo "HTTPS / server-level Content-Security-Policy check passed."
