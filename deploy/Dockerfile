# Static build served by nginx. Build `npm run build` first, then:
#   docker build --platform linux/amd64 -f deploy/Dockerfile -t kaya-caper .
FROM nginx:1.27-alpine
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY dist/ /usr/share/nginx/html/
EXPOSE 80
