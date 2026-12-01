# CaDS homepage (Angular 2 front end + express/spdy server)
#
# Built from this checkout (not a fresh git clone) and compiled once at build
# time. The previous image ran `npm start`, i.e. `tsc -w` in watch mode next to
# the server in production, on a Debian image with build tools and certbot.
# `npm run build` compiles the app and bundles it into one hashed file
# (scripts/build.mjs) instead of ~330 module requests through SystemJS.

FROM node:18.20.8-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build && npm prune --omit=dev --no-audit --no-fund

FROM node:18.20.8-bookworm-slim
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app /app
# Serves HTTP/2 on 443 with the Let's Encrypt certificate mounted read-only
# from the host (/etc/letsencrypt is root-only), hence no USER switch.
EXPOSE 443
CMD ["node", "start.js"]
