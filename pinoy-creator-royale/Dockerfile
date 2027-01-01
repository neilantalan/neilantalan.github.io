FROM node:24-alpine
WORKDIR /app/server
COPY server/package.json server/package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund && npm cache clean --force
COPY server/rooms.cjs server/test.cjs ./
COPY index.html combat.js manifest.webmanifest icon-192.png icon-512.png sw.js quiapo.webp plaza.webp kooltos.webp studio.webp adventure.webp stars.webp guests.webp glb-viewer.js kong-tko.glb faces-a.webp faces-b.webp kong-poses.webp /app/
ENV HOST=0.0.0.0 PORT=8080 NODE_ENV=production
USER node
RUN npm test
EXPOSE 8080
HEALTHCHECK --interval=20s --timeout=4s CMD node -e "fetch('http://127.0.0.1:8080/livez').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node","rooms.cjs"]
