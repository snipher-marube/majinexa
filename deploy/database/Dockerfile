FROM postgis/postgis:18-3.7-alpine@sha256:ff98c115b17f2291395442fc1f376e20591a3e64f3c10758624532c4f2e2d7a6

# Use Unicode ordering for fresh clusters instead of the musl default.
ENV POSTGRES_INITDB_ARGS="--locale-provider=icu --icu-locale=und"

# The pinned entry point drops root privileges once before starting PostgreSQL.
RUN apk upgrade --no-cache \
    && apk add --no-cache su-exec \
    && grep -q 'exec gosu postgres ' /usr/local/bin/docker-entrypoint.sh \
    && sed -i 's/exec gosu postgres /exec su-exec postgres /' /usr/local/bin/docker-entrypoint.sh \
    && ! grep -q gosu /usr/local/bin/docker-entrypoint.sh \
    && rm /usr/local/bin/gosu
