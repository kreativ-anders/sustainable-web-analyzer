// Swagger UI resolves $refs against the page URL, which fails for file:// – inline them first.
const dereference = (node, root) => {
  if (Array.isArray(node)) return node.map((item) => dereference(item, root));
  if (node === null || typeof node !== 'object') return node;
  if (typeof node.$ref === 'string' && node.$ref.startsWith('#/')) {
    const { $ref, ...siblings } = node;
    const target = $ref.slice(2).split('/').reduce((parent, key) => parent[key], root);
    return { ...dereference(target, root), ...siblings };
  }
  return Object.fromEntries(Object.entries(node).map(([key, value]) => [key, dereference(value, root)]));
};

// No explicit Cache-Control on the spec: revalidate so doc updates show up immediately.
fetch('openapi.json', { cache: 'no-cache' })
  .then((response) => response.json())
  .then((spec) => SwaggerUIBundle({
    spec: dereference(spec, spec),
    dom_id: '#swagger-ui',
    supportedSubmitMethods: ['get'], // "Try it out" runs a real analysis against the public budget
    defaultModelRendering: 'model',
    defaultModelExpandDepth: 3,
    defaultModelsExpandDepth: 3,
  }))
  .catch((error) => {
    document.getElementById('swagger-ui').textContent = 'Could not load openapi.json: ' + error.message;
  });

// Swagger UI renders the server list without an accessible name, some time after it is called.
const nameServers = () => {
  const servers = document.getElementById('servers');
  servers?.setAttribute('aria-label', 'Server');
  return Boolean(servers);
};
const observer = new MutationObserver(() => { if (nameServers()) observer.disconnect(); });
observer.observe(document.getElementById('swagger-ui'), { childList: true, subtree: true });
