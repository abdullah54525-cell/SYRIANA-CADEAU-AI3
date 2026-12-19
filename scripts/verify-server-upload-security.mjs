import fs from 'node:fs';
import assert from 'node:assert/strict';

const server = fs.readFileSync('server.ts', 'utf8');
const routeStart = server.indexOf("app.post('/api/uploads/product-image'");
assert.notEqual(routeStart, -1, 'Legacy upload route should remain explicitly handled.');
const routeEnd = server.indexOf('\n});', routeStart);
assert.notEqual(routeEnd, -1, 'Legacy upload route should be a complete handler.');
const route = server.slice(routeStart, routeEnd + 4);

assert.match(route, /status\(410\)/, 'Unauthenticated legacy upload must fail closed.');
assert.doesNotMatch(route, /writeFileSync|createWriteStream/, 'Legacy route must not write public files.');
assert.match(server, /server-side ID-token verification and store-ownership checks/, 'Re-enabling requires documented server-side authorization.');
console.log('Server upload security checks passed: unauthenticated legacy upload is disabled.');
