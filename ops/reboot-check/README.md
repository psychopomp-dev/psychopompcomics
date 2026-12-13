# Psychopomp reboot alerts

Ubuntu's unattended-upgrades runs daily. Automatic reboots stay disabled.

The systemd timer checks Ubuntu's reboot-required marker once a minute. It publishes two empty files in a dedicated directory mounted read-only into production nginx. A token stored on the host gives the DigitalOcean HTTPS check access to the endpoint. A 204 response means no reboot is required. A 503 response means a reboot is required. An unknown token returns 404.

The DigitalOcean check sends email if its endpoint is unhealthy or unreachable for five minutes. Confirm the server's reboot-required marker before scheduling a restart.

On a replacement host, install the script to `/usr/local/libexec/psychopomp-reboot-check` with mode 0755. Install both unit files under `/etc/systemd/system`. Provision a random 48-character lowercase hexadecimal token at `/etc/psychopomp/reboot-check-token` with mode 0600. Reload systemd, start the service, and enable the timer. Update the monitoring URL to use the new host token. Keep the token out of Git.
