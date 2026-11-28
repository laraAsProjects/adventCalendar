FROM node:20-alpine
# ImageMagick only for scripts/prepare-photos.sh (shrinking photos + removing GPS data)
RUN apk add --no-cache imagemagick imagemagick-jpeg imagemagick-heic
WORKDIR /app
COPY server.js package.json ./
COPY public ./public
COPY scripts ./scripts
ENV DATA_DIR=/data PORT=3000
USER node
EXPOSE 3000
CMD ["node", "server.js"]
