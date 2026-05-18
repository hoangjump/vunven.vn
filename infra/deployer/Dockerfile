FROM docker:27-cli

# Install git, bash, curl
RUN apk add --no-cache git bash curl openssh-client

# Install docker compose plugin
RUN mkdir -p /usr/local/lib/docker/cli-plugins && \
    curl -SL "https://github.com/docker/compose/releases/download/v2.29.1/docker-compose-linux-$(uname -m)" \
    -o /usr/local/lib/docker/cli-plugins/docker-compose && \
    chmod +x /usr/local/lib/docker/cli-plugins/docker-compose

COPY deploy-loop.sh /usr/local/bin/deploy-loop.sh
RUN chmod +x /usr/local/bin/deploy-loop.sh

WORKDIR /repo

CMD ["/usr/local/bin/deploy-loop.sh"]
