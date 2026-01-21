module.exports = {
  apps: [
    {
      name: 'post-constructor-bot',
      script: './index.ts',
      interpreter: 'tsx',
      env: {
        NODE_ENV: 'production',
      },
      watch: false,
      max_memory_restart: '200M',
      error_file: './logs/error.log',
      out_file: './logs/out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      max_restarts: 10,
      min_uptime: '10s',
      autorestart: true,
      kill_timeout: 5000,
    },
  ],
};
