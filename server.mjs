import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';

const routes = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/style.css': ['style.css', 'text/css; charset=utf-8'],
  '/app.mjs': ['app.mjs', 'text/javascript; charset=utf-8'],
  '/model.mjs': ['model.mjs', 'text/javascript; charset=utf-8'],
};
const server = createServer(async (request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname;
  const route = Object.hasOwn(routes, path) && routes[path];
  if (!route || !['GET','HEAD'].includes(request.method)) {
    response.writeHead(404).end('Page not found');
    return;
  }
  try {
    const [file, type] = route;
    const content = await readFile(new URL(file, import.meta.url));
    response.writeHead(200, {'Content-Type': type, 'X-Content-Type-Options':'nosniff'});
    response.end(request.method === 'HEAD' ? undefined : content);
  } catch {
    response.writeHead(500).end('Unable to load the page');
  }
});
server.listen(Number(process.env.PORT || 3000), '0.0.0.0');
