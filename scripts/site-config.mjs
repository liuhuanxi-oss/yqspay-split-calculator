// Sole authority for public static assets; split.css preserves an existing URL only.
export const site = Object.freeze({ title: '有钱收分账计算器', defaultPort: 4319 });
export const assets = Object.freeze({
  '/index.html': 'text/html; charset=utf-8',
  '/src/app.js': 'text/javascript; charset=utf-8',
  '/src/core.js': 'text/javascript; charset=utf-8',
  '/src/style.css': 'text/css; charset=utf-8',
  '/src/split.css': 'text/css; charset=utf-8',
  '/examples/platform.json': 'application/json; charset=utf-8'
});
