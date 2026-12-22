const env = require('./config/env');
const app = require('./app');

if (!env.databaseUrl) {
  console.error('Missing DATABASE_URL environment variable.');
  process.exit(1);
}

if (!env.jwtSecret) {
  console.error('Missing JWT_SECRET environment variable.');
  process.exit(1);
}

app.listen(env.port, () => {
  console.log(`Sweety API listening on http://localhost:${env.port}`);
});
