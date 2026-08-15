FROM node:24-alpine AS builder

WORKDIR /app
RUN corepack enable

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

COPY tsconfig.json tsup.config.ts ./
COPY src ./src
COPY schemas ./schemas
COPY templates ./templates
COPY .claude-plugin ./.claude-plugin
COPY commands ./commands
COPY skills ./skills
COPY agents ./agents
COPY hooks ./hooks
COPY assets ./assets
COPY README.md LICENSE ./

RUN mkdir -p /package \
    && pnpm build \
    && pnpm pack --pack-destination /package

FROM node:24-alpine AS runtime

COPY --from=builder /package/flowforge-n8n-cli-0.2.0.tgz /tmp/flowforge.tgz
RUN npm install --global /tmp/flowforge.tgz \
    && npm cache clean --force \
    && rm /tmp/flowforge.tgz

USER node
WORKDIR /workspace
ENTRYPOINT ["flowforge"]
CMD ["--help"]
