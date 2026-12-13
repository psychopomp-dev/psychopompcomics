#!/bin/sh
set -eu

token=$(cat "$1")
reboot_required=$2
status_directory=$3

case "$token" in
	''|*[!a-f0-9]*) exit 1 ;;
esac
test "${#token}" -eq 48

touch "$status_directory/$token.configured"
if [ -e "$reboot_required" ]; then
	rm -f -- "$status_directory/$token.ready"
else
	touch "$status_directory/$token.ready"
fi
