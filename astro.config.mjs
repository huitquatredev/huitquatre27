// @ts-check
import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';
import { PassThrough } from 'node:stream';

// Sert /api/* en dev comme Vercel, pour tester le calendrier et Stripe
// sans passer par `vercel dev`.
function apiDevServer() {
  return {
    name: 'hq-api-dev',
    apply: 'serve',
    configureServer(server) {
      const env = loadEnv(server.config.mode, process.cwd(), '');
      for (const [key, value] of Object.entries(env)) {
        if (process.env[key] === undefined) process.env[key] = value;
      }

      /** @type {Map<string, Promise<any>>} */
      const modules = new Map();
      const load = (name) => {
        if (!modules.has(name)) {
          modules.set(
            name,
            import(new URL(`./api/${name}.js`, import.meta.url).href)
          );
        }
        return modules.get(name);
      };

      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url || '/', 'http://localhost');
        const match = url.pathname.match(
          /^\/api\/(availability|booking|stripe-webhook|contact)$/
        );
        if (!match) return next();
        const name = match[1];

        try {
          const chunks = [];
          for await (const chunk of req) chunks.push(chunk);
          const raw = Buffer.concat(chunks);

          /** @type {any} */
          const apiReq = new PassThrough();
          apiReq.method = req.method;
          apiReq.headers = req.headers;
          apiReq.query = Object.fromEntries(url.searchParams);

          if (name === 'stripe-webhook') {
            apiReq.end(raw);
          } else {
            apiReq.body = raw.length
              ? JSON.parse(raw.toString('utf8'))
              : {};
            apiReq.end();
          }

          /** @type {any} */
          const apiRes = {
            statusCode: 200,
            setHeader(key, value) {
              res.setHeader(key, value);
            },
            status(code) {
              this.statusCode = code;
              return this;
            },
            json(body) {
              res.statusCode = this.statusCode;
              res.setHeader('content-type', 'application/json');
              res.end(JSON.stringify(body));
              return this;
            },
            send(body) {
              res.statusCode = this.statusCode;
              res.end(body);
              return this;
            },
          };

          const mod = await load(name);
          await mod.default(apiReq, apiRes);
        } catch (error) {
          console.error('[api-dev]', name, error);
          if (!res.headersSent) {
            res.statusCode = 500;
            res.setHeader('content-type', 'application/json');
            res.end(JSON.stringify({ error: 'Erreur API locale.' }));
          }
        }
      });
    },
  };
}

// https://astro.build/config
export default defineConfig({
  site: 'https://www.huitquatre.fr',
  trailingSlash: 'never',
  build: { inlineStylesheets: 'always' },
  vite: { plugins: [apiDevServer()] },
});
