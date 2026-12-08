import app from './app.js';

const port = Number(process.env.PORT ?? 4120);
app.listen(port, () => console.log(`Makerhood API on http://localhost:${port}`));
