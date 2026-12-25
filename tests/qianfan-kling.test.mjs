import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { createHash } from 'node:crypto';

const root = new URL('../', import.meta.url);
const pluginPath = new URL('plugins/tasks/qianfan_kling/1.0.0/plugin.js', root);
const source = fs.readFileSync(pluginPath);
const plugin = await import('data:text/javascript;base64,' + source.toString('base64'));
const baseUrl = 'https://vod.gz.baidubce.com/async/kling';
const referenceVideo = { type: 'feature_video', url: 'https://cdn.example/input.mp4' };
const image = { type: 'first_frame', url: 'https://cdn.example/image.png' };

function nativeIntent(model, decoder, body) {
  return plugin.native[decoder]({ params: { model }, body: { kind: 'json', value: body } });
}

function driver(intent, extra = {}) {
  return { model: intent.model, upstreamModel: intent.requestBody.model, requestBody: intent.requestBody, baseUrl: baseUrl + '/', apiKey: 'bce-v3/fake-key', ...extra };
}

function completedBody(entry = {}) {
  return { code: 0, data: [{ id: 'other', status: 'failed' }, { id: 'upstream', status: 'succeeded', outputs: [{ type: 'video', url: 'https://cdn.example/video.mp4', duration: '10.4' }], ...entry }] };
}

test('marketplace package matches manifest, LF bytes, and digests', () => {
  const index = JSON.parse(fs.readFileSync(new URL('index.json', root), 'utf8'));
  const entries = index.plugins.filter((entry) => entry.key === 'qianfan_kling');
  assert.equal(entries.length, 1);
  const entry = entries[0];
  assert.equal(entry.latest, plugin.meta.version);
  assert.deepEqual(entry.models, plugin.meta.models);
  assert.equal(entry.baseUrl, plugin.meta.baseUrl);
  assert.equal(plugin.meta.channelTypes, undefined);
  assert.deepEqual(plugin.meta.models, ['kling-3.0', 'kling-3.0-turbo', 'kling-3.0-omni', 'kling-4.0', 'kling-4.0-flash', 'kling-4.5-preview']);
  assert.deepEqual(plugin.meta.usageSchema.units, { type: 'number', unit: 'credit', description: { en: 'Kling credit unit price', zh: '可灵资源包单位单价' } });
  const version = entry.versions.find((item) => item.version === entry.latest);
  assert.equal(version.kind, 'task');
  assert.equal(entry.iconFile.path, 'plugins/tasks/qianfan_kling/1.0.0/icon.svg');
  assert.ok(fs.statSync(new URL(entry.iconFile.path, root)).size <= 512 * 1024);
  for (const file of [entry.iconFile, version, version.changelog, version.changelog.translations['zh-CN']]) {
    const bytes = fs.readFileSync(new URL(file.path, root));
    assert.equal(bytes.includes(0x0d), false, file.path);
    assert.equal(bytes.subarray(0, 3).equals(Buffer.from([0xef, 0xbb, 0xbf])), false, file.path);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), file.sha256, file.path);
  }
  assert.deepEqual(plugin.meta.routes.map((route) => route.path), ['/qianfan_kling/text-to-video/:model', '/qianfan_kling/image-to-video/:model', '/qianfan_kling/omni-video/:model', '/qianfan_kling/tasks']);
  assert.equal(plugin.meta.routes[3].taskIdParam, 'task_ids');
  assert.deepEqual(plugin.meta.protocols, [{ name: 'openai_responses', supports: ['stream', 'sync', 'background'] }, 'openai_video']);
});

test('native submissions preserve bodies, estimate each model, and encode polling IDs', () => {
  const cases = [
    ['kling-3.0', 'textToVideo', { prompt: 'cat', settings: { duration: 5, resolution: '1080p' } }, 4],
    ['kling-3.0', 'textToVideo', { prompt: 'cat', settings: { duration: 5, resolution: '1080p', audio: 'native' } }, 6],
    ['kling-3.0', 'textToVideo', { prompt: 'cat' }, 3],
    ['kling-3.0-turbo', 'textToVideo', { prompt: 'cat', settings: { duration: 5 } }, 4],
    ['kling-3.0-omni', 'omniVideo', { contents: [referenceVideo], settings: { duration: 5, resolution: '1080p' } }, 6],
    ['kling-4.0', 'textToVideo', { prompt: 'cat', settings: { duration: 10 } }, 15],
    ['kling-4.0', 'textToVideo', { prompt: 'cat' }, 45],
    ['kling-4.0', 'textToVideo', { prompt: 'cat', settings: { duration: 5, resolution: '4k', dynamic_range: 'hdr' } }, 20],
    ['kling-4.0', 'omniVideo', { contents: [{ type: 'element', id: 'character' }], settings: { duration: 10 } }, 36],
    ['kling-4.0-flash', 'imageToVideo', { contents: [image], settings: { duration: 5 } }, 3],
    ['kling-4.0-flash', 'textToVideo', { prompt: 'cat' }, 12],
    ['kling-4.5-preview', 'textToVideo', { prompt: 'cat', settings: { duration: 6, resolution: '480p' } }, 2.4],
    ['kling-4.5-preview', 'textToVideo', { prompt: 'cat' }, 67.5],
  ];
  const endpoints = { textToVideo: 'text-to-video', imageToVideo: 'image-to-video', omniVideo: 'omni-video' };
  for (const [model, decoder, body, units] of cases) {
    const original = structuredClone(body);
    const intent = nativeIntent(model, decoder, body);
    const ctx = driver(intent);
    const request = plugin.buildSubmitRequest(ctx);
    assert.equal(request.method, 'POST');
    assert.equal(request.url, baseUrl + '/' + endpoints[decoder] + '/' + model);
    assert.equal(request.headers.Authorization, 'Bearer bce-v3/fake-key');
    assert.deepEqual(request.body, original);
    assert.ok(Math.abs(plugin.extractUsage(ctx).units - units) < 1e-9, model);
    assert.equal(plugin.extractUsage({ ...ctx, usagePurpose: 'billing_ratios' }), null);
    const submitted = plugin.parseSubmitResponse(ctx, { body: { code: 0, data: { id: 'private/task' } } });
    assert.equal(submitted.taskId, 'private/task');
    assert.equal(submitted.state.model, model);
    assert.equal(plugin.buildQueryRequest({ ...ctx, taskId: submitted.taskId }).url, baseUrl + '/tasks?task_ids=private%2Ftask');
    assert.deepEqual(body, original);
  }
  const ctx = driver(nativeIntent('kling-4.0', 'textToVideo', { prompt: 'cat' }));
  assert.throws(() => plugin.parseSubmitResponse(ctx, { body: { code: 403, message: 'denied' } }), /denied/);
  assert.throws(() => plugin.parseSubmitResponse(ctx, { body: { code: 0, data: {} } }), /task id/);
  assert.throws(() => plugin.buildQueryRequest({ ...ctx, taskId: '' }), /task id/);
});

test('OpenAI Video and Responses use effective metadata and multipart references', () => {
  const cases = [
    ['openai_video', 'kling-4.0-flash', { kind: 'json', value: { prompt: 'cat', seconds: '5', input_reference: image.url } }, 'image-to-video', 3],
    ['openai_responses', 'kling-3.0', { kind: 'json', value: { input: [{ role: 'user', content: [{ type: 'input_text', text: 'cat' }, { type: 'input_image', image_url: image.url }] }], seconds: 5, metadata: { settings: { audio: 'native', resolution: '1080p' } } } }, 'image-to-video', 6],
    ['openai_video', 'kling-3.0-omni', { kind: 'json', value: { seconds: 5, metadata: { contents: [referenceVideo] } } }, 'omni-video', 4.5],
    ['openai_video', 'kling-4.0', { kind: 'json', value: { prompt: 'cat', seconds: 5, metadata: { duration: 999, settings: { duration: 999 } } } }, 'text-to-video', 7.5],
    ['openai_video', 'kling-4.0-flash', { kind: 'multipart', fields: { prompt: ['cat'], seconds: ['5'] }, files: [{ field: 'input_reference', ref: 'request_file:input_reference' }] }, 'image-to-video', 3],
  ];
  for (const [protocol, model, body, endpoint, units] of cases) {
    const intent = plugin.protocols[protocol].decodeRequest({ model, body });
    assert.equal(intent.model, model);
    assert.equal(intent.requestBody.endpoint, endpoint);
    assert.ok(Math.abs(plugin.extractUsage(driver(intent)).units - units) < 1e-9);
    if (body.kind === 'multipart') {
      assert.deepEqual(intent.requestBody.body.contents[1].url, { __fileRef: 'request_file:input_reference', encoding: 'dataUrl', maxBytes: 10485760 });
    }
  }
  const body = { prompt: 'a character walks', seconds: 5, size: '1920x1080', metadata: { contents: [{ type: 'element', id: 'video-character' }] } };
  const original = structuredClone(body);
  const intent = plugin.protocols.openai_video.decodeRequest({ model: 'alias', upstreamModel: 'kling-4.0', body: { kind: 'json', value: body } });
  assert.equal(intent.model, 'alias');
  assert.equal(intent.requestBody.model, 'kling-4.0');
  assert.equal(intent.requestBody.endpoint, 'omni-video');
  assert.equal(intent.requestBody.body.settings.aspect_ratio, '16:9');
  assert.deepEqual(intent.requestBody.body.contents, [{ type: 'prompt', text: body.prompt }, ...body.metadata.contents]);
  assert.deepEqual(body, original);
});

test('duration, unsupported operations, callbacks, and metadata cannot bypass validation', () => {
  for (const duration of [0, -1, 3.5, 31, null, false, 1e30]) {
    assert.throws(() => nativeIntent('kling-4.0', 'textToVideo', { prompt: 'cat', settings: { duration } }), /duration/);
  }
  const cases = [
    ['kling-4.0-flash', 'textToVideo', { prompt: 'cat', settings: { duration: 21 } }, /duration/],
    ['kling-4.0-flash', 'textToVideo', { prompt: 'cat', settings: { resolution: '1080p' } }, /resolution/],
    ['kling-4.0', 'textToVideo', { prompt: 'cat', settings: { resolution: '720p', dynamic_range: 'hdr' } }, /dynamic range/],
    ['kling-4.0', 'textToVideo', { prompt: 'cat', options: { callback_url: 'https://client.example/hook' } }, /callback_url/],
    ['kling-4.0', 'textToVideo', { prompt: 'cat', options: { external_task_id: 'custom' } }, /external_task_id/],
    ['kling-4.0', 'textToVideo', { prompt: 'cat', duration: -1 }, /settings.duration/],
    ['kling-4.0', 'textToVideo', { prompt: 'cat', n: 100000 }, /native Kling field/],
    ['kling-3.0', 'imageToVideo', { contents: [{ type: 'prompt', text: 'cat' }] }, /requires an image/],
    ['kling-4.5-preview', 'omniVideo', { contents: [{ type: 'prompt', text: 'cat' }] }, /does not support omni-video/],
    ['kling-3.0-omni', 'omniVideo', { contents: [referenceVideo], settings: { audio: 'native' } }, /native audio/],
    ['../kling-4.0', 'textToVideo', { prompt: 'cat' }, /unsupported/],
  ];
  for (const [model, decoder, body, message] of cases) assert.throws(() => nativeIntent(model, decoder, body), message);
  for (const body of [
    { kind: 'json', value: { prompt: 'cat', metadata: { settings: { duration: 1e30 } } } },
    { kind: 'multipart', fields: { seconds: ['5', '10'] } },
    { kind: 'json', value: { prompt: 'cat', seconds: false } },
  ]) assert.throws(() => plugin.protocols.openai_video.decodeRequest({ model: 'kling-4.0', body }));
  assert.throws(() => plugin.protocols.openai_responses.decodeRequest({ model: 'kling-4.0', body: { kind: 'multipart' } }), /JSON body required/);
  const intent = nativeIntent('kling-4.0', 'textToVideo', { prompt: 'cat', settings: { duration: 10 } });
  const changed = { ...intent.requestBody, body: { ...intent.requestBody.body, settings: { duration: 999 } } };
  assert.throws(() => plugin.buildSubmitRequest(driver(intent, { requestBody: changed })), /duration/);
  assert.throws(() => plugin.extractUsage(driver(intent, { requestBody: changed })), /duration/);
  assert.throws(() => plugin.buildSubmitRequest(driver(intent, { upstreamModel: 'kling-4.0-flash', requestBody: { ...intent.requestBody, body: { prompt: 'cat', settings: { resolution: '4k' } } } })), /resolution/);
});

test('settlement preserves measured zero, rejects malformed deductions, and saturates positive quantities', () => {
  const state = { model: 'kling-4.0', resolution: '1080p', audio: 'native', hdr: false, duration: 30, explicitDuration: false, hasVideo: false };
  const referenceState = { ...state, duration: 10, explicitDuration: true, hasVideo: true };
  const cases = [
    [{ billing: [{ charge_type: 'unit', package_type: 'video', amount: '15' }] }, state, 15],
    [{ billing: [{ charge_type: 'cash', currency: 'CNY', amount: '1.5', list_price: '15' }] }, state, 15],
    [{ billing: [{ charge_type: 'unit', amount: '5' }, { charge_type: 'cash', currency: 'CNY', amount: '1', list_price: '10' }] }, state, 15],
    [{ billing: [{ charge_type: 'unit', amount: '0' }] }, state, 0],
    [{ usage: { output_duration: '10', input_duration: '0' } }, state, 15],
    [{}, state, null],
    [{ billing: [{ charge_type: 'unit', amount: '-15' }], usage: { output_duration: '10' } }, state, null],
    [{ billing: [{ charge_type: 'unit', amount: '15foo' }] }, state, null],
    [{ billing: [{ charge_type: 'cash', currency: 'USD', list_price: '15' }] }, state, null],
    [{ billing: [{ charge_type: 'unit', package_type: 'image', amount: '15' }] }, state, null],
    [{ billing: [{ charge_type: 'unit', amount: '9'.repeat(400) }] }, state, Number.MAX_SAFE_INTEGER],
    [{ usage: { output_duration: '10', input_duration: '15' } }, referenceState, 22.5],
    [{ usage: { output_duration: '10' } }, referenceState, null],
    [{ usage: { output_duration: '10' } }, { ...state, explicitDuration: true, duration: 5 }, 15],
    [{}, { ...state, model: 'kling-3.0', resolution: '720p', audio: 'off', duration: 5 }, 3],
  ];
  for (const [entry, savedState, units] of cases) {
    const body = completedBody(entry);
    const ctx = { taskId: 'upstream', state: savedState };
    const result = plugin.parseTaskResult(ctx, body);
    assert.equal(result.status, 'SUCCESS');
    assert.deepEqual(plugin.extractUsageOnComplete(ctx, result, body), units === null ? null : { units });
  }
});

test('polling matches the upstream ID and does not invent success or progress', () => {
  for (const [status, expected] of [['submitted', 'SUBMITTED'], ['processing', 'IN_PROGRESS'], ['failed', 'FAILURE'], ['constructor', 'UNKNOWN']]) {
    const body = completedBody({ status });
    const ctx = { taskId: 'upstream' };
    const result = plugin.parseTaskResult(ctx, body);
    assert.equal(result.status, expected);
    assert.equal(plugin.extractUsageOnComplete(ctx, result, body), null);
  }
  for (const body of [
    { code: 0, data: [{ id: 'different', status: 'succeeded' }] },
    { code: 403, message: 'forbidden', data: [{ id: 'upstream', status: 'processing' }] },
    completedBody({ outputs: [] }),
  ]) assert.equal(plugin.parseTaskResult({ taskId: 'upstream' }, body).status, 'UNKNOWN');
});

test('renderers use public IDs and artifact downloads never carry the Baidu key', () => {
  const task = { task_id: 'public-task', status: 'SUCCESS', data: { code: 0, data: [completedBody().data[1]] } };
  assert.equal(plugin.native.tasks({}, task).data[0].id, 'public-task');
  assert.equal(plugin.native.created({}, task).data.id, 'public-task');
  assert.equal(plugin.protocols.openai_video.render({}, task).id, 'public-task');
  assert.equal(plugin.protocols.openai_video.render({}, task).status, 'completed');
  assert.deepEqual(plugin.listArtifacts(task), [{ key: 'video', type: 'video' }]);
  const request = plugin.buildContentRequest({ artifactKey: 'video', data: task.data, apiKey: 'secret', clientRequest: { method: 'HEAD' } });
  assert.equal(request.url, 'https://cdn.example/video.mp4');
  assert.equal(request.method, 'HEAD');
  assert.equal(request.credentialless, true);
  assert.equal(request.headers, undefined);
  assert.throws(() => plugin.buildContentRequest({ artifactKey: 'unknown', data: task.data }), /artifact_not_found/);
  assert.throws(() => plugin.buildQueryRequest({ taskId: 'id', apiKey: 'secret\r\nInjected: value' }), (error) => !error.message.includes('secret'));
  const failed = { ...task, status: 'FAILURE', fail_reason: 'content rejected' };
  assert.equal(plugin.protocols.openai_video.render({}, failed).error.message, 'content rejected');
});

test('Responses escapes artifact URLs and emits each terminal event once', () => {
  const ctx = { artifacts: { video: { url: 'https://gateway.example/content?x=1&y="quoted"' } } };
  const task = { status: 'SUCCESS', progress: '100%' };
  const final = plugin.protocols.openai_responses.renderFinal(ctx, task);
  assert.equal(final.output[0].content[0].text, '<video controls src="https://gateway.example/content?x=1&amp;y=&quot;quoted&quot;"></video>');
  const events = plugin.protocols.openai_responses.renderEvents(ctx, task, null);
  assert.equal(events.done, true);
  assert.deepEqual(events.events, [{ type: 'output', data: final.output[0].content[0].text }]);
  assert.deepEqual(plugin.protocols.openai_responses.renderEvents(ctx, task, events.state).events, []);
  const progress = plugin.protocols.openai_responses.renderEvents({}, { status: 'IN_PROGRESS', progress: '50%' }, null);
  assert.equal(progress.done, false);
  assert.equal(progress.events[0].progress, 50);
  assert.deepEqual(plugin.protocols.openai_responses.renderEvents({}, { status: 'IN_PROGRESS', progress: '50%' }, progress.state).events, []);
  const failed = plugin.protocols.openai_responses.renderEvents({}, { status: 'FAILURE', fail_reason: 'content rejected' }, null);
  assert.equal(failed.done, true);
  assert.equal(failed.events[0].type, 'error');
  assert.equal(failed.events[0].message, 'content rejected');
});
