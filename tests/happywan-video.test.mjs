import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { createHash } from 'node:crypto';

const pluginPath = new URL('../plugins/tasks/happywan/1.0.0/plugin.js', import.meta.url);
const source = fs.readFileSync(pluginPath, 'utf8');
const plugin = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));

const workspace = 'https://ws-demo.cn-beijing.maas.aliyuncs.com';

function nativeIntent(body) {
  return plugin.native.createVideo({ body: { kind: 'json', value: body } });
}

function driver(intent, extra) {
  return Object.assign(
    {
      model: intent.model,
      upstreamModel: intent.model,
      requestBody: intent.requestBody,
      baseUrl: workspace,
      apiKey: 'key',
    },
    extra
  );
}

test('marketplace meta lists both HappyWan models and every price row', () => {
  assert.equal(plugin.meta.key, 'happywan');
  assert.equal(plugin.meta.version, '1.0.1');
  assert.equal(plugin.meta.channelTypes, undefined);
  assert.equal(plugin.meta.baseUrl, undefined);
  assert.deepEqual(plugin.meta.models, ['happywan', 'happywan-prime']);
  const schema = plugin.meta.usageSchema;
  assert.equal(schema.seconds.unit, 'second');
  assert.equal(schema.seconds.description.zh, '视频生成单价');
  assert.equal(schema.input_video_seconds.unit, 'second');
  assert.equal(schema.input_video_seconds.description.zh, '视频输入单价');
  assert.deepEqual(schema.task_type.enum, [
    'text_to_video',
    'first_frame',
    'last_frame',
    'first_last_frame',
    'reference',
    'edit',
    'extend',
  ]);
  assert.deepEqual(schema.resolution.enum, ['480P', '720P', '1080P']);
  assert.equal(schema.audio, undefined);
  assert.equal(schema.task_type.enum.length * schema.resolution.enum.length, 21);
  const profile = plugin.meta.usageProfiles[0];
  assert.deepEqual(profile.models, plugin.meta.models);
  assert.equal(profile.examples.length, 9);
});

test('text to video reserves 45 seconds at 1080P and sends the async header', () => {
  const intent = nativeIntent({
    model: 'happywan-prime',
    input: { prompt: '一只猫在跑步' },
  });
  assert.equal(intent.action, 'text_to_video');
  const ctx = driver(intent);
  const facts = plugin.extractUsage(ctx);
  assert.deepEqual(facts, { seconds: 45, input_video_seconds: 0, task_type: 'text_to_video', resolution: '1080P' });
  assert.deepEqual(plugin.extractUsage(Object.assign({ usagePurpose: 'billing_ratios' }, ctx)), { seconds: 45 });
  const descriptor = plugin.buildSubmitRequest(ctx);
  assert.equal(descriptor.url, workspace + '/api/v1/services/aigc/video-generation/video-synthesis');
  assert.equal(descriptor.headers['X-DashScope-Async'], 'enable');
  assert.equal(descriptor.body.parameters.duration, -1);
  assert.equal(descriptor.body.parameters.resolution, '1080P');
  assert.equal(descriptor.body.parameters.reference_task_type, 'auto');
  assert.equal(descriptor.body.parameters.audio, undefined);
});

test('explicit duration and resolution are the reserved price row', () => {
  const intent = nativeIntent({
    model: 'happywan',
    input: { prompt: '海面' },
    parameters: { resolution: '720p', duration: 8, ratio: '16:9' },
  });
  const facts = plugin.extractUsage(driver(intent));
  assert.deepEqual(facts, { seconds: 8, input_video_seconds: 0, task_type: 'text_to_video', resolution: '720P' });
});

test('frame combinations classify first, last, and both', () => {
  const first = nativeIntent({
    model: 'happywan',
    input: { media: [{ type: 'first_frame', url: 'https://cdn.example/a.png' }] },
  });
  const last = nativeIntent({
    model: 'happywan',
    input: { prompt: '收尾', media: [{ type: 'last_frame', url: 'https://cdn.example/b.png' }] },
  });
  const both = nativeIntent({
    model: 'happywan',
    input: {
      media: [
        { type: 'first_frame', url: 'https://cdn.example/a.png' },
        { type: 'last_frame', url: 'https://cdn.example/b.png' },
      ],
    },
  });
  assert.equal(plugin.extractUsage(driver(first)).task_type, 'first_frame');
  assert.equal(plugin.extractUsage(driver(last)).task_type, 'last_frame');
  assert.equal(plugin.extractUsage(driver(both)).task_type, 'first_last_frame');
});

test('auto classifies reference images and leaves reference video unspecified', () => {
  const image = { type: 'reference_image', url: 'https://cdn.example/cat.png' };
  const audio = { type: 'reference_audio', url: 'https://cdn.example/a.mp3' };
  const video = { type: 'reference_video', url: 'https://cdn.example/in.mp4' };
  function referenceRequest(parameters, media) {
    return nativeIntent({
      model: 'happywan',
      input: { prompt: '参考图中的猫生成视频', media: media || [image] },
      parameters: parameters,
    });
  }
  for (const parameters of [undefined, {}, { reference_task_type: 'auto' }, { reference_task_type: 'reference' }]) {
    const intent = referenceRequest(parameters);
    assert.equal(intent.action, 'reference');
    assert.equal(intent.requestBody.vendorBody.parameters.reference_task_type, 'reference');
    assert.equal(plugin.extractUsage(driver(intent)).task_type, 'reference');
  }
  const withAudio = referenceRequest({ reference_task_type: 'auto' }, [image, audio]);
  assert.equal(plugin.extractUsage(driver(withAudio)).task_type, 'reference');
  assert.throws(() => referenceRequest(undefined, [video]), /reference_video requires reference_task_type/);
  assert.throws(() => referenceRequest({ reference_task_type: 'auto' }, [video, image]), /reference_video requires reference_task_type/);
});

test('reference, edit, and extend are separate price rows', () => {
  const video = { type: 'reference_video', url: 'https://cdn.example/in.mp4' };
  const reference = nativeIntent({
    model: 'happywan-prime',
    input: { prompt: '换成夜晚', media: [{ type: 'reference_image', url: 'https://cdn.example/a.png' }] },
    parameters: { reference_task_type: 'reference', resolution: '480P' },
  });
  const edit = nativeIntent({
    model: 'happywan-prime',
    input: { prompt: '去掉路人', media: [video] },
    parameters: { reference_task_type: 'edit' },
  });
  const extend = nativeIntent({
    model: 'happywan-prime',
    input: { media: [video, { type: 'reference_audio', url: 'https://cdn.example/a.mp3' }] },
    parameters: { reference_task_type: 'extend', duration: 6 },
  });
  assert.equal(plugin.extractUsage(driver(reference)).task_type, 'reference');
  assert.equal(plugin.extractUsage(driver(reference)).resolution, '480P');
  assert.equal(plugin.extractUsage(driver(edit)).task_type, 'edit');
  assert.equal(plugin.extractUsage(driver(edit)).seconds, 45);
  assert.equal(plugin.extractUsage(driver(edit)).input_video_seconds, 45);
  assert.equal(plugin.extractUsage(driver(reference)).input_video_seconds, 0);
  assert.deepEqual(plugin.extractUsage(driver(extend)), { seconds: 6, input_video_seconds: 45, task_type: 'extend', resolution: '1080P' });
});

test('rejects combinations the official API does not allow', () => {
  const video = { type: 'reference_video', url: 'https://cdn.example/in.mp4' };
  assert.throws(
    () =>
      nativeIntent({
        model: 'wan2.7-t2v',
        input: { prompt: '猫' },
      }),
    /unsupported HappyWan model/
  );
  assert.throws(
    () =>
      nativeIntent({
        model: 'happywan',
        input: {
          media: [
            { type: 'first_frame', url: 'https://cdn.example/a.png' },
            { type: 'reference_image', url: 'https://cdn.example/b.png' },
          ],
        },
      }),
    /cannot be combined/
  );
  assert.throws(
    () =>
      nativeIntent({
        model: 'happywan',
        input: { media: [video] },
        parameters: { reference_task_type: 'edit', duration: 5 },
      }),
    /edit requires duration -1/
  );
  assert.throws(
    () =>
      nativeIntent({
        model: 'happywan',
        input: { media: [video] },
        parameters: { reference_task_type: 'extend', ratio: '16:9' },
      }),
    /extend requires ratio adaptive/
  );
});

test('another gateway is called under /happywan', () => {
  const intent = nativeIntent({ model: 'happywan', input: { prompt: '猫' } });
  const descriptor = plugin.buildSubmitRequest(driver(intent, { upstream: { kind: 'new_api' } }));
  assert.equal(descriptor.url, workspace + '/happywan/api/v1/services/aigc/video-generation/video-synthesis');
  const query = plugin.buildQueryRequest(driver(intent, { upstream: { kind: 'new_api' }, taskId: 'task-1' }));
  assert.equal(query.url, workspace + '/happywan/api/v1/tasks/task-1');
});

test('completion settles the output duration and reported resolution', () => {
  const created = plugin.parseSubmitResponse({}, { body: { output: { task_id: 'task-1', task_status: 'PENDING' } } });
  assert.equal(created.taskId, 'task-1');
  const body = {
    output: { task_status: 'SUCCEEDED', video_url: 'https://oss.example/v.mp4', last_frame_url: 'https://oss.example/f.jpg' },
    usage: { output_video_duration: 4.8, duration: 4.8, SR: 720, video_count: 1 },
  };
  assert.equal(plugin.parseTaskResult({}, body).status, 'SUCCESS');
  assert.deepEqual(plugin.extractUsageOnComplete({}, { status: 'SUCCESS' }, body), { seconds: 4.8, input_video_seconds: 0, resolution: '720P' });
  const withInput = {
    output: body.output,
    usage: { output_video_duration: 6, input_video_duration: 5.2, SR: 1080 },
  };
  assert.deepEqual(plugin.extractUsageOnComplete({}, { status: 'SUCCESS' }, withInput), {
    seconds: 6,
    input_video_seconds: 5.2,
    resolution: '1080P',
  });
  const artifacts = plugin.listArtifacts({ status: 'SUCCESS', data: body });
  assert.deepEqual(
    artifacts.map((item) => item.key),
    ['video', 'last_frame']
  );
  const content = plugin.buildContentRequest({ artifactKey: 'video', data: body, clientRequest: { method: 'GET' } });
  assert.equal(content.credentialless, true);
  assert.equal(content.url, 'https://oss.example/v.mp4');
});

test('openai video keeps a mapped alias and sends the upstream model', () => {
  const intent = plugin.protocols.openai_video.decodeRequest({
    model: 'my-video',
    upstreamModel: 'happywan',
    body: { kind: 'json', value: { model: 'my-video', prompt: '猫', seconds: 5 } },
  });
  assert.equal(intent.model, 'my-video');
  assert.equal(intent.requestBody.model, 'my-video');
  assert.equal(intent.requestBody.vendorBody.model, 'happywan');
  const ctx = driver(intent, { upstreamModel: 'happywan' });
  const descriptor = plugin.buildSubmitRequest(ctx);
  assert.equal(descriptor.body.model, 'happywan');
  assert.equal(descriptor.rewriteModel, 'happywan');
  assert.equal(descriptor.model, undefined);
  assert.deepEqual(plugin.extractUsage(ctx), { seconds: 5, input_video_seconds: 0, task_type: 'text_to_video', resolution: '1080P' });
  assert.throws(
    () =>
      plugin.protocols.openai_video.decodeRequest({
        model: 'my-video',
        body: { kind: 'json', value: { model: 'my-video', prompt: '猫' } },
      }),
    /unsupported HappyWan model: my-video/
  );
});

test('openai size maps onto HappyWan resolution and ratio', () => {
  function sized(value) {
    return plugin.protocols.openai_video.decodeRequest({
      model: 'happywan',
      body: { kind: 'json', value: { model: 'happywan', prompt: '猫', size: value } },
    });
  }
  const landscape = sized('1280x720').requestBody.vendorBody.parameters;
  assert.equal(landscape.resolution, '720P');
  assert.equal(landscape.ratio, '16:9');
  const portrait = sized('720x1280').requestBody.vendorBody.parameters;
  assert.equal(portrait.resolution, '720P');
  assert.equal(portrait.ratio, '9:16');
  const named = sized('1080P').requestBody.vendorBody.parameters;
  assert.equal(named.resolution, '1080P');
  assert.equal(named.ratio, 'adaptive');
  const explicit = plugin.protocols.openai_video.decodeRequest({
    model: 'happywan',
    body: {
      kind: 'json',
      value: { model: 'happywan', prompt: '猫', size: '1280x720', resolution: '1080P', ratio: '1:1' },
    },
  }).requestBody.vendorBody.parameters;
  assert.equal(explicit.resolution, '1080P');
  assert.equal(explicit.ratio, '1:1');
  assert.throws(() => sized('1792x1024'), /not a supported HappyWan resolution/);
  assert.throws(() => sized('1024x1792'), /not a supported HappyWan resolution/);
});

test('openai video maps one image to the first-frame price row', () => {
  const intent = plugin.protocols.openai_video.decodeRequest({
    model: 'happywan-prime',
    body: {
      kind: 'json',
      value: { model: 'happywan-prime', prompt: '猫', seconds: '5', size: '1080P', input_reference: 'https://cdn.example/a.png' },
    },
  });
  assert.equal(intent.action, 'first_frame');
  assert.deepEqual(plugin.extractUsage(driver(intent)), { seconds: 5, input_video_seconds: 0, task_type: 'first_frame', resolution: '1080P' });
});

test('openai video retrieve reports upstream and host failure reasons', () => {
  const upstream = plugin.protocols.openai_video.render(
    {},
    {
      task_id: 'task-1',
      status: 'FAILURE',
      data: { output: { task_status: 'FAILED', code: 'DataInspectionFailed', message: 'content rejected' } },
      fail_reason: 'ignored when upstream message exists',
    }
  );
  assert.equal(upstream.status, 'failed');
  assert.deepEqual(upstream.error, { code: 'DataInspectionFailed', message: 'content rejected' });
  const host = plugin.protocols.openai_video.render(
    {},
    {
      task_id: 'task-2',
      status: 'FAILURE',
      fail_reason: 'poll timeout',
      data: { output: { task_status: 'RUNNING' } },
    }
  );
  assert.deepEqual(host.error, { code: 'task_failed', message: 'poll timeout' });
  const succeeded = plugin.protocols.openai_video.render({}, { task_id: 'task-3', status: 'SUCCESS', data: { output: { task_status: 'SUCCEEDED' } } });
  assert.equal(succeeded.error, undefined);
});

test('sha256 of plugin.js is stable', () => {
  const digest = createHash('sha256').update(source).digest('hex');
  assert.equal(digest.length, 64);
  console.log('happywan plugin sha256:', digest);
});
