import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const pluginPath = new URL('../plugins/tasks/seed3d/1.0.0/plugin.js', import.meta.url);
const source = fs.readFileSync(pluginPath, 'utf8');
const plugin = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));

const model = 'doubao-seed3d-3-0-261128';
const front = { type: 'image_url', image_url: { url: 'https://cdn.example/front.png' }, role: 'front_view' };

function submit(body, upstream) {
  const intent = plugin.native.createTask({ body: { kind: 'json', value: body } });
  const ctx = {
    model: intent.model,
    upstreamModel: upstream || intent.model,
    requestBody: intent.requestBody,
    baseUrl: 'https://ark.cn-beijing.volces.com',
    apiKey: 'key',
  };
  return { intent, ctx, request: plugin.buildSubmitRequest(ctx), facts: plugin.extractUsage(ctx) };
}

test('marketplace meta is Seed3D 3.0 on the Beijing Ark host', () => {
  assert.equal(plugin.meta.key, 'seed3d');
  assert.equal(plugin.meta.version, '1.0.0');
  assert.equal(plugin.meta.baseUrl, 'https://ark.cn-beijing.volces.com');
  assert.deepEqual(plugin.meta.models, [model]);
  assert.deepEqual(plugin.meta.routes.map((route) => route.method + ' ' + route.path), [
    'POST /api/v3/contents/generations/tasks',
    'GET /api/v3/contents/generations/tasks/:task_id',
  ]);
  assert.equal(plugin.meta.usageSchema.geometry_tokens.unit, 'token');
  assert.equal(plugin.meta.usageSchema.texture_tokens.description.zh, '纹理生成单价');
});

test('image to mesh reserves geometry only and keeps stl', () => {
  const sent = submit({
    model,
    content: [front, { type: 'image_url', image_url: { url: 'https://cdn.example/back.png' }, role: 'back_view' }],
    texture: false,
    geometry_quality: 'low',
    file_format: 'stl',
    face: 300000,
  });
  assert.equal(sent.intent.action, 'image_to_mesh');
  assert.equal(sent.request.url, 'https://ark.cn-beijing.volces.com/api/v3/contents/generations/tasks');
  assert.equal(sent.request.body.file_format, 'stl');
  assert.equal(sent.request.body.texture, false);
  assert.deepEqual(sent.facts, { geometry_tokens: 14000, texture_tokens: 0 });
});

test('omitted texture bills a textured model at 4k', () => {
  const tiers = { low: 14000, medium: 18000, high: 34000, xhigh: 42000, ultra: 182000 };
  for (const [quality, tokens] of Object.entries(tiers)) {
    const sent = submit({ model, content: [{ type: 'image_url', image_url: { url: 'https://cdn.example/front.png' } }], geometry_quality: quality });
    assert.equal(sent.intent.action, 'image_to_textured');
    assert.equal(sent.request.body.content[0].role, 'front_view');
    assert.equal(sent.request.body.texture, undefined);
    assert.deepEqual(sent.facts, { geometry_tokens: tokens, texture_tokens: 24000 });
  }
  const eight = submit({ model, content: [front], geometry_quality: 'ultra', texture_resolution: '8k', geometry_detail: 'smooth' });
  assert.deepEqual(eight.facts, { geometry_tokens: 182000, texture_tokens: 36000 });
  assert.equal(eight.request.body.geometry_detail, 'smooth');
});

test('mesh texturing reserves texture tokens and drops geometry', () => {
  const sent = submit({
    model,
    content: [
      { type: 'file_url', file_url: { url: 'https://cdn.example/mesh.glb' }, role: 'mesh_to_texture' },
      front,
    ],
    texture_resolution: '8k',
    preserve_uv: true,
  });
  assert.equal(sent.intent.action, 'mesh_to_texture');
  assert.equal(sent.request.body.content[0].type, 'file_url');
  assert.deepEqual(sent.facts, { geometry_tokens: 0, texture_tokens: 36000 });
});

test('illegal combinations are rejected before a request is built', () => {
  const cases = [
    [{ model, content: [] }, 'content is required'],
    [{ model, content: [front, front] }, 'duplicate image role'],
    [{ model, content: [{ type: 'image_url', image_url: { url: 'https://cdn.example/back.png' }, role: 'back_view' }], geometry_quality: 'low', texture: false }, 'front_view is required'],
    [{ model, content: [front], texture: false }, 'geometry_quality is required'],
    [{ model, content: [front], texture: false, geometry_quality: 'low', geometry_detail: 'micro' }, 'geometry_detail is not supported'],
    [{ model, content: [front], geometry_quality: 'high', file_format: 'stl' }, 'invalid file_format'],
    [{ model, content: [front], texture: false, geometry_quality: 'low', texture_resolution: '4k' }, 'texture_resolution is not supported'],
    [{ model, content: [front], texture: false, geometry_quality: 'medium', face: 100000 }, 'face must be an integer'],
    [{ model, content: [{ type: 'file_url', file_url: { url: 'https://cdn.example/mesh.glb' }, role: 'mesh_to_texture' }, front], texture: false }, 'texture is not supported'],
    [{ model, content: [{ type: 'file_url', file_url: { url: 'data:model/gltf-binary;base64,YQ==' }, role: 'mesh_to_texture' }, front] }, 'model file url must be an http'],
    [{ model, content: [front], geometry_quality: 'medium', callback_url: 'https://example.com/hook' }, 'callback_url is not supported'],
  ];
  for (const [body, message] of cases) {
    assert.throws(() => plugin.native.createTask({ body: { kind: 'json', value: body } }), new RegExp(message));
  }
});

test('query maps Ark statuses and settles the reported token split', () => {
  assert.equal(plugin.parseTaskResult({}, { status: 'queued' }).status, 'QUEUED');
  assert.equal(plugin.parseTaskResult({}, { status: 'running' }).status, 'IN_PROGRESS');
  assert.equal(plugin.parseTaskResult({}, { status: 'cancelled', error: { message: 'cancelled' } }).status, 'FAILURE');
  const done = plugin.parseTaskResult({}, { status: 'succeeded', content: { file_url: 'https://cdn.example/out.zip' } });
  assert.equal(done.status, 'SUCCESS');
  assert.equal(done.url, 'https://cdn.example/out.zip');
  const task = { status: 'SUCCESS', data: { content: { file_url: 'https://cdn.example/out.zip' } } };
  assert.deepEqual(plugin.listArtifacts(task), [{ key: 'model', type: 'file', mimeType: 'application/zip' }]);
  const download = plugin.buildContentRequest({ artifactKey: 'model', data: task.data, clientRequest: { method: 'GET' } });
  assert.equal(download.credentialless, true);
  assert.equal(download.url, 'https://cdn.example/out.zip');
  assert.deepEqual(
    plugin.extractUsageOnComplete({}, {}, { status: 'succeeded', usage: { completion_tokens_details: { geometry_tokens: 34000, texture_tokens: 24000 } } }),
    { geometry_tokens: 34000, texture_tokens: 24000 },
  );
  assert.deepEqual(plugin.extractUsageOnComplete({}, {}, { status: 'succeeded' }), { geometry_tokens: 0, texture_tokens: 0 });
  assert.deepEqual(plugin.extractUsageOnComplete({}, {}, { status: 'failed' }), {});
});

test('another gateway is addressed under /seed3d and the mapped endpoint id is sent upstream', () => {
  const intent = plugin.native.createTask({ body: { kind: 'json', value: { model, content: [front], geometry_quality: 'medium' } } });
  const request = plugin.buildSubmitRequest({
    baseUrl: 'https://gateway.example',
    apiKey: 'key',
    upstream: { kind: 'new_api' },
    upstreamModel: 'ep-1',
    requestBody: intent.requestBody,
  });
  assert.equal(request.url, 'https://gateway.example/seed3d/api/v3/contents/generations/tasks');
  assert.equal(request.body.model, 'ep-1');
  const query = plugin.buildQueryRequest({ baseUrl: 'https://ark.cn-beijing.volces.com', apiKey: 'key', taskId: 'cgt-1' });
  assert.equal(query.url, 'https://ark.cn-beijing.volces.com/api/v3/contents/generations/tasks/cgt-1');
});
