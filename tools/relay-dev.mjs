// 中継 Worker をローカルで動かす（開発用）: YAHOO_CLIENT_ID=... node tools/relay-dev.mjs
import http from 'node:http';
import { handleRequest } from '../worker/index.js';

const port = 8787;
const env = { YAHOO_CLIENT_ID: process.env.YAHOO_CLIENT_ID };
if (!env.YAHOO_CLIENT_ID) {
  console.error('YAHOO_CLIENT_ID を環境変数で渡してください');
  process.exit(1);
}

http
  .createServer(async (req, res) => {
    const request = new Request(`http://localhost:${port}${req.url}`, { method: req.method, headers: req.headers });
    const response = await handleRequest(request, env);
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  })
  .listen(port, () => console.log(`relay at http://localhost:${port}/search`));
