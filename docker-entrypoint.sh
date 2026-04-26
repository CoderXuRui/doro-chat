#!/bin/sh
# 启动脚本 - 使用 envsubst 替换环境变量

# 替换 nginx 配置中的环境变量
envsubst '${SILICONFLOW_API_KEY} ${WEATHER_API_KEY}' < /etc/nginx/conf.d/nginx.conf.template > /etc/nginx/conf.d/default.conf

# 启动 nginx
exec nginx -g 'daemon off;'