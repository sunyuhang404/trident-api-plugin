import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import test from 'node:test';

const pluginPath = new URL('../plugins/tasks/translation/0.2.2/plugin.js', import.meta.url);
const bytes = fs.readFileSync(pluginPath);
const plugin = await import('data:text/javascript;base64,' + bytes.toString('base64'));
const project = 'test-project';
const parent = 'projects/' + project + '/locations/us-central1';
const operationName = parent + '/operations/op-1';
const originTaskId = 'gateway-origin-1';
function ownedOrigin(name = operationName, version = 'v3') {
  return { taskId: originTaskId, upstreamTaskId: name, action: version + '.projects.locations.batchTranslateText', status: 'IN_PROGRESS', data: null };
}
const config = {
  project,
  allowResourceManagement: true,
  allowPaidAsync: true,
  allowOperationCancellation: true,
  storagePrefixes: ['gs://documents/'],
  outputCharacterReservation: 30000,
  batchSourceCharacterReservation: 100000,
  documentPageReservation: 300,
  documentCharacterReservation: 100000,
  batchPageReservation: 1000,
  trainingHourReservation: 12,
};

function textRequest(extra = {}) {
  return {
    method: 'v3.projects.locations.translateText',
    params: { parent },
    body: { contents: ['Hello'], targetLanguageCode: 'zh-CN', ...extra },
  };
}

function context(envelope, overrides = {}) {
  const intent = plugin.native.invoke({ body: { kind: 'json', value: envelope } });
  return {
    model: intent.model,
    upstreamModel: intent.model,
    requestBody: intent.requestBody,
    action: intent.action,
    publicTaskId: 'gateway-task-1',
    baseUrl: 'https://translation.googleapis.com',
    auth: { authHeader: 'Bearer fake-test-token', projectId: project },
    authHeader: 'Bearer fake-test-token',
    config,
    originTasks: intent.originTaskIds ? [ownedOrigin(operationName, envelope.method.split('.')[0])] : [],
    ...overrides,
  };
}

function submit(envelope, body, overrides) {
  const ctx = context(envelope, overrides);
  const descriptor = plugin.buildSubmitRequest(ctx);
  const facts = plugin.extractUsage(ctx);
  const parsed = plugin.parseSubmitResponse(ctx, { statusCode: 200, headers: {}, body });
  const query = { ...ctx, taskId: parsed.taskId, state: parsed.state };
  return { ctx, descriptor, facts, parsed, query };
}

function requestFor(method) {
  const params = {};
  const query = {};
  for (const [name, schema] of Object.entries(method.parameters)) {
    if (schema.location === 'path') {
      params[name] = schema.pattern.replace(/^\^|\$$/g, '').replace(/\[\^\/\]\+/g, 'id').replace('projects/id', 'projects/' + project).replace('locations/id', 'locations/us-central1');
    } else if (schema.required) {
      query[name] = schema.repeated ? ['Hello'] : name === 'target' ? 'zh-CN' : 'value';
    }
  }
  let body = {};
  const action = method.id.split('.').at(-1);
  if (action === 'translateText') body = { contents: ['Hello'], targetLanguageCode: 'zh-CN' };
  if (action === 'detectLanguage') body = { content: 'Hello' };
  if (action === 'romanizeText') body = { contents: ['こんにちは'] };
  if (action === 'adaptiveMtTranslate') body = { content: ['Hello'], dataset: parent + '/adaptiveMtDatasets/dataset-1' };
  if (action === 'refineText') body = { refinementEntries: [{ sourceText: 'Hello', originalTranslation: '你好' }] };
  if (action === 'translateDocument') body = { documentInputConfig: { mimeType: 'application/pdf', gcsSource: { inputUri: 'gs://documents/test.pdf' } } };
  if (action === 'batchTranslateText' || action === 'batchTranslateDocument') body = {
    targetLanguageCodes: ['zh-CN', 'ja'],
    inputConfigs: [{ mimeType: action === 'batchTranslateText' ? 'text/plain' : 'application/pdf', gcsSource: { inputUri: 'gs://documents/test.pdf' } }],
  };
  if (method.id.includes('.models.create')) body = { dataset: parent + '/datasets/dataset-1', displayName: 'Model' };
  if (method.id.startsWith('v2.') && method.method === 'POST') body = { q: ['Hello'], target: 'zh-CN' };
  const envelope = { method: method.id, params, query };
  if (method.id.includes('.operations.') && !method.id.endsWith('.list')) {
    delete params.name;
    envelope.originTaskId = originTaskId;
  }
  if (method.request) envelope.body = body;
  return envelope;
}

function operation(extra = {}) {
  return { name: operationName, ...extra };
}

function batchRequest(action = 'batchTranslateText', extra = {}) {
  return {
    method: 'v3.projects.locations.' + action,
    params: { parent },
    body: { targetLanguageCodes: ['zh-CN', 'ja'], inputConfigs: [{ mimeType: 'text/plain', gcsSource: { inputUri: 'gs://documents/input.tsv' } }], ...extra },
  };
}

function deepFreeze(value) {
  if (value && typeof value === 'object') {
    for (const member of Object.values(value)) deepFreeze(member);
    Object.freeze(value);
  }
  return value;
}

test('marketplace files publish the exact LF source and matching release metadata', () => {
  assert.equal(bytes.includes(13), false);
  assert.equal(bytes.subarray(0, 3).toString('hex') === 'efbbbf', false);
  const index = JSON.parse(fs.readFileSync(new URL('../index.json', import.meta.url), 'utf8'));
  const entry = index.plugins.find(item => item.key === 'translation');
  assert.ok(entry);
  assert.equal(entry.latest, plugin.meta.version);
  assert.deepEqual(entry.models, plugin.meta.models);
  const release = entry.versions.find(item => item.version === plugin.meta.version);
  assert.equal(release.sha256, crypto.createHash('sha256').update(bytes).digest('hex'));
  assert.equal(release.path, 'plugins/tasks/translation/' + plugin.meta.version + '/plugin.js');
  for (const document of [release.readme, release.changelog, release.readme.translations['zh-CN'], release.changelog.translations['zh-CN']]) {
    const data = fs.readFileSync(new URL('../' + document.path, import.meta.url));
    assert.equal(data.includes(13), false);
    assert.equal(document.sha256, crypto.createHash('sha256').update(data).digest('hex'));
    if (document.path.includes('CHANGELOG')) {
      if (/^### Migration$/m.test(data.toString('utf8'))) assert.match(data.toString('utf8'), /^### Migration\n\n- \S/m, 'Migration must be an unordered list, not a paragraph');
      if (document === release.changelog) assert.match(data.toString('utf8'), /^translations:\n  zh-CN: CHANGELOG\.zh-CN\.md$/m);
    }
  }
});

test('all 77 official method records preserve routing; project-wide Operation listing fails closed', () => {
  assert.equal(new Set(plugin.API_METHODS.map(method => method.id)).size, 77);
  assert.deepEqual(['v3', 'v3beta1', 'v2'].map(version => plugin.API_METHODS.filter(method => method.id.startsWith(version + '.')).length), [51, 21, 5]);
  const actions = new Set();
  const stableActions = {
    'v3.projects.locations.adaptiveMtDatasets.list': 'v3.p.l.amd.list',
    'v3.projects.locations.getSupportedLanguages': 'v3.p.l.getSupportedLanguages',
    'v3beta1.projects.locations.detectLanguage': 'v3beta1.p.l.detectLanguage',
    'v3beta1.projects.locations.getSupportedLanguages': 'v3beta1.p.l.getSupportedLanguages',
    'v3beta1.projects.locations.glossaries.list': 'v3beta1.p.l.glossaries.list',
  };
  for (const method of plugin.API_METHODS) {
    const envelope = requestFor(method);
    if (method.id.includes('.operations.') && method.id.endsWith('.list')) {
      assert.throws(() => context(envelope), /Project-wide Operation listing/);
      continue;
    }
    const ctx = context(envelope);
    const request = plugin.buildSubmitRequest(ctx);
    assert.ok(ctx.action.length <= 40, method.id);
    assert.equal(actions.has(ctx.action), false, method.id);
    actions.add(ctx.action);
    assert.equal(request.action, ctx.action, method.id);
    assert.equal(ctx.requestBody.method, method.id);
    if (method.id.length <= 40) assert.equal(ctx.action, method.id);
    if (stableActions[method.id]) assert.equal(ctx.action, stableActions[method.id]);
    let expectedPath = method.path.replace(/\{\+?(\w+)\}/g, (_, key) => (method.id.includes('.operations.') ? operationName : envelope.params[key]).split('/').map(encodeURIComponent).join('/'));
    if (/^(?:v3|v3beta1)\.projects\.(?:translateText|detectLanguage|romanizeText|getSupportedLanguages)$/.test(method.id)) expectedPath = expectedPath.replace("projects/" + project, "projects/" + project + "/locations/us-central1");
    const suffix = Object.keys(envelope.query).length ? '?' + Object.entries(envelope.query).flatMap(([key, value]) => (Array.isArray(value) ? value : [value]).map(item => encodeURIComponent(key) + '=' + encodeURIComponent(item))).join('&') : '';
    assert.equal(request.url, 'https://translation.googleapis.com/' + expectedPath + suffix, method.id);
    assert.equal(request.method, method.method, method.id);
    assert.equal(Object.hasOwn(request, 'body'), method.request, method.id);
    if (method.request) assert.deepEqual(request.body, envelope.body, method.id);
    assert.equal(request.headers.Authorization, 'Bearer fake-test-token', method.id);
    assert.equal(ctx.model, 'google-translation', method.id);
    assert.equal(request.model, undefined, method.id);
    assert.equal(request.rewriteModel, undefined, method.id);
  }
  assert.equal(actions.size, 75);
  const catalogue = plugin.native.methods();
  assert.equal(catalogue.compatibility, 'invoke-wrapper');
  assert.equal(catalogue.host_upgrade_required, true);
  assert.equal(plugin.meta.auth.type, 'oauth2_jwt');
  assert.deepEqual(plugin.meta.routes.map(route => route.type), ['submit', 'query', 'read']);
});

test('sync NMT counts Unicode codepoints once and preserves zero, false and Google model fields', () => {
  const model = parent + '/models/general/nmt';
  const body = { translations: [{ translatedText: '你好' }, { translatedText: '再见' }], glossaryTranslations: [{ translatedText: '您好' }, { translatedText: '再见' }] };
  const input = textRequest({ contents: ['A😀中', 'e\u0301 '], model, transliterationConfig: { enableTransliteration: false }, optionalZero: 0 });
  deepFreeze(input);
  const sent = submit(input, body);
  assert.equal(sent.facts.nmt_characters, 6);
  assert.equal(sent.facts.llm_input_characters, 0);
  assert.equal(sent.descriptor.body.model, model);
  assert.equal(sent.descriptor.body.optionalZero, 0);
  assert.equal(sent.descriptor.body.transliterationConfig.enableTransliteration, false);
  assert.equal(sent.parsed.immediate.status, 'SUCCESS');
  assert.equal(sent.parsed.taskId, 'gateway-task-1');
  const completed = plugin.extractUsageOnComplete(sent.query, sent.parsed.immediate, sent.parsed.taskData);
  assert.equal(completed.nmt_characters, 6);
  assert.deepEqual(plugin.native.invoked({}, { task_id: 'public-id', status: 'SUCCESS', data: sent.parsed.taskData }).data, body);
  assert.equal(Object.hasOwn(plugin.native.invoked({}, { task_id: 'public-id', status: 'SUCCESS', data: sent.parsed.taskData }), 'error'), false);
  assert.deepEqual(plugin.native.task({}, { task_id: 'public-id', status: 'SUCCESS', data: body }).data, body);
  assert.equal(plugin.extractUsage({ ...sent.ctx, usagePurpose: 'billing_ratios' }), null);
});

test('LLM and adaptive output facts use the completed payload, not a client estimate or glossary duplicates', () => {
  const cases = [
    [textRequest({ contents: ['hello'], model: parent + '/models/general/translation-llm' }), 'llm_input_characters', 'llm_output_characters'],
    [{ method: 'v3.projects.locations.adaptiveMtTranslate', params: { parent }, body: { content: ['hello'], dataset: parent + '/adaptiveMtDatasets/d' } }, 'adaptive_input_characters', 'adaptive_output_characters'],
  ];
  for (const [envelope, input, output] of cases) {
    const body = { translations: [{ translatedText: '你好😀' }], glossaryTranslations: [{ translatedText: '您好😀' }] };
    const sent = submit(envelope, body);
    assert.equal(sent.facts[input], 5);
    assert.equal(sent.facts[output], 30000);
    const usage = plugin.extractUsageOnComplete(sent.query, sent.parsed.immediate, sent.parsed.taskData);
    assert.equal(usage[output], 3);
    assert.equal(plugin.extractUsageOnComplete(sent.query, { status: 'SUCCESS' }, { translations: [] })[output], undefined);
    assert.equal(plugin.extractUsageOnComplete(sent.query, { status: 'SUCCESS' }, { translations: [{ translatedText: '' }] })[output], 0);
  }
});

test('detection, romanization, refinement and custom models expose separate billing subjects', () => {
  const cases = [
    [{ method: 'v3.projects.locations.detectLanguage', params: { parent }, body: { content: '中😀' } }, { languages: [{ languageCode: 'zh' }] }, 'nmt_characters', 2],
    [{ method: 'v3.projects.locations.romanizeText', params: { parent }, body: { contents: ['中文'] } }, { romanizations: [{ romanizedText: 'zhong wen' }] }, 'romanization_characters', 2],
    [textRequest({ model: parent + '/models/model-id' }), { translations: [{ translatedText: '你好' }] }, 'automl_characters', 5],
  ];
  for (const [envelope, body, field, expected] of cases) assert.equal(submit(envelope, body).facts[field], expected);
  const sent = submit({ method: 'v3.projects.locations.refineText', params: { parent }, body: { refinementEntries: [{ sourceText: 'Hi😀', originalTranslation: '你好' }] } }, { refinedTranslations: ['您好😀'] });
  assert.equal(sent.facts.refinement_input_characters, 5);
  assert.equal(plugin.extractUsageOnComplete(sent.query, sent.parsed.immediate, sent.parsed.taskData).refinement_output_characters, 3);
});

test('v2 supports GET repeated query values and POST JSON without inventing a v3 resource path', () => {
  const get = context({ method: 'v2.translations.list', query: { q: ['A B', '中😀'], target: 'ja', format: 'text' } });
  assert.equal(plugin.buildSubmitRequest(get).url, 'https://translation.googleapis.com/language/translate/v2?q=A%20B&q=%E4%B8%AD%F0%9F%98%80&target=ja&format=text');
  assert.equal(plugin.extractUsage(get).nmt_characters, 5);
  const post = context({ method: 'v2.detections.detect', body: { q: ['Hello'] } });
  assert.equal(plugin.buildSubmitRequest(post).method, 'POST');
  assert.equal(plugin.extractUsage(post).nmt_characters, 5);
  assert.equal(plugin.extractUsage(context({ method: 'v2.translations.translate', body: { q: ['a'.repeat(50000)], target: 'ja' } })).nmt_characters, 50000);
  assert.throws(() => plugin.extractUsage(context({ method: 'v2.translations.translate', body: { q: ['😀'.repeat(25001)], target: 'ja' } })), /100000 UTF-8 bytes/);
  const list = plugin.buildSubmitRequest(context({ method: 'v2.languages.list', query: { target: 'zh-CN' } }));
  assert.equal(Object.hasOwn(list, 'body'), false);
});

test('resource mutation, empty-body cancellation, delete and wait stay distinct HTTP operations', () => {
  const cases = [
    ['v3.projects.locations.operations.cancel', 'POST', {}, ':cancel'],
    ['v3.projects.locations.operations.delete', 'DELETE', undefined, ''],
    ['v3.projects.locations.operations.wait', 'POST', { timeout: '10s' }, ':wait'],
  ];
  for (const [method, verb, body, suffix] of cases) {
    const envelope = { method, originTaskId };
    if (body) envelope.body = body;
    const sent = submit(envelope, method.endsWith('.wait') ? operation() : {});
    assert.equal(sent.descriptor.method, verb);
    assert.equal(sent.descriptor.url, 'https://translation.googleapis.com/v3/' + operationName + suffix);
    assert.equal(sent.parsed.immediate.status, 'SUCCESS');
    assert.ok(Object.values(sent.facts).every(value => value === 0));
  }
  const get = submit({ method: 'v3.projects.locations.operations.get', originTaskId }, operation({ done: false }));
  assert.equal(get.parsed.immediate.status, 'SUCCESS', 'An operation read is a successful snapshot, not a second billable job');
});

test('tracked operations preserve Google names, poll the correct version, and accept raw host snapshots', () => {
  const envelope = { ...batchRequest(), method: 'v3beta1.projects.locations.batchTranslateText' };
  const sent = submit(envelope, operation());
  assert.equal(sent.parsed.immediate, undefined);
  assert.equal(sent.parsed.taskId, operationName);
  assert.equal(plugin.buildQueryRequest(sent.query).url, 'https://translation.googleapis.com/v3beta1/' + operationName);
  assert.equal(plugin.parseTaskResult(sent.query, operation()).status, 'IN_PROGRESS');
  const body = operation({ done: true, response: { translatedCharacters: '1234' } });
  assert.equal(plugin.parseTaskResult(sent.query, body).status, 'SUCCESS');
  const view = plugin.native.task({}, { task_id: 'public-task', status: 'SUCCESS', data: body });
  assert.equal(view.task_id, 'public-task');
  assert.equal(view.data.name, operationName);
  assert.equal(view.data.response.translatedCharacters, '1234');
  assert.equal(plugin.parseTaskResult(sent.query, {}).status, 'UNKNOWN');
  assert.equal(plugin.parseTaskResult(sent.query, operation({ done: 'true' })).status, 'UNKNOWN');
  assert.equal(plugin.parseTaskResult(sent.query, operation({ done: true })).status, 'UNKNOWN');
  assert.equal(plugin.parseTaskResult(sent.query, operation({ name: parent + '/operations/different' })).status, 'UNKNOWN');
});

test('batch text settles upstream translated characters without multiplying the language count twice', () => {
  const sent = submit(batchRequest(), operation());
  assert.equal(sent.facts.nmt_characters, 200000);
  for (const [value, expected] of [['123', 123], [0, 0], ['0', 0], [2147483647, 2147483647]]) {
    const body = operation({ done: true, response: { translatedCharacters: value, totalCharacters: '999999' } });
    assert.deepEqual(plugin.extractUsageOnComplete(sent.query, { status: 'SUCCESS' }, body), { nmt_characters: expected });
  }
  for (const invalid of [-1, 0.5, '1.5', 'NaN', '9007199254740993', Infinity, null]) {
    assert.deepEqual(plugin.extractUsageOnComplete(sent.query, { status: 'SUCCESS' }, operation({ done: true, response: { translatedCharacters: invalid } })), {});
  }
  assert.deepEqual(plugin.extractUsageOnComplete(sent.query, { status: 'SUCCESS' }, operation({ done: true, response: {} })), {}, 'Unknown usage preserves the reservation, not a fabricated zero');
  assert.deepEqual(plugin.extractUsageOnComplete(sent.query, { status: 'SUCCESS' }, operation({ done: true, response: { '@type': 'type.googleapis.com/google.cloud.translation.v3.BatchTranslateResponse' } })), { nmt_characters: 0 });
  assert.deepEqual(plugin.extractUsageOnComplete(sent.query, { status: 'SUCCESS' }, operation({ done: true, response: { '@type': 'type.googleapis.com/google.cloud.translation.v3.Model' } })), {});
});

test('cancelled and failed batches stay FAILURE while exposing valid nonzero partial-usage facts', () => {
  const sent = submit(batchRequest(), operation());
  for (const code of [1, 13]) {
    const body = operation({ done: true, error: { code, message: code === 1 ? 'Cancelled' : 'Internal failure' }, metadata: { translatedCharacters: '321', totalCharacters: '1000' } });
    const result = plugin.parseTaskResult(sent.query, body);
    assert.equal(result.status, 'FAILURE');
    assert.deepEqual(plugin.extractUsageOnComplete(sent.query, result, body), { nmt_characters: 321 });
  }
});

test('documents distinguish XLSX characters from pages and batch billable counters from all text', () => {
  const spreadsheet = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  for (const [mimeType, field, expected] of [['application/pdf', 'nmt_document_pages', 300], [spreadsheet, 'nmt_characters', 100000]]) {
    const sent = submit({ method: 'v3.projects.locations.translateDocument', params: { parent }, body: { documentInputConfig: { mimeType, content: 'ZmlsZQ==' } } }, { documentTranslation: { byteStreamOutputs: ['cmVzdWx0'] } });
    assert.equal(sent.facts[field], expected);
    assert.deepEqual(plugin.extractUsageOnComplete(sent.query, sent.parsed.immediate, sent.parsed.taskData), {}, 'The sync response supplies no actual page/character count');
    assert.equal(sent.parsed.taskData.billingEvidence, 'reservation');
  }
  const sent = submit(batchRequest('batchTranslateDocument', { inputConfigs: [{ mimeType: 'application/pdf', gcsSource: { inputUri: 'gs://documents/doc.pdf' } }, { mimeType: spreadsheet, gcsSource: { inputUri: 'gs://documents/doc.xlsx' } }] }), operation());
  assert.equal(sent.facts.nmt_document_pages, 2000);
  assert.equal(sent.facts.nmt_characters, 200000);
  const body = operation({ done: true, response: { totalBillablePages: '4', totalBillableCharacters: '80', translatedCharacters: '999999', translatedPages: '10' } });
  assert.deepEqual(plugin.extractUsageOnComplete(sent.query, { status: 'SUCCESS' }, body), { nmt_document_pages: 4, nmt_characters: 80 });
  assert.deepEqual(plugin.extractUsageOnComplete(sent.query, { status: 'SUCCESS' }, operation({ done: true, response: { '@type': 'type.googleapis.com/google.cloud.translation.v3.BatchTranslateDocumentResponse', totalBillablePages: '4' } })), { nmt_document_pages: 4, nmt_characters: 0 });
});

test('mixed batch models and training do not invent an actual-usage split or training hours', () => {
  const mixed = submit(batchRequest('batchTranslateText', { models: { ja: parent + '/models/custom' } }), operation());
  assert.equal(mixed.facts.nmt_characters, 100000);
  assert.equal(mixed.facts.automl_characters, 100000);
  assert.deepEqual(plugin.extractUsageOnComplete(mixed.query, { status: 'SUCCESS' }, operation({ done: true, response: { translatedCharacters: '30' } })), {});
  const training = submit({ method: 'v3.projects.locations.models.create', params: { parent }, body: { dataset: parent + '/datasets/d' } }, operation());
  assert.equal(training.facts.training_hours, 12);
  assert.deepEqual(plugin.extractUsageOnComplete(training.query, { status: 'SUCCESS' }, operation({ done: true, response: { name: parent + '/models/m' } })), {});
});

test('untrusted API methods, origins, headers, projects and escaped paths cannot use channel credentials', () => {
  for (const method of ['https://attacker.example/', 'v3.projects.locations.notARealMethod', '__proto__']) {
    assert.throws(() => context({ method }), /Unknown Translation API method/);
  }
  for (const baseUrl of ['http://translation.googleapis.com', 'https://attacker.example', 'https://translation.googleapis.com.attacker.example', 'https://fake@translation.googleapis.com', 'https://translation.googleapis.com/path']) {
    assert.throws(() => plugin.buildSubmitRequest(context(textRequest(), { baseUrl })), /official Google HTTPS/);
  }
  for (const name of ['projects/other/locations/global', parent + '/..', parent.replace('locations', '%2flocations'), parent + '?key=secret', parent + '\\x']) {
    assert.throws(() => plugin.buildSubmitRequest(context({ ...textRequest(), params: { parent: name } })), /project|resource|format/);
  }
  assert.throws(() => plugin.buildSubmitRequest(context(textRequest({ model: 'projects/other/locations/global/models/general/nmt' }))), /Resource project/);
  for (const key of ['key', 'access_token', 'oauth_token', 'Authorization', 'endpoint']) {
    assert.throws(() => context({ ...textRequest(), query: { [key]: 'secret' } }), /Unsupported query parameter/);
  }
  assert.throws(() => context({ ...textRequest(), headers: { Authorization: 'evil' } }), /Unsupported invoke member/);
  assert.throws(() => context({ ...textRequest(), query: { fields: 'translations' } }), /Partial responses/);
  assert.throws(() => plugin.buildSubmitRequest(context(textRequest(), { authHeader: '', auth: {}, apiKey: '{"private_key":"do-not-use"}' })), /service-account project|OAuth Bearer token/);
});

test('text stays opaque and channel-defined project, quota project and storage scopes are respected', () => {
  const text = textRequest({ contents: ['projects/another-project/resource', 'gs://private-bucket/data'] });
  assert.doesNotThrow(() => plugin.buildSubmitRequest(context(text)));
  const crossProject = textRequest({ model: 'projects/allowed-project/locations/global/models/custom' });
  assert.throws(() => plugin.buildSubmitRequest(context(crossProject, { config: { ...config, resourceProjects: ['allowed-project'] } })), /Resource project/);
  const scoped = plugin.buildSubmitRequest(context(textRequest(), { config: { ...config, quotaProject: 'quota-project' } }));
  assert.equal(scoped.headers['X-Goog-User-Project'], 'quota-project');
  const fallback = plugin.buildSubmitRequest(context(textRequest(), { config: { ...config, project: '' } }));
  assert.match(fallback.url, /test-project/);
  for (const uri of ['gs://documents-other/data.tsv', 'gs://documents/private/data.tsv', 'gs://documents/public/../private/data.tsv', 'gs://documents/public/%2e%2e/private/data.tsv', 'gs://documents/public/file.tsv?redirect=private']) {
    const envelope = batchRequest('batchTranslateText', { inputConfigs: [{ gcsSource: { inputUri: uri } }] });
    assert.throws(() => plugin.buildSubmitRequest(context(envelope, { config: { ...config, storagePrefixes: ['gs://documents/public/'] } })), /Storage URI/);
  }
  assert.throws(() => plugin.buildQueryRequest({ ...context(textRequest()), taskId: 'projects/other/locations/global/operations/op', state: { method: 'v3.projects.locations.batchTranslateText' } }), /channel project/);
});

test('dangerous operations and unbounded or missing billing reservations fail closed', () => {
  const configDefaults = Object.fromEntries(Object.entries(plugin.meta.channelConfig.properties).map(([key, value]) => [key, value.default]));
  assert.throws(() => plugin.extractUsage(context(batchRequest(), { config: { ...configDefaults, project, storagePrefixes: config.storagePrefixes } })), /Paid asynchronous/);
  assert.throws(() => plugin.buildSubmitRequest(context({ method: 'v3.projects.locations.operations.cancel', originTaskId }, { config: { ...config, allowOperationCancellation: false } })), /channel opt-in/);
  assert.throws(() => plugin.buildSubmitRequest(context({ method: 'v3.projects.locations.glossaries.create', params: { parent }, body: {} }, { config: { ...config, allowResourceManagement: false } })), /Resource changes/);
  for (const bad of [-1, 0, Infinity, NaN, 2147483648, 0.5]) {
    assert.throws(() => plugin.extractUsage(context(batchRequest(), { config: { ...config, batchSourceCharacterReservation: bad } })), /configured|finite/);
  }
  assert.throws(() => plugin.extractUsage(context(batchRequest(), { config: { ...config, batchSourceCharacterReservation: 2147483647 } })), /host usage limit/);
  assert.throws(() => plugin.extractUsage(context(textRequest({ contents: ['a'.repeat(30001)] }))), /30000/);
  assert.throws(() => plugin.extractUsage(context(batchRequest('batchTranslateText', { targetLanguageCodes: ['ja', 'ja'] }))), /distinct/);
  assert.throws(() => plugin.extractUsage(context(batchRequest('batchTranslateText', { models: { fr: parent + '/models/m' } }))), /targetLanguageCodes/);
  assert.throws(() => plugin.extractUsage(context({ method: 'v3.projects.locations.translateDocument', params: { parent }, body: { documentInputConfig: { mimeType: 'application/pdf' } } }, { config: { ...config, documentPageReservation: 0 } })), /configured/);
});

test('state contains only small billing facts and never input text or credentials', () => {
  const input = textRequest({ contents: ['private-source-text'] });
  const sent = submit(input, { translations: [{ translatedText: 'private-output-text' }] });
  const state = JSON.stringify(sent.parsed.state);
  assert.equal(state.includes('private-source-text'), false);
  assert.equal(state.includes('private-output-text'), false);
  assert.equal(state.includes('fake-test-token'), false);
  assert.equal(state.includes('private_key'), false);
  for (const field of Object.values(plugin.meta.usageSchema)) {
    assert.equal(field.unit, 'credit');
    assert.match(field.description.en, /unit price$/);
    assert.match(field.description.zh, /单价$/);
    assert.doesNotMatch(field.description.en, /[$]|[.!?]$/);
    assert.doesNotMatch(field.description.zh, /[。！？]$/);
  }
});

test('upgraded host capabilities and localized quantity units are explicit', () => {
  assert.equal(plugin.meta.settleFailureUsage, true);
  assert.deepEqual(plugin.meta.requiredCapabilities, ['task-failure-usage@1', 'credit-unit-label@1']);
  assert.equal(plugin.meta.usageSchema.nmt_characters.unitLabel.zh, '字符');
  assert.equal(plugin.meta.usageSchema.nmt_document_pages.unitLabel.en, 'page');
  assert.equal(plugin.meta.usageSchema.training_hours.unitLabel.en, 'hour');
});


test('canonical protocol fields prevent storage/resource aliases and conflicts without rewriting text or map keys', () => {
  const limited = { config: { ...config, storagePrefixes: ['gs://documents/public/'] } };
  const badBodies = [
    { documentInputConfig: { mimeType: 'application/pdf', gcsSource: { input_uri: 'gs://outside-private/file.pdf' } } },
    { documentInputConfig: { mimeType: 'application/pdf', gcsSource: { inputUri: 'gs://documents/public/a.pdf', input_uri: 'gs://outside-private/file.pdf' } } },
    { documentInputConfig: { mimeType: 'application/pdf' }, documentOutputConfig: { gcsDestination: { output_uri_prefix: 'gs://outside-private/' } } },
    { document_input_config: { mime_type: 'application/pdf', gcs_source: { input_uri: 'gs://outside-private/file.pdf' } } },
    { documentInputConfig: { mimeType: 'application/pdf' }, glossary_config: { glossary: 'projects/other/locations/us-central1/glossaries/g' } },
    { documentInputConfig: { mimeType: 'application/pdf' }, adaptive_mt_dataset: 'projects/other/locations/us-central1/adaptiveMtDatasets/d' },
  ];
  for (const body of badBodies) {
    const envelope = { method: 'v3.projects.locations.translateDocument', params: { parent }, body };
    assert.throws(() => context(envelope, limited), /canonical lowerCamelCase/);
    assert.throws(() => plugin.buildSubmitRequest({ ...context(textRequest(), limited), requestBody: envelope }), /canonical lowerCamelCase/);
  }
  const input = textRequest({ contents: ['input_uri projects/other gs://outside-private/'], labels: { input_uri: 'gs://outside-private/', model: 'projects/other/models/m', custom_label_0: 'unchanged' } });
  const frozen = deepFreeze(input);
  assert.deepEqual(plugin.buildSubmitRequest(context(frozen, limited)).body, input.body);
  const scoped = batchRequest('batchTranslateText', { models: { 'zh-CN': parent + '/models/general/nmt' }, glossaries: { 'zh-CN': { glossary: parent + '/glossaries/g' } } });
  assert.doesNotThrow(() => plugin.buildSubmitRequest(context(scoped)));
  scoped.body.glossaries['zh-CN'].glossary = 'projects/other/locations/us-central1/glossaries/g';
  assert.throws(() => plugin.buildSubmitRequest(context(scoped)), /Resource project/);
  assert.throws(() => context(textRequest({ target_language_code: 'ja', targetLanguageCode: 'zh-CN' })), /canonical lowerCamelCase/);
});

test('Operation methods require host-owned public references and never accept arbitrary Google names or project lists', () => {
  for (const version of ['v3', 'v3beta1']) {
    for (const action of ['get', 'cancel', 'delete', 'wait']) {
      const raw = { method: version + '.projects.locations.operations.' + action, params: { name: operationName } };
      assert.throws(() => context(raw), /gateway originTaskId/);
      assert.throws(() => context({ ...raw, originTaskId }), /not params.name/);
      const input = { method: raw.method, originTaskId };
      const intent = plugin.native.invoke({ body: { kind: 'json', value: deepFreeze(input) } });
      assert.deepEqual(intent.originTaskIds, [originTaskId]);
      for (const origins of [[], [ownedOrigin(), ownedOrigin()], [{ ...ownedOrigin(), taskId: 'another-task' }]]) {
        assert.throws(() => plugin.buildSubmitRequest(context(input, { originTasks: origins })), /owned origin task/);
      }
      for (const origin of [{ ...ownedOrigin(), action: 'v3.projects.locations.translateText' }, { ...ownedOrigin(), upstreamTaskId: '../bad' }, { ...ownedOrigin(), action: version + '.projects.locations.operations.get' }]) {
        assert.throws(() => plugin.buildSubmitRequest(context(input, { originTasks: [origin] })), /Origin|origin/);
      }
      const name = 'projects/123456789/locations/us-central1/operations/frozen-op';
      const sent = plugin.buildSubmitRequest(context(input, { originTasks: [ownedOrigin(name, version)] }));
      assert.equal(sent.url, 'https://translation.googleapis.com/' + version + '/' + name + (action === 'get' || action === 'delete' ? '' : ':' + action));
      if (action === 'cancel' || action === 'delete') assert.throws(() => plugin.buildSubmitRequest(context(input, { config: { ...config, allowOperationCancellation: false } })), /channel opt-in/);
    }
    assert.throws(() => context({ method: version + '.projects.locations.operations.list', params: { name: parent }, originTaskId }), /Project-wide Operation listing/);
  }
  assert.throws(() => context({ ...textRequest(), originTaskId }), /only supported by Operation/);
  assert.throws(() => plugin.buildSubmitRequest(context({ method: 'v3.projects.locations.operations.get', originTaskId }, { originTasks: [ownedOrigin(operationName, 'v3beta1')] })), /same API version/);
});

test('numeric canonical projects are frozen only from a trusted fixed-project submission and exact polling identity', () => {
  for (const version of ['v3', 'v3beta1']) {
    const envelope = { ...batchRequest(), method: version + '.projects.locations.batchTranslateText' };
    const name = 'projects/123456789/locations/us-central1/operations/op-number';
    const sent = submit(envelope, operation({ name }));
    assert.equal(sent.parsed.state.requestProject, project);
    assert.equal(sent.parsed.state.operationName, name);
    assert.equal(plugin.buildQueryRequest(sent.query).url, 'https://translation.googleapis.com/' + version + '/' + name);
    assert.equal(plugin.parseTaskResult(sent.query, operation({ name })).status, 'IN_PROGRESS');
    assert.throws(() => plugin.buildQueryRequest({ ...sent.query, taskId: name.replace('op-number', 'foreign') }), /channel project/);
    assert.throws(() => plugin.buildQueryRequest({ ...sent.query, state: { method: envelope.method } }), /channel project/);
    assert.throws(() => plugin.buildQueryRequest({ ...sent.query, config: { ...config, project: 'other' } }), /channel project/);
    assert.throws(() => plugin.buildSubmitRequest(context({ ...envelope, params: { parent: 'projects/123456789/locations/us-central1' } })), /channel project/);
    assert.throws(() => submit(envelope, operation({ name: 'projects/unrelated/locations/us-central1/operations/op' })), /project or location/);
    assert.throws(() => submit(envelope, operation({ name: 'projects/123456789/locations/europe-west1/operations/op' })), /project or location/);
    assert.throws(() => submit(envelope, operation({ name: 'projects/123456789/locations/us-central1/operations/op%2fescape' })), /unescaped/);
  }
  const numeric = { ...batchRequest(), params: { parent: 'projects/123456789/locations/us-central1' } };
  assert.throws(() => submit(numeric, operation({ name: 'projects/987654321/locations/us-central1/operations/op' }), { config: { ...config, project: '123456789' }, auth: { projectId: '123456789' } }), /project or location/);
});

test('official global EU and US HTTPS origins work for submit and poll without widening credential recipients', () => {
  for (const host of ['translation', 'translate', 'translate-eu', 'translate-us']) {
    for (const suffix of ['', '/', ':443', ':443/']) {
      const baseUrl = 'https://' + host + '.googleapis.com' + suffix;
      const sent = submit(batchRequest(), operation(), { baseUrl });
      assert.equal(sent.descriptor.url, baseUrl.replace(/\/$/, '') + '/v3/' + parent + ':batchTranslateText');
      assert.equal(plugin.buildQueryRequest(sent.query).url, baseUrl.replace(/\/$/, '') + '/v3/' + operationName);
    }
  }
  for (const baseUrl of ['http://translate-eu.googleapis.com', 'https://translate-eu.googleapis.com.attacker.example', 'https://translate-us.googleapis.com:444', 'https://translate-eu.googleapis.com/path', 'https://user@translate-us.googleapis.com', 'https://other.googleapis.com', 'https://translate-eu.googleapis.com?x=1']) {
    assert.throws(() => plugin.buildSubmitRequest(context(textRequest(), { baseUrl })), /official Google HTTPS/);
  }
});

test('empty queries are rejected before sending rather than billed as zero across Basic and Advanced paths', () => {
  const inputs = [
    textRequest({ contents: [''] }), textRequest({ contents: ['', ''] }),
    { method: 'v2.translations.translate', body: { q: [''], target: 'ja' } },
    { method: 'v2.translations.list', query: { q: ['', ''], target: 'ja' } },
    { method: 'v2.detections.detect', body: { q: '' } },
    { method: 'v2.detections.list', query: { q: [''] } },
    { method: 'v3.projects.locations.detectLanguage', params: { parent }, body: { content: '' } },
    { method: 'v3.projects.locations.romanizeText', params: { parent }, body: { contents: [''] } },
    { method: 'v3.projects.locations.adaptiveMtTranslate', params: { parent }, body: { content: [''] } },
    { method: 'v3.projects.locations.refineText', params: { parent }, body: { refinementEntries: [{ sourceText: '', originalTranslation: '' }] } },
  ];
  for (const input of inputs) {
    const ctx = context(input);
    assert.throws(() => plugin.buildSubmitRequest(ctx), /Empty Translation content/);
    assert.throws(() => plugin.extractUsage(ctx), /Empty Translation content/);
  }
  assert.equal(plugin.extractUsage(context(textRequest({ contents: ['', 'a', ''] }))).nmt_characters, 1);
  assert.equal(plugin.extractUsage(context(textRequest({ contents: [' '] }))).nmt_characters, 1);
});

test('server supplies service-account project and fixed location with no client scope parameters', () => {
  for (const version of ['v3','v3beta1']) {
    for (const method of [version + '.projects.locations.translateText',version + '.projects.translateText']) {
      const envelope = deepFreeze({method, body:{contents:['Hello'],targetLanguageCode:'zh-CN'}});
      const ctx = context(envelope);
      assert.equal(ctx.requestBody.params, undefined);
      const request = plugin.buildSubmitRequest(ctx);
      assert.equal(request.url, 'https://translation.googleapis.com/' + version + '/' + parent + ':translateText');
      assert.deepEqual(request.body, envelope.body);
      assert.equal(plugin.extractUsage(ctx).nmt_characters, 5);
      const response = plugin.parseSubmitResponse(ctx,{statusCode:200,body:{translations:[{translatedText:'你好'}]}});
      assert.equal(response.immediate.status, 'SUCCESS');
    }
  }
  const other = context({method:'v3.projects.locations.translateText',body:{contents:['Hello'],targetLanguageCode:'zh-CN'}},{config:{...config,project:undefined},auth:{projectId:'another-channel-project'}});
  assert.match(plugin.buildSubmitRequest(other).url,/projects\/another-channel-project\/locations\/us-central1/);
  const batch=batchRequest();delete batch.params;
  const sent=submit(batch,operation({name:'projects/123456789/locations/us-central1/operations/server-scoped'}));
  assert.equal(sent.parsed.state.requestProject,project);
  assert.match(plugin.buildQueryRequest(sent.query).url,/projects\/123456789\/locations\/us-central1\/operations\/server-scoped$/);
  assert.equal(plugin.native.methods().scope.projectSource,'service-account');
  assert.equal(plugin.native.methods().scope.location,'us-central1');
});

test('relative resource names and query/model maps expand only in protocol fields without mutating input', () => {
  for (const [method,params,expected] of [
    ['v3.projects.locations.glossaries.get',{name:'glossaries/glossary-1'},parent+'/glossaries/glossary-1'],
    ['v3.projects.locations.datasets.examples.list',{parent:'datasets/dataset-1'},parent+'/datasets/dataset-1/examples'],
    ['v3.projects.locations.adaptiveMtDatasets.adaptiveMtFiles.get',{name:'adaptiveMtDatasets/data-1/adaptiveMtFiles/file-1'},parent+'/adaptiveMtDatasets/data-1/adaptiveMtFiles/file-1'],
    ['v3.projects.locations.get',{},parent],
    ['v3.projects.locations.list',{},'projects/'+project+'/locations'],
  ]) {
    const envelope = deepFreeze({method,params});
    const request = plugin.buildSubmitRequest(context(envelope));
    assert.equal(request.url,'https://translation.googleapis.com/v3/'+expected);
  }
  const envelope = deepFreeze({method:'v3.projects.locations.batchTranslateText',body:{targetLanguageCodes:['zh-CN','ja'],inputConfigs:[{mimeType:'text/plain',gcsSource:{inputUri:'gs://documents/input.tsv'}}],models:{'zh-CN':'models/custom-model','ja':'models/general/nmt'},glossaries:{'zh-CN':{glossary:'glossaries/glossary-1'}},labels:{name:'models/opaque'}}});
  const request = plugin.buildSubmitRequest(context(envelope));
  assert.deepEqual(request.body.models,{'zh-CN':parent+'/models/custom-model',ja:parent+'/models/general/nmt'});
  assert.equal(request.body.glossaries['zh-CN'].glossary,parent+'/glossaries/glossary-1');
  assert.deepEqual(request.body.labels,envelope.body.labels);
  assert.equal(envelope.body.models.ja,'models/general/nmt');
  const opaque = textRequest({contents:['models/opaque','glossaries/opaque'],model:'models/general/nmt',labels:{name:'datasets/opaque'}});delete opaque.params;
  const translated = plugin.buildSubmitRequest(context(deepFreeze(opaque)));
  assert.deepEqual(translated.body.contents,opaque.body.contents);
  assert.deepEqual(translated.body.labels,opaque.body.labels);
  assert.equal(translated.body.model,parent+'/models/general/nmt');
  const languages = plugin.buildSubmitRequest(context({method:'v3.projects.locations.getSupportedLanguages',query:{model:'models/general/nmt'}}));
  assert.match(languages.url,/model=projects%2Ftest-project%2Flocations%2Fus-central1%2Fmodels%2Fgeneral%2Fnmt/);
});

test('service-account project and location cannot be replaced by request, channel aliases or polling references', () => {
  for (const params of [{parent:'projects/other/locations/us-central1'},{parent:'projects/'+project+'/locations/europe-west1'},{parent:'projects/'+project+'/locations/global'}]) assert.throws(()=>plugin.buildSubmitRequest(context({...textRequest(),params})),/channel project|channel location/);
  for (const model of ['projects/other/locations/us-central1/models/custom','projects/'+project+'/locations/europe-west1/models/custom']) assert.throws(()=>plugin.buildSubmitRequest(context(textRequest({model}),{config:{...config,resourceProjects:['other']}})),/Resource project|Resource location/);
  assert.throws(()=>plugin.buildSubmitRequest(context(textRequest(),{auth:{}})),/service-account project/);
  assert.throws(()=>plugin.buildSubmitRequest(context(textRequest(),{config:{...config,project:'other'}})),/channel project/);
  assert.throws(()=>context({...textRequest(),project:'other'}),/Unsupported invoke member/);
  assert.throws(()=>context({...textRequest(),location:'europe-west1'}),/Unsupported invoke member/);
  assert.throws(()=>plugin.buildSubmitRequest(context({method:'v3.projects.locations.operations.get',originTaskId},{originTasks:[ownedOrigin('projects/other-project/locations/us-central1/operations/op-1')]})),/channel project/);
  const otherRegion='projects/123456789/locations/europe-west1/operations/op-1';
  assert.throws(()=>plugin.buildSubmitRequest(context({method:'v3.projects.locations.operations.get',originTaskId},{originTasks:[ownedOrigin(otherRegion)]})),/channel location/);
  assert.throws(()=>plugin.buildQueryRequest({...context(textRequest()),taskId:otherRegion,state:{method:'v3.projects.locations.batchTranslateText',requestProject:project,operationName:otherRegion}}),/channel location/);
  assert.throws(()=>context({method:'v3.projects.locations.glossaries.get'}),/resource name/);
  for (const name of ['glossaries/../secret','glossaries/a%2fb','glossaries/id?key=secret']) assert.throws(()=>context({method:'v3.projects.locations.glossaries.get',params:{name}}),/resource/);
});

test('compact actions remain internal while Google methods, billing state and polling keep complete identities', () => {
  for (const method of plugin.API_METHODS.filter(method => method.id.length > 40 && !method.id.endsWith('.operations.list'))) {
    const envelope = requestFor(method);
    const ctx = context(envelope);
    assert.notEqual(ctx.action, method.id);
    assert.throws(() => context({ ...envelope, method: ctx.action }), /Unknown Translation API method/);
  }
  for (const version of ['v3', 'v3beta1']) {
    const method = version + '.projects.locations.batchTranslateDocument';
    const sent = submit(requestFor(plugin.API_METHODS.find(item => item.id === method)), operation());
    assert.notEqual(sent.ctx.action, method);
    assert.equal(sent.parsed.state.method, method);
    assert.equal(plugin.buildQueryRequest(sent.query).url, 'https://translation.googleapis.com/' + version + '/' + operationName);
    const complete = operation({ done: true, response: {
      '@type': 'type.googleapis.com/google.cloud.translation.' + version + '.BatchTranslateDocumentResponse',
      totalBillablePages: '7', totalBillableCharacters: '0',
    } });
    assert.deepEqual(plugin.extractUsageOnComplete(sent.query, { status: 'SUCCESS' }, complete), { nmt_document_pages: 7, nmt_characters: 0 });
  }
});

test('owned Operations accept legacy and compact source actions without bypassing identity or version checks', () => {
  for (const version of ['v3', 'v3beta1']) {
    const sourceMethod = version + '.projects.locations.batchTranslateDocument';
    const source = requestFor(plugin.API_METHODS.find(item => item.id === sourceMethod));
    const compact = context(source).action;
    for (const action of [sourceMethod, compact]) {
      const origin = { ...ownedOrigin(operationName, version), action };
      for (const operationAction of ['get', 'wait', 'cancel', 'delete']) {
        const envelope = { method: version + '.projects.locations.operations.' + operationAction, originTaskId };
        if (operationAction === 'wait') envelope.body = { timeout: '1s' };
        const sent = plugin.buildSubmitRequest(context(envelope, { originTasks: [origin] }));
        const suffix = operationAction === 'wait' || operationAction === 'cancel' ? ':' + operationAction : '';
        assert.equal(sent.url, 'https://translation.googleapis.com/' + version + '/' + operationName + suffix);
        assert.equal(sent.method, operationAction === 'get' ? 'GET' : operationAction === 'delete' ? 'DELETE' : 'POST');
      }
    }
    const envelope = { method: version + '.projects.locations.operations.get', originTaskId };
    assert.throws(() => plugin.buildSubmitRequest(context(envelope, { originTasks: [{ ...ownedOrigin(), action: compact, taskId: 'another-task' }] })), /owned origin task/);
    const otherVersion = version === 'v3' ? 'v3beta1' : 'v3';
    const otherAction = context({ ...source, method: otherVersion + '.projects.locations.batchTranslateDocument' }).action;
    assert.throws(() => plugin.buildSubmitRequest(context(envelope, { originTasks: [{ ...ownedOrigin(), action: otherAction }] })), /same API version/);
    for (const action of ['v3.p.l.amd.notSupported', 'constructor', 'v3.projects.locations.translateText']) {
      assert.throws(() => plugin.buildSubmitRequest(context(envelope, { originTasks: [{ ...ownedOrigin(), action }] })), /Unknown Translation API method|Origin task must/);
    }
  }
});
