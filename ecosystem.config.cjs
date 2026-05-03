// PM2 Ecosystem — Staging
// Le variabili d'ambiente vengono iniettate dalla shell
// nel deploy action (source $HOME/eyesup-staging.env).
// Non definire secret qui — questo file è versionato in git.

module.exports = {
  apps: [
    {
      name: 'eyesup-staging',
      script: './dist/apps/api/main.js',
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      watch: false,
      max_memory_restart: '512M',
      // Riavvio esponenziale in caso di crash (evita loop veloci)
      exp_backoff_restart_delay: 100,
    },
  ],
};
