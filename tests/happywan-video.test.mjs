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
  assert.equal(plugin.meta.version, '1.0.2');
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
    'auto',
  ]);
  assert.deepEqual(schema.resolution.enum, ['480P', '720P', '1080P', '4K']);
  assert.equal(schema.audio, undefined);
  assert.equal(schema.task_type.enum.length * schema.resolution.enum.length, 32);
  assert.equal(plugin.meta.usageProfiles.length, 2);
  for (const model of plugin.meta.models) {
    const profile = plugin.meta.usageProfiles.find((item) => item.models.includes(model));
    assert.deepEqual(profile.models, [model]);
    const resolutions = model === 'happywan-prime' ? schema.resolution.enum : ['480P', '720P', '1080P'];
    assert.deepEqual(profile.schema.resolution.enum, resolutions);
    assert.deepEqual(Object.keys(profile.schema.resolution.enumLabels), resolutions);
    assert.equal(profile.examples.length, model === 'happywan-prime' ? 11 : 10);
    for (const example of profile.examples) assert.ok(resolutions.includes(example.facts.resolution));
  }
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

test('auto preserves vendor selection and reserves a separate video price row', () => {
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
    assert.equal(intent.requestBody.vendorBody.parameters.reference_task_type, parameters?.reference_task_type === 'reference' ? 'reference' : 'auto');
    assert.equal(plugin.extractUsage(driver(intent)).task_type, 'reference');
  }
  const withAudio = referenceRequest({ reference_task_type: 'auto' }, [image, audio]);
  assert.equal(plugin.extractUsage(driver(withAudio)).task_type, 'reference');
  for (const parameters of [undefined, { reference_task_type: 'auto', duration: 2 }]) {
    const intent = referenceRequest(parameters, [video, image]);
    assert.equal(intent.action, 'auto');
    assert.equal(intent.requestBody.vendorBody.parameters.reference_task_type, 'auto');
    assert.deepEqual(plugin.extractUsage(driver(intent)), { seconds: 45, input_video_seconds: 45, task_type: 'auto', resolution: '1080P' });
    assert.equal(plugin.buildSubmitRequest(driver(intent)).body.parameters.duration, parameters?.duration ?? -1);
  }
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
    input: { media: [video] },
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

test('published HappyWan version and SHA-256 match the LF plugin bytes', () => {
  const bytes = fs.readFileSync(pluginPath);
  assert.equal(bytes.includes(0x0d), false);
  const index = JSON.parse(fs.readFileSync(new URL('../index.json', import.meta.url), 'utf8'));
  const entry = index.plugins.find((item) => item.key === 'happywan');
  const release = entry.versions.find((item) => item.version === entry.latest);
  assert.equal(entry.latest, plugin.meta.version);
  assert.equal(release.path, 'plugins/tasks/happywan/1.0.0/plugin.js');
  assert.equal(release.sha256, createHash('sha256').update(bytes).digest('hex'));
});

function decodeVideo(body, extra) {
  return plugin.protocols.openai_video.decodeRequest(Object.assign({ model: body.model, body: { kind: 'json', value: body } }, extra));
}

for (const model of ['happywan', 'happywan-prime']) {
  test(model + ' forwards all nine documented parameters and preserves explicit false', () => {
    for (const enabled of [false, true]) {
      const parameters = { resolution: '720P', dynamic_range: 'sdr', ratio: '9:16', duration: 2, audio: enabled, return_last_frame: enabled, output_format: 'mov', watermark: enabled, reference_task_type: 'auto' };
      const body = { model, input: { prompt: '猫' }, parameters };
      const before = structuredClone(body);
      const intent = nativeIntent(body);
      const sent = plugin.buildSubmitRequest(driver(intent)).body;
      assert.deepEqual(sent, body);
      assert.deepEqual(body, before);
      assert.deepEqual(plugin.extractUsage(driver(intent)), { seconds: 2, input_video_seconds: 0, task_type: 'text_to_video', resolution: '720P' });
    }
  });

  test(model + ' accepts every standard ratio and the duration boundaries', () => {
    for (const resolution of ['480P', '720P', '1080P']) {
      for (const ratio of ['adaptive', '21:9', '16:9', '4:3', '1:1', '3:4', '9:16']) {
        const sent = nativeIntent({ model, input: { prompt: '猫' }, parameters: { resolution, ratio } }).requestBody.vendorBody.parameters;
        assert.equal(sent.resolution, resolution);
        assert.equal(sent.ratio, ratio);
      }
    }
    for (const duration of [-1, 2, 45]) {
      const intent = nativeIntent({ model, input: { prompt: '猫' }, parameters: { duration } });
      assert.equal(intent.requestBody.vendorBody.parameters.duration, duration);
      assert.equal(plugin.extractUsage(driver(intent)).seconds, duration === -1 ? 45 : duration);
    }
  });

  test(model + ' supports every native parameter through each OpenAI JSON form', () => {
    const input = { prompt: '猫', media: [{ type: 'reference_image', url: 'https://cdn.example/cat.png' }] };
    const parameters = { resolution: '720P', dynamic_range: 'sdr', ratio: '9:16', duration: 2, audio: false, return_last_frame: true, output_format: 'mov', watermark: false, reference_task_type: 'reference' };
    const forms = [
      { input, parameters },
      { metadata: { input, parameters } },
      { prompt: input.prompt, metadata: { media: input.media, ...parameters } },
      { prompt: input.prompt, media: input.media, ...parameters },
    ];
    for (const form of forms) {
      const body = { model, ...form };
      const before = structuredClone(body);
      const intent = decodeVideo(body);
      assert.deepEqual(plugin.buildSubmitRequest(driver(intent)).body, { model, input, parameters });
      assert.deepEqual(body, before);
      assert.deepEqual(plugin.extractUsage(driver(intent)), { seconds: 2, input_video_seconds: 0, task_type: 'reference', resolution: '720P' });
    }
  });

  test(model + ' keeps the complete supported reference media set and input order', () => {
    const media = [
      ...Array.from({ length: 50 }, (_, i) => ({ type: 'reference_image', url: 'https://cdn.example/' + i + '.png' })),
      ...Array.from({ length: 10 }, (_, i) => ({ type: 'reference_video', url: 'https://cdn.example/' + i + '.mp4' })),
      ...Array.from({ length: 10 }, (_, i) => ({ type: 'reference_audio', url: 'https://cdn.example/' + i + '.mp3' })),
    ];
    const intent = nativeIntent({ model, input: { prompt: '参考素材', media } });
    assert.deepEqual(plugin.buildSubmitRequest(driver(intent)).body.input.media, media);
    assert.deepEqual(plugin.extractUsage(driver(intent)), { seconds: 45, input_video_seconds: 45, task_type: 'auto', resolution: '1080P' });
  });
}

test('the original happywan-prime 4K HDR request reaches the upstream descriptor unchanged', () => {
  const body = {
    model: 'happywan-prime',
    input: { prompt: 'An orange cat stretching on a windowsill in warm afternoon sunlight.' },
    parameters: { resolution: '4K', dynamic_range: 'hdr', ratio: '9:16', duration: 2, audio: true, reference_task_type: 'auto' },
  };
  const intent = nativeIntent(body);
  const ctx = driver(intent);
  assert.deepEqual(plugin.buildSubmitRequest(ctx).body, body);
  assert.deepEqual(plugin.extractUsage(ctx), { seconds: 2, input_video_seconds: 0, task_type: 'text_to_video', resolution: '4K' });
});

test('prime supports every 4K ratio and every published 4K OpenAI pixel size', () => {
  for (const ratio of ['adaptive', '21:9', '16:9', '4:3', '1:1', '3:4', '9:16', 'UHD', 'DCI']) {
    const intent = nativeIntent({ model: 'happywan-prime', input: { prompt: '猫' }, parameters: { resolution: '4K', ratio } });
    assert.equal(intent.requestBody.vendorBody.parameters.ratio, ratio);
  }
  for (const [size, ratio] of [['3840x2160', 'UHD'], ['4096x2160', 'DCI'], ['3336x2502', '4:3'], ['2880x2880', '1:1'], ['2502x3336', '3:4'], ['2160x3840', '9:16'], ['4410x1890', '21:9'], ['4K', 'adaptive']]) {
    const intent = decodeVideo({ model: 'happywan-prime', prompt: '猫', size, dynamic_range: 'hdr' });
    assert.equal(intent.requestBody.vendorBody.parameters.resolution, '4K');
    assert.equal(intent.requestBody.vendorBody.parameters.ratio, ratio);
    assert.equal(plugin.extractUsage(driver(intent)).resolution, '4K');
  }
});

test('model, HDR, ratio, and output format constraints cannot be bypassed', () => {
  for (const [model, parameters, error] of [
    ['happywan', { resolution: '4K' }, /only supported by happywan-prime/],
    ['happywan-prime', { resolution: '2160P' }, /resolution must be/],
    ['happywan-prime', { resolution: '1080P', dynamic_range: 'hdr' }, /HDR dynamic range requires 4K/],
    ['happywan', { dynamic_range: 'hdr' }, /HDR dynamic range requires 4K/],
    ['happywan-prime', { dynamic_range: 'invalid' }, /dynamic_range must be sdr or hdr/],
    ['happywan-prime', { dynamic_range: true }, /dynamic_range must be sdr or hdr/],
    ['happywan-prime', { ratio: 'UHD' }, /ratios require 4K/],
    ['happywan-prime', { ratio: 'DCI' }, /ratios require 4K/],
    ['happywan-prime', { resolution: '4K', output_format: 'mov' }, /only supports mp4/],
    ['happywan', { output_format: 'webm' }, /output_format must be/],
    ['happywan', { reference_task_type: 'invalid' }, /reference_task_type must be/],
    ['happywan', { seed: 1 }, /unsupported parameter: seed/],
  ]) {
    assert.throws(() => nativeIntent({ model, input: { prompt: '猫' }, parameters }), error);
    assert.throws(() => decodeVideo({ model, prompt: '猫', metadata: { parameters } }), error);
  }
  const intent = nativeIntent({ model: 'happywan-prime', input: { prompt: '猫' }, parameters: { resolution: '4K' } });
  assert.throws(() => plugin.buildSubmitRequest(driver(intent, { upstreamModel: 'happywan' })), /only supported by happywan-prime/);
});

test('4K image-to-video permits portrait output but rejects UHD and DCI output', () => {
  for (const types of [['first_frame'], ['last_frame'], ['first_frame', 'last_frame']]) {
    const input = { media: types.map((type) => ({ type, url: 'https://cdn.example/cat.png' })) };
    for (const ratio of ['UHD', 'DCI', '16:9']) {
      assert.throws(() => nativeIntent({ model: 'happywan-prime', input, parameters: { resolution: '4K', ratio } }), /image-to-video does not support/);
    }
    const intent = nativeIntent({ model: 'happywan-prime', input, parameters: { resolution: '4K', ratio: '9:16', dynamic_range: 'hdr' } });
    assert.equal(plugin.buildSubmitRequest(driver(intent)).body.parameters.ratio, '9:16');
  }
});

test('unknown durations and boolean strings are rejected before billing', () => {
  for (const duration of [-2, 0, 1, 46, 2.5, Infinity, true]) {
    assert.throws(() => nativeIntent({ model: 'happywan', input: { prompt: '猫' }, parameters: { duration } }), /duration must be/);
    assert.throws(() => decodeVideo({ model: 'happywan', prompt: '猫', metadata: { parameters: { duration } } }), /duration must be/);
  }
  for (const name of ['audio', 'return_last_frame', 'watermark']) {
    assert.throws(() => nativeIntent({ model: 'happywan', input: { prompt: '猫' }, parameters: { [name]: 'false' } }), /must be a boolean/);
    assert.throws(() => decodeVideo({ model: 'happywan', prompt: '猫', [name]: 'false' }), /must be a boolean/);
  }
});

test('extends only video references and enforces every media type count limit', () => {
  const video = { type: 'reference_video', url: 'https://cdn.example/in.mp4' };
  for (const type of ['reference_image', 'reference_audio']) {
    assert.throws(() => nativeIntent({ model: 'happywan', input: { media: [video, { type, url: 'https://cdn.example/media' }] }, parameters: { reference_task_type: 'extend' } }), /extend only supports reference_video/);
  }
  for (const [type, max] of [['first_frame', 1], ['last_frame', 1], ['reference_image', 50], ['reference_video', 10], ['reference_audio', 10]]) {
    const media = Array.from({ length: max + 1 }, () => ({ type, url: 'https://cdn.example/media' }));
    assert.throws(() => nativeIntent({ model: 'happywan', input: { media } }), /exceeds the limit/);
  }
});

test('Unicode prompts are truncated to the documented character limit', () => {
  const prompt = '😀'.repeat(25000) + '尾';
  const expected = '😀'.repeat(25000);
  const native = nativeIntent({ model: 'happywan', input: { prompt } });
  const compat = decodeVideo({ model: 'happywan-prime', prompt });
  assert.equal(native.requestBody.vendorBody.input.prompt, expected);
  assert.equal(compat.requestBody.vendorBody.input.prompt, expected);
});

test('omitted optional values retain upstream defaults and media URLs remain untouched', () => {
  const intent = nativeIntent({ model: 'happywan', input: { prompt: '猫' } });
  assert.deepEqual(intent.requestBody.vendorBody.parameters, { resolution: '1080P', ratio: 'adaptive', duration: -1, reference_task_type: 'auto' });
  const media = [
    { type: 'reference_image', url: 'data:image/png;base64,YQ==' },
    { type: 'reference_image', url: 'oss://dashscope-instant/cat.png' },
    { type: 'reference_audio', url: 'data:audio/mp3;base64,YQ==' },
  ];
  assert.deepEqual(nativeIntent({ model: 'happywan', input: { media } }).requestBody.vendorBody.input.media, media);
});

test('OpenAI parameter precedence matches the final request and billing facts', () => {
  const intent = decodeVideo({
    model: 'alias', prompt: '猫', size: '3840x2160', seconds: 2, duration: 3, resolution: '720P', audio: false,
    parameters: { resolution: '4K', duration: 4, ratio: '9:16', audio: true },
    metadata: { resolution: '480P', duration: 5, audio: true, parameters: { resolution: '1080P', duration: 6, ratio: '1:1' } },
  }, { upstreamModel: 'happywan-prime' });
  assert.equal(intent.model, 'alias');
  const sent = plugin.buildSubmitRequest(driver(intent, { upstreamModel: 'happywan-prime' })).body;
  assert.deepEqual(sent.parameters, { resolution: '720P', ratio: '9:16', duration: 2, reference_task_type: 'auto', audio: false });
  assert.deepEqual(plugin.extractUsage(driver(intent)), { seconds: 2, input_video_seconds: 0, task_type: 'text_to_video', resolution: '720P' });
});

test('OpenAI multipart supports native objects and string boolean fields', () => {
  const parameters = { resolution: '4K', dynamic_range: 'hdr', ratio: '9:16', duration: 2, audio: false, return_last_frame: false, output_format: 'mp4', watermark: false, reference_task_type: 'auto' };
  const forms = [
    { model: ['happywan-prime'], input: [JSON.stringify({ prompt: '猫' })], parameters: [JSON.stringify(parameters)] },
    { model: ['happywan-prime'], prompt: ['猫'], ...Object.fromEntries(Object.entries(parameters).map(([key, value]) => [key, [String(value)]])) },
    { model: ['happywan-prime'], metadata: [JSON.stringify({ input: { prompt: '猫' }, parameters })] },
  ];
  for (const fields of forms) {
    const intent = plugin.protocols.openai_video.decodeRequest({ model: 'happywan-prime', body: { kind: 'multipart', fields } });
    assert.deepEqual(plugin.buildSubmitRequest(driver(intent)).body, { model: 'happywan-prime', input: { prompt: '猫' }, parameters });
  }
  for (const name of ['metadata', 'input', 'parameters', 'media', 'images']) {
    assert.throws(() => plugin.protocols.openai_video.decodeRequest({ model: 'happywan', body: { kind: 'multipart', fields: { model: ['happywan'], prompt: ['猫'], [name]: ['not json'] } } }), /must be a JSON/);
  }
  assert.throws(() => plugin.protocols.openai_video.decodeRequest({ model: 'happywan', body: { kind: 'multipart', fields: { model: ['happywan'], prompt: ['猫'], audio: ['0'] } } }), /must be a boolean/);
  assert.throws(() => plugin.protocols.openai_video.decodeRequest({ model: 'happywan', body: { kind: 'multipart', fields: { model: ['happywan'], prompt: ['猫'], duration: ['2', '3'] } } }), /must be provided once/);
});

test('completion recognizes 4K usage and separates total duration from video input', () => {
  for (const usage of [
    { SR: 2160, output_video_duration: 6, input_video_duration: 4.5, duration: 10.5 },
    { resolution: '4K', input_video_duration: 4.5, duration: 10.5 },
  ]) {
    const body = { output: { task_status: 'SUCCEEDED' }, usage };
    assert.deepEqual(plugin.extractUsageOnComplete({}, { status: 'SUCCESS' }, body), { seconds: 6, input_video_seconds: 4.5, resolution: '4K' });
  }
  assert.deepEqual(plugin.extractUsageOnComplete({}, {}, { output: { task_status: 'FAILED' }, usage: { SR: 2160, duration: 6 } }), {});
});

test('native query preserves all documented 4K HDR output and usage fields', () => {
  const data = { model: 'happywan-prime', request_id: 'request', output: { task_id: 'private', task_status: 'SUCCEEDED', orig_prompt: '猫', video_url: 'https://cdn.example/video.mp4', last_frame_url: 'https://cdn.example/last.jpg', output_format: 'mp4' }, usage: { video_count: 1, duration: 2, input_video_duration: 0, output_video_duration: 2, fps: 24, SR: 2160, dynamic_range: 'hdr', ratio: '9:16' } };
  const expected = { ...data, output: { ...data.output, task_id: 'public' } };
  assert.deepEqual(plugin.native.taskStatus({}, { task_id: 'public', status: 'SUCCESS', data }), expected);
  assert.equal(plugin.listArtifacts({ status: 'SUCCESS', data })[0].mimeType, 'video/mp4');
});
