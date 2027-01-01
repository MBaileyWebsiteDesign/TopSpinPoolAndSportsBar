# Top Spin website: built from build/build.mjs, served by nginx on Fly.io.
# Photos from the old Wix media library live on the Fly volume mounted at /data
# (see fly.toml) and are served at /media. deploy/media-sync.sh fills in any
# missing ones when the machine starts, using build/media-manifest.txt.
FROM node:22-alpine AS build
WORKDIR /app
COPY build ./build
COPY site ./site
ARG SITE_URL=https://www.topspinpoolandsportsbar.co.uk
ARG STAGING=0
ENV SITE_URL=$SITE_URL STAGING=$STAGING
RUN node build/build.mjs \
 && if grep -rq "static.wixstatic.com" site; then echo "Pages still link to Wix" && exit 1; fi

FROM nginx:1.27-alpine
RUN apk add --no-cache curl
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY deploy/media-sync.sh /docker-entrypoint.d/40-media-sync.sh
COPY --from=build /app/site /usr/share/nginx/html
COPY --from=build /app/build/media-manifest.txt /usr/share/nginx/media-manifest.txt
EXPOSE 8080
