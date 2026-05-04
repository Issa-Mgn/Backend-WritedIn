import app from './src/app.js';
import { env } from './src/config/env.js';

app.listen(env.port, () => {
  console.log(`Serveur WritedIn démarré sur http://localhost:${env.port}`);
});
