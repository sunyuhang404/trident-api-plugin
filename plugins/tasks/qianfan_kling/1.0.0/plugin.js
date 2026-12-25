// Standalone Task Plugin API v1 source: upload this file in the console.
// Qianfan's Kling-compatible API, not /beta/video/generations/qianfan-video.
// Protocol and credit rules: the supplied Qianfan document and
// https://klingai.com/document-api/pricing/base/video (2026-12-24).
const MODELS = {
  "kling-3.0": {
    maxSeconds: 15,
    defaultSeconds: 5,
    resolution: "720p",
    unitsPerSecond: { "720p": 0.6, "1080p": 0.8, "4k": 3 },
    audioUnitsPerSecond: { "720p": 0.9, "1080p": 1.2, "4k": 3 },
  },
  "kling-3.0-turbo": { maxSeconds: 15, defaultSeconds: 5, resolution: "720p", unitsPerSecond: { "720p": 0.8, "1080p": 1 } },
  "kling-3.0-omni": {
    maxSeconds: 15,
    defaultSeconds: 5,
    resolution: "720p",
    unitsPerSecond: { "720p": 0.6, "1080p": 0.8, "4k": 3 },
    audioUnitsPerSecond: { "720p": 0.8, "1080p": 1, "4k": 3 },
    inputUnitsPerSecond: { "720p": 0.9, "1080p": 1.2, "4k": 3 },
  },
  "kling-4.0": {
    maxSeconds: 30,
    maxInputSeconds: 30,
    resolution: "1080p",
    unitsPerSecond: { "720p": 1, "1080p": 1.5, "4k": 3.5 },
    inputUnitsPerSecond: { "720p": 0.6, "1080p": 0.9, "4k": 2.1 },
    hdrUnitsPerSecond: { "1080p": 0.3, "4k": 0.5 },
  },
  "kling-4.0-flash": { maxSeconds: 20, maxInputSeconds: 20, resolution: "720p", unitsPerSecond: { "720p": 0.6 }, inputUnitsPerSecond: { "720p": 0.4 } },
  "kling-4.5-preview": { maxSeconds: 45, resolution: "1080p", unitsPerSecond: { "480p": 0.4, "1080p": 1.5 } },
};
const ACTIONS = { "text-to-video": "text_to_video", "image-to-video": "image_to_video", "omni-video": "reference_to_video" };
const STATUSES = { submitted: "SUBMITTED", processing: "IN_PROGRESS", succeeded: "SUCCESS", failed: "FAILURE" };

export const meta = {
  apiVersion: 1,
  key: "qianfan_kling",
  name: { en: "Qianfan Kling", zh: "千帆可灵" },
  icon: "Kling.Color",
  version: "1.0.0",
  author: { name: "Local" },
  description: { en: "Kling video generation through Baidu Qianfan", zh: "通过百度千帆接入可灵视频模型" },
  baseUrl: "https://vod.gz.baidubce.com/async/kling",
  models: Object.keys(MODELS),
  fetchMode: "per_task",
  usageSchema: {
    units: { type: "number", unit: "credit", description: { en: "Kling credit unit price", zh: "可灵资源包单位单价" } },
  },
  usageExamples: [
    { label: "3.0 720p 5s · silent", facts: { units: 3 } },
    { label: "3.0 turbo 720p 5s", facts: { units: 4 } },
    { label: "3.0 omni 1080p 5s · video input", facts: { units: 6 } },
    { label: "4.0 1080p 10s", facts: { units: 15 } },
    { label: "4.0 flash 720p 10s", facts: { units: 6 } },
    { label: "4.5 preview 480p 10s", facts: { units: 4 } },
  ],
  protocols: [{ name: "openai_responses", supports: ["stream", "sync", "background"] }, "openai_video"],
  // Own-prefix routes leave the built-in Kling routes and channels untouched.
  routes: [
    { method: "POST", path: "/qianfan_kling/text-to-video/:model", type: "submit", decode: "textToVideo", render: "created" },
    { method: "POST", path: "/qianfan_kling/image-to-video/:model", type: "submit", decode: "imageToVideo", render: "created" },
    { method: "POST", path: "/qianfan_kling/omni-video/:model", type: "submit", decode: "omniVideo", render: "created" },
    { method: "GET", path: "/qianfan_kling/tasks", type: "query", taskIdParam: "task_ids", render: "tasks" },
  ],
};

function object(value, name) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(name + " must be a JSON object");
  return value;
}

function text(value) {
  return typeof value === "string" ? value.trim() : "";
}

function modelConfig(model) {
  if (!Object.prototype.hasOwnProperty.call(MODELS, model)) throw new Error("unsupported Qianfan Kling model");
  return MODELS[model];
}

function nativeIntent(ctx, endpoint) {
  if (!ctx.body || ctx.body.kind !== "json") throw new Error("JSON body required");
  const model = text((ctx.params || {}).model);
  const body = object(ctx.body.value, "request body");
  videoState(model, endpoint, body);
  return { kind: "submit", model: model, action: ACTIONS[endpoint], requestBody: { model: model, endpoint: endpoint, body: body } };
}

// Every billing input is read from the body actually sent upstream, not from
// a second copy of metadata. Missing prompt-controlled durations reserve the
// model maximum; the completion hook uses the measured billing duration.
function videoState(model, endpoint, body) {
  const config = modelConfig(model);
  if (!Object.prototype.hasOwnProperty.call(ACTIONS, endpoint)) throw new Error("unsupported video operation");
  if (model === "kling-3.0-omni" && endpoint !== "omni-video") throw new Error("kling-3.0-omni requires omni-video");
  if (endpoint === "omni-video" && !config.inputUnitsPerSecond) throw new Error("this model does not support omni-video");
  const settings = body.settings === undefined ? {} : object(body.settings, "settings");
  const options = body.options === undefined ? {} : object(body.options, "options");
  for (const name of ["callback_url", "external_task_id"]) {
    if (Object.prototype.hasOwnProperty.call(options, name) || Object.prototype.hasOwnProperty.call(body, name))
      throw new Error(name + " is not supported; query the gateway task instead");
  }
  for (const name of ["n", "seconds", "duration"]) {
    if (Object.prototype.hasOwnProperty.call(body, name)) throw new Error(name + " is not a native Kling field; use settings.duration for duration");
  }
  const explicitDuration = Object.prototype.hasOwnProperty.call(settings, "duration");
  const duration = explicitDuration ? settings.duration : config.defaultSeconds || config.maxSeconds;
  if (typeof duration !== "number" || !Number.isInteger(duration) || duration < 3 || duration > config.maxSeconds)
    throw new Error("settings.duration must be an integer from 3 to " + config.maxSeconds);
  const resolution = settings.resolution === undefined ? config.resolution : settings.resolution;
  if (!Object.prototype.hasOwnProperty.call(config.unitsPerSecond, resolution)) throw new Error("unsupported resolution for " + model);
  const dynamicRange = settings.dynamic_range === undefined ? "sdr" : settings.dynamic_range;
  if (!["sdr", "hdr"].includes(dynamicRange) || (dynamicRange === "hdr" && !(config.hdrUnitsPerSecond || {})[resolution]))
    throw new Error("unsupported dynamic range for this model and resolution");
  const defaultAudio = config.audioUnitsPerSecond ? "off" : "native";
  const audio = settings.audio === undefined ? defaultAudio : settings.audio;
  const allowedAudio = config.audioUnitsPerSecond
    ? ["off", "native"].concat(endpoint === "omni-video" ? ["original"] : [])
    : ["native"].concat(endpoint === "omni-video" ? ["original"] : []);
  if (!allowedAudio.includes(audio)) throw new Error("unsupported audio mode for this model");
  let hasVideo = false;
  let possibleVideo = false;
  if (endpoint === "text-to-video") {
    if (!text(body.prompt)) throw new Error("prompt is required");
    if (body.contents !== undefined) throw new Error("contents requires image-to-video or omni-video");
  } else {
    if (!Array.isArray(body.contents) || body.contents.length === 0) throw new Error("contents must be a non-empty array");
    const imageTypes =
      model === "kling-4.0-flash"
        ? ["prompt", "first_frame"]
        : ["prompt", "first_frame", "last_frame"].concat(model === "kling-4.0" ? ["middle_frame"] : model === "kling-3.0" ? ["element"] : []);
    const omniTypes = ["prompt", "first_frame", "last_frame", "refer_image", "feature_video", "base_video", "element"].concat(
      model === "kling-4.0" ? ["middle_frame", "voice"] : []
    );
    const allowedTypes = endpoint === "image-to-video" ? imageTypes : omniTypes;
    let hasImage = false;
    for (const value of body.contents) {
      const item = object(value, "contents item");
      if (!allowedTypes.includes(item.type)) throw new Error("unsupported contents type for this operation");
      if (item.type === "prompt") {
        if (!text(item.text)) throw new Error("prompt content requires text");
      } else {
        if (!text(item.url) && !text(item.id) && !(item.url && typeof item.url === "object" && item.url.__fileRef))
          throw new Error("reference content requires url or id");
        hasImage = true;
      }
      if (["feature_video", "base_video"].includes(item.type)) hasVideo = true;
      // Element ids do not reveal whether they denote a video character.
      if (item.type === "element") possibleVideo = true;
    }
    if (endpoint === "image-to-video" && !hasImage) throw new Error("image-to-video requires an image or element");
  }
  if (model === "kling-3.0-omni" && hasVideo && audio === "native") throw new Error("native audio is not supported with a reference video on kling-3.0-omni");
  return {
    model: model,
    resolution: resolution,
    audio: audio,
    hdr: dynamicRange === "hdr",
    duration: duration,
    explicitDuration: explicitDuration,
    hasVideo: hasVideo || possibleVideo,
  };
}

function videoCredits(state, outputSeconds, inputSeconds) {
  const config = modelConfig(state.model);
  const resolution = state.resolution;
  let rate = (state.audio === "native" && config.audioUnitsPerSecond ? config.audioUnitsPerSecond : config.unitsPerSecond)[resolution];
  let totalSeconds = outputSeconds;
  if (config.maxInputSeconds && inputSeconds > 0) {
    rate = config.inputUnitsPerSecond[resolution];
    totalSeconds = inputSeconds <= outputSeconds ? outputSeconds * 2 : inputSeconds + outputSeconds;
  } else if (state.hasVideo && config.inputUnitsPerSecond) {
    // A 3.0 element may be an image or a video. Reserve the dearer mode when
    // its type is unknown and retain the reservation without measured billing.
    rate = Math.max(rate, config.inputUnitsPerSecond[resolution]);
  }
  const hdr = state.hdr ? config.hdrUnitsPerSecond[resolution] * outputSeconds : 0;
  return Math.min(Number.MAX_SAFE_INTEGER, rate * totalSeconds + hdr);
}

function protocolIntent(ctx, responses) {
  if (!ctx.body || (ctx.body.kind !== "json" && (responses || ctx.body.kind !== "multipart")))
    throw new Error(responses ? "JSON body required" : "JSON or multipart body required");
  let req;
  let uploadedImage;
  if (ctx.body.kind === "json") req = object(ctx.body.value, "request body");
  else {
    req = {};
    for (const name of Object.keys(ctx.body.fields || {})) {
      const values = ctx.body.fields[name];
      if (values.length !== 1) throw new Error(name + " must be provided once");
      req[name] = values[0];
    }
    for (const name of ["metadata", "settings", "contents", "images", "options"]) {
      if (req[name] !== undefined) {
        try {
          req[name] = JSON.parse(req[name]);
        } catch (e) {
          throw new Error(name + " must contain valid JSON", { cause: e });
        }
      }
    }
    for (const file of ctx.body.files || []) {
      if (file.field !== "input_reference" || uploadedImage) throw new Error("only one input_reference file is supported");
      uploadedImage = { __fileRef: file.ref, encoding: "dataUrl", maxBytes: 10485760 };
    }
  }
  const model = text(ctx.upstreamModel || ctx.model || req.model);
  const config = modelConfig(model);
  const metadata = req.metadata === undefined ? {} : object(req.metadata, "metadata");
  const body = Object.assign({}, metadata);
  const settings = Object.assign(
    {},
    body.settings === undefined ? {} : object(body.settings, "metadata.settings"),
    req.settings === undefined ? {} : object(req.settings, "settings")
  );
  body.settings = settings;
  if (req.options !== undefined) body.options = req.options;
  if (req.contents !== undefined) body.contents = req.contents;
  const texts = [];
  const images = [];
  if (responses && req.input !== undefined) {
    if (typeof req.input === "string") texts.push(req.input);
    else if (Array.isArray(req.input)) {
      for (const item of req.input) {
        if (typeof item === "string") {
          texts.push(item);
          continue;
        }
        const message = object(item, "input item");
        const content = message.content === undefined ? [message] : Array.isArray(message.content) ? message.content : [message.content];
        for (const part of content) {
          if (typeof part === "string") {
            texts.push(part);
            continue;
          }
          const entry = object(part, "input content");
          if (["input_text", "text"].includes(entry.type) && typeof entry.text === "string") texts.push(entry.text);
          if (["input_image", "image_url"].includes(entry.type)) {
            const url = typeof entry.image_url === "string" ? entry.image_url : (entry.image_url || {}).url;
            if (!text(url)) throw new Error("input image requires image_url");
            images.push(text(url));
          }
        }
      }
    } else throw new Error("input must be a string or array");
  }
  const prompt = text(req.prompt) || texts.filter(text).join("\n") || text(body.prompt);
  if (req.images !== undefined && !Array.isArray(req.images)) throw new Error("images must be an array");
  for (const image of [req.input_reference, req.image].concat(req.images || [])) {
    if (image === undefined) continue;
    if (!text(image)) throw new Error("image must be a URL or Base64 string");
    if (!images.includes(text(image))) images.push(text(image));
  }
  if (uploadedImage) images.unshift(uploadedImage);
  const seconds =
    req.seconds !== undefined ? req.seconds : req.duration !== undefined ? req.duration : body.seconds !== undefined ? body.seconds : body.duration;
  if (seconds !== undefined) {
    if (typeof seconds !== "number" && (typeof seconds !== "string" || !seconds.trim())) throw new Error("duration must be a number");
    settings.duration = Number(seconds);
  }
  const mode = req.mode !== undefined ? req.mode : body.mode;
  if (mode !== undefined) {
    const resolutions = { std: "720p", pro: "1080p", "4k": "4k" };
    if (!Object.prototype.hasOwnProperty.call(resolutions, mode)) throw new Error("unsupported mode");
    if (settings.resolution === undefined) settings.resolution = resolutions[mode];
  }
  if (req.resolution !== undefined) settings.resolution = req.resolution;
  const sound = req.sound !== undefined ? req.sound : body.sound;
  if (sound !== undefined) {
    if (!["on", "off"].includes(sound)) throw new Error("sound must be on or off");
    settings.audio = sound === "on" ? "native" : "off";
  }
  const size = req.size !== undefined ? req.size : body.size;
  const ratios = model.startsWith("kling-3.") ? ["16:9", "9:16", "1:1"] : ["21:9", "16:9", "9:16", "1:1", "4:3", "3:4"];
  if (size !== undefined) {
    if (typeof size !== "string" || !/^\d+x\d+$/.test(size)) throw new Error("size must be WIDTHxHEIGHT");
    const dimensions = size.split("x").map(Number);
    if (
      !dimensions.every(function (value) {
        return Number.isFinite(value) && value > 0;
      })
    )
      throw new Error("size must contain positive dimensions");
    if (settings.aspect_ratio === undefined) {
      let closest = ratios[0];
      let distance = Infinity;
      for (const ratio of ratios) {
        const sides = ratio.split(":").map(Number);
        const candidate = Math.abs(Math.log(dimensions[0] / dimensions[1] / (sides[0] / sides[1])));
        if (candidate < distance) {
          closest = ratio;
          distance = candidate;
        }
      }
      settings.aspect_ratio = closest;
    }
    if (settings.resolution === undefined) {
      const height = Math.min(dimensions[0], dimensions[1]);
      const resolutions = Object.keys(config.unitsPerSecond);
      settings.resolution = resolutions[0];
      let distance = Infinity;
      for (const resolution of resolutions) {
        const value = resolution === "4k" ? 2160 : Number.parseInt(resolution, 10);
        if (Math.abs(height - value) < distance) {
          settings.resolution = resolution;
          distance = Math.abs(height - value);
        }
      }
    }
  }
  for (const name of ["seconds", "duration", "mode", "sound", "size"]) delete body[name];
  if (body.contents === undefined && images.length) {
    body.contents = [];
    if (prompt) body.contents.push({ type: "prompt", text: prompt });
    for (let i = 0; i < images.length; i++) body.contents.push({ type: i === 0 ? "first_frame" : i === 1 ? "last_frame" : "refer_image", url: images[i] });
  }
  let endpoint = "text-to-video";
  if (
    model === "kling-3.0-omni" ||
    (Array.isArray(body.contents) &&
      body.contents.some(function (item) {
        return (
          item &&
          (["refer_image", "feature_video", "base_video", "voice"].includes(item.type) ||
            (item.type === "element" && ["kling-4.0", "kling-4.0-flash"].includes(model)))
        );
      }))
  )
    endpoint = "omni-video";
  else if (body.contents !== undefined) endpoint = "image-to-video";
  if (endpoint === "text-to-video") body.prompt = prompt;
  else {
    delete body.prompt;
    if (endpoint === "image-to-video") delete settings.aspect_ratio;
    if (body.contents === undefined) body.contents = prompt ? [{ type: "prompt", text: prompt }] : [];
    else if (
      Array.isArray(body.contents) &&
      prompt &&
      !body.contents.some(function (item) {
        return item && item.type === "prompt";
      })
    )
      body.contents = [{ type: "prompt", text: prompt }].concat(body.contents);
  }
  videoState(model, endpoint, body);
  return { kind: "submit", model: text(ctx.model || req.model), action: ACTIONS[endpoint], requestBody: { model: model, endpoint: endpoint, body: body } };
}

function requestHeaders(ctx) {
  const key = text(ctx.apiKey);
  if (!key || /\s/.test(key)) throw new Error("a complete Baidu API Key without a Bearer prefix is required");
  return { Accept: "application/json", "Content-Type": "application/json", Authorization: "Bearer " + key };
}

function apiRoot(ctx) {
  return (text(ctx.baseUrl) || meta.baseUrl).replace(/\/+$/, "");
}

export function buildSubmitRequest(ctx) {
  const req = object(ctx.requestBody, "normalized request");
  const model = text(ctx.upstreamModel || req.model || ctx.model);
  const body = object(req.body, "normalized body");
  videoState(model, req.endpoint, body);
  return { method: "POST", url: apiRoot(ctx) + "/" + req.endpoint + "/" + model, headers: requestHeaders(ctx), body: body, action: ACTIONS[req.endpoint] };
}

export function extractUsage(ctx) {
  if (ctx.usagePurpose === "billing_ratios") return null;
  const req = object(ctx.requestBody, "normalized request");
  const state = videoState(text(ctx.upstreamModel || req.model || ctx.model), req.endpoint, object(req.body, "normalized body"));
  const config = modelConfig(state.model);
  return { units: videoCredits(state, state.duration, state.hasVideo ? config.maxInputSeconds || 0 : 0) };
}

export function parseSubmitResponse(ctx, response) {
  const body = object(response.body, "upstream response");
  if (body.code !== 0) throw new Error(text(body.message) || "Qianfan Kling submission failed");
  const data = object(body.data, "upstream task");
  if (!text(data.id)) throw new Error("missing upstream task id");
  const req = object(ctx.requestBody, "normalized request");
  const state = videoState(text(ctx.upstreamModel || req.model || ctx.model), req.endpoint, object(req.body, "normalized body"));
  return { taskId: data.id, taskData: body, state: state };
}

export function buildQueryRequest(ctx) {
  if (!text(ctx.taskId)) throw new Error("task id is required");
  return { method: "GET", url: apiRoot(ctx) + "/tasks?task_ids=" + encodeURIComponent(ctx.taskId), headers: requestHeaders(ctx) };
}

function taskEntry(body, taskId) {
  if (!body || typeof body !== "object" || body.code !== 0) return {};
  if (Array.isArray(body.data)) {
    if (taskId)
      return (
        body.data.find(function (item) {
          return item && item.id === taskId;
        }) || {}
      );
    return body.data.length === 1 && body.data[0] ? body.data[0] : {};
  }
  const entry = body.data;
  return entry && typeof entry === "object" && (!taskId || entry.id === taskId) ? entry : {};
}

function videoOutput(entry) {
  return (Array.isArray(entry.outputs) ? entry.outputs : []).find(function (output) {
    return output && output.type === "video" && text(output.url);
  });
}

export function parseTaskResult(ctx, body) {
  const entry = taskEntry(body, ctx.taskId);
  const status = Object.prototype.hasOwnProperty.call(STATUSES, entry.status) ? STATUSES[entry.status] : undefined;
  if (!status) return { status: "UNKNOWN", reason: text(body && body.message) || "unrecognized Qianfan Kling task response" };
  const output = status === "SUCCESS" ? videoOutput(entry) : undefined;
  if (status === "SUCCESS" && !output) return { status: "UNKNOWN", reason: "successful task has no video output" };
  return {
    taskId: entry.id,
    status: status,
    progress: status === "SUCCESS" || status === "FAILURE" ? "100%" : status === "IN_PROGRESS" ? "50%" : "0%",
    reason: text(entry.message),
    url: output ? output.url : "",
  };
}

// Keep zero deductions, reject malformed/negative facts, and saturate enormous
// positive upstream values before arithmetic. The host owns quota conversion
// and audits saturation at its stricter int32 boundary.
function measuredNumber(value) {
  if (typeof value === "number") return Number.isFinite(value) && value >= 0 ? Math.min(value, Number.MAX_SAFE_INTEGER) : null;
  if (typeof value !== "string" || !/^\d+(?:\.\d+)?$/.test(value.trim())) return null;
  return Math.min(Number(value.trim()), Number.MAX_SAFE_INTEGER);
}

export function extractUsageOnComplete(ctx, result, body) {
  const entry = taskEntry(body, ctx.taskId);
  if (result.status !== "SUCCESS" || entry.status !== "succeeded") return null;
  if (entry.billing !== undefined && (!Array.isArray(entry.billing) || entry.billing.length > 0)) {
    if (!Array.isArray(entry.billing)) return null;
    let total = 0;
    for (const deduction of entry.billing) {
      if (!deduction || typeof deduction !== "object") return null;
      let value;
      if (deduction.charge_type === "unit") {
        if (deduction.package_type && deduction.package_type !== "video") return null;
        value = measuredNumber(deduction.amount);
      } else if (deduction.charge_type === "cash" && deduction.currency === "CNY") {
        // One video credit equals one CNY at list price. amount is discounted
        // cash, NOT the credit quantity. USD cannot be reinterpreted as CNY.
        value = measuredNumber(deduction.list_price);
      } else return null;
      if (value === null) return null;
      total = Math.min(Number.MAX_SAFE_INTEGER, total + value);
    }
    return { units: total };
  }
  const state = ctx.state;
  if (!state || !Object.prototype.hasOwnProperty.call(MODELS, state.model)) return null;
  const usage = entry.usage || {};
  let output = measuredNumber(usage.output_duration);
  // 3.0's default duration is fixed. Prompt-controlled models must report
  // output_duration; media-file duration is not a billable duration.
  if (output === null && (state.explicitDuration || MODELS[state.model].defaultSeconds)) output = state.duration;
  if (!(output > 0)) return null;
  let input = measuredNumber(usage.input_duration);
  if (MODELS[state.model].maxInputSeconds && state.hasVideo && input === null) return null;
  if (input === null) input = 0;
  return { units: videoCredits(state, Math.min(output, 3600), Math.min(input, 3600)) };
}

function renderedEntry(task) {
  const entry = Object.assign({}, taskEntry(task.data), { id: task.task_id });
  const statuses = { NOT_START: "submitted", SUBMITTED: "submitted", QUEUED: "submitted", IN_PROGRESS: "processing", SUCCESS: "succeeded", FAILURE: "failed" };
  entry.status = statuses[task.status] || "unknown";
  if (task.status === "FAILURE") entry.message = task.fail_reason || entry.message || "task failed";
  return entry;
}

export const native = {
  textToVideo: function (ctx) {
    return nativeIntent(ctx, "text-to-video");
  },
  imageToVideo: function (ctx) {
    return nativeIntent(ctx, "image-to-video");
  },
  omniVideo: function (ctx) {
    return nativeIntent(ctx, "omni-video");
  },
  created: function (_ctx, task) {
    return { code: 0, message: "", request_id: text((task.data || {}).request_id), data: renderedEntry(task) };
  },
  tasks: function (_ctx, task) {
    return { code: 0, message: "", request_id: text((task.data || {}).request_id), data: [renderedEntry(task)] };
  },
  error: function (_ctx, error) {
    return { code: error.code, message: error.message, request_id: error.requestId };
  },
};

export function listArtifacts(task) {
  return task.status === "SUCCESS" && videoOutput(taskEntry(task.data)) ? [{ key: "video", type: "video" }] : [];
}

export function buildContentRequest(ctx) {
  if (ctx.artifactKey !== "video") throw new Error("artifact_not_found");
  const output = videoOutput(taskEntry(ctx.data));
  if (!output) throw new Error("artifact_not_found");
  return { method: (ctx.clientRequest || {}).method || "GET", url: output.url, credentialless: true };
}

function responsesVideoText(ctx) {
  const url = text(((ctx.artifacts || {}).video || {}).url);
  if (!url) throw new Error("video artifact is unavailable");
  const escaped = url.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return '<video controls src="' + escaped + '"></video>';
}

export const protocols = {
  openai_video: {
    decodeRequest: function (ctx) {
      return protocolIntent(ctx, false);
    },
    render: function (_ctx, task) {
      const entry = renderedEntry(task);
      const output = videoOutput(entry);
      const result = {
        object: "video",
        id: task.task_id,
        status: { submitted: "queued", processing: "in_progress", succeeded: "completed", failed: "failed" }[entry.status] || "unknown",
      };
      if (output) result.seconds = output.duration;
      if (entry.status === "failed") result.error = { code: "task_failed", message: entry.message };
      return result;
    },
  },
  openai_responses: {
    decodeRequest: function (ctx) {
      return protocolIntent(ctx, true);
    },
    renderFinal: function (ctx, _task) {
      return {
        output: [
          {
            type: "message",
            status: "completed",
            role: "assistant",
            content: [{ type: "output_text", text: responsesVideoText(ctx), annotations: [], logprobs: [] }],
          },
        ],
        metadata: { vendor: "qianfan_kling" },
      };
    },
    renderEvents: function (ctx, task, previousState) {
      const status = task.status;
      const progress = Number(String(task.progress || "0").replace("%", ""));
      const state = { status: status, progress: Number.isFinite(progress) && progress >= 0 && progress <= 100 ? progress : 0 };
      if (previousState && previousState.status === status && previousState.progress === state.progress)
        return { events: [], state: state, done: status === "SUCCESS" || status === "FAILURE" };
      if (status === "SUCCESS") return { events: [{ type: "output", data: responsesVideoText(ctx) }], state: state, done: true };
      if (status === "FAILURE")
        return { events: [{ type: "error", code: "task_failed", message: task.fail_reason || "task failed" }], state: state, done: true };
      return { events: [{ type: "progress", message: String(status || "UNKNOWN").toLowerCase(), progress: state.progress }], state: state, done: false };
    },
  },
};
