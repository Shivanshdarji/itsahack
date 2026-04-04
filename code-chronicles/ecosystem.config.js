module.exports = {
  apps: [
    {
      name: 'code-chronicles',
      script: 'tsx',
      args: 'server/multiplayer.ts',
      env: {
        NODE_ENV: 'production',
      },
      // Restart on crash
      restart_delay: 3000,
      max_restarts: 10,
      // Memory management
      max_memory_restart: '1G',
      // Logging
      error_file: 'logs/err.log',
      out_file: 'logs/out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss',
    },
  ],
};
