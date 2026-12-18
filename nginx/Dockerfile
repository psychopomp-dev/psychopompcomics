# Base on official NGINX Debian image with certbot support
FROM jonasal/nginx-certbot:6.2.0-nginx1.31.11
ARG APP_ENV

# Copy config into user_conf.d so the image can symlink and auto-enable
# once certificates exist (jonasal/nginx-certbot convention).
COPY ./conf.d/psychopompcomics.$APP_ENV.conf /etc/nginx/user_conf.d/psychopompcomics.conf

# Expose the listening ports
EXPOSE 80 443
