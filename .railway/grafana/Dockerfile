FROM grafana/grafana:13.4.0

COPY provisioning /etc/grafana/provisioning
COPY dashboards /etc/grafana/dashboards

USER root

ENTRYPOINT ["sh", "-c", ": \"${GF_SECURITY_ADMIN_PASSWORD:?}\" && GF_SERVER_HTTP_PORT=\"${PORT:-3000}\" exec /run.sh"]
