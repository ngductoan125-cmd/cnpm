const app = require('./app');
const { getDb } = require('./config/db');

const PORT = process.env.PORT || 3000;

async function start() {
  await getDb();
  app.listen(PORT, () => {
    console.log(`ShoeStore server running on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
