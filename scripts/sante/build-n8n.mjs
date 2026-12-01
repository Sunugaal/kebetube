/** Generate n8n/kebetube-sante.json from core.mjs: `npm run sante:n8n`. A test checks it. */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const OUTPUT = new URL('../../n8n/kebetube-sante.json', import.meta.url);
const BASE = 'https://VOTRE-INSTANCE';

export function buildWorkflow() {
  const core = readFileSync(new URL('./core.mjs', import.meta.url), 'utf8').replace(/^export /gm, '');
  const listCode = `const videos = $input.first().json.videos.filter((v) => v.platform === 'youtube');
return videos.map((v) => ({
  json: { ...v, oembed: 'https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent(v.url) },
}));
`;
  const deadCode = `${core}
const videos = $('Vidéos YouTube').all().map((i) => i.json);
const checks = $input.all().map((item, index) => {
  const video = videos[item.pairedItem?.item ?? index];
  return { id: video.id, title: video.title, statusCode: item.json.statusCode };
});
return deadVideos(checks).map((json) => ({ json }));
`;
  const auth = { authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth' };
  const names = ['Lundi 5 h (Dakar)', 'Lister', 'Vidéos YouTube', 'Vérifier oEmbed', 'Vidéos mortes', 'Masquer'];
  const node = (i, type, typeVersion, parameters, extra = {}) => ({
    id: `sante-${i}`,
    name: names[i],
    type: `n8n-nodes-base.${type}`,
    typeVersion,
    position: [i * 220, 0],
    parameters,
    ...extra,
  });

  return {
    name: 'kebetube-sante',
    nodes: [
      node(0, 'scheduleTrigger', 1.2, { rule: { interval: [{ field: 'cronExpression', expression: '0 5 * * 1' }] } }),
      node(1, 'httpRequest', 4.2, { url: `${BASE}/api/ingest/videos`, ...auth, options: { timeout: 30000 } }),
      node(2, 'code', 2, { jsCode: listCode }),
      node(
        3,
        'httpRequest',
        4.2,
        {
          url: '={{ $json.oembed }}',
          options: {
            timeout: 20000,
            batching: { batch: { batchSize: 1, batchInterval: 1000 } },
            response: { response: { fullResponse: true, neverError: true, responseFormat: 'text', outputPropertyName: 'data' } },
          },
        },
        { onError: 'continueRegularOutput' },
      ),
      node(4, 'code', 2, { jsCode: deadCode }),
      node(5, 'httpRequest', 4.2, {
        method: 'PATCH',
        url: `=${BASE}/api/ingest/video/{{ $json.id }}`,
        ...auth,
        sendBody: true,
        specifyBody: 'json',
        jsonBody: '={{ JSON.stringify($json.body) }}',
        options: { timeout: 30000 },
      }),
    ],
    connections: Object.fromEntries(
      names.slice(0, -1).map((name, i) => [name, { main: [[{ node: names[i + 1], type: 'main', index: 0 }]] }]),
    ),
    settings: { executionOrder: 'v1', timezone: 'Africa/Dakar' },
    active: false,
  };
}

export const serialize = (workflow) => JSON.stringify(workflow, null, 2) + '\n';

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(OUTPUT, serialize(buildWorkflow()));
  console.log('✓ n8n/kebetube-sante.json');
}
