// HappyWan video generation task plugin.
// https://help.aliyun.com/zh/model-studio/happywan-video-generation-api-reference
//
// Prices stay in the console. task_type × resolution is the pricing matrix;
// seconds is the only billed quantity. Audio on or off is the same price.

const MODELS = ["happywan", "happywan-prime"];
const RESOLUTIONS = ["480P", "720P", "1080P"];
const RATIOS = ["adaptive", "21:9", "16:9", "4:3", "1:1", "3:4", "9:16"];
// Exact pixels from the HappyWan ratio table. OpenAI size uses width x height;
// 1280x720 and 720x1280 are the sizes that match this table.
const PIXEL_SIZES = {
  "854x480": ["480P", "16:9"],
  "752x560": ["480P", "4:3"],
  "640x640": ["480P", "1:1"],
  "560x752": ["480P", "3:4"],
  "480x854": ["480P", "9:16"],
  "992x432": ["480P", "21:9"],
  "1280x720": ["720P", "16:9"],
  "1112x834": ["720P", "4:3"],
  "960x960": ["720P", "1:1"],
  "834x1112": ["720P", "3:4"],
  "720x1280": ["720P", "9:16"],
  "1470x630": ["720P", "21:9"],
  "1920x1080": ["1080P", "16:9"],
  "1664x1248": ["1080P", "4:3"],
  "1440x1440": ["1080P", "1:1"],
  "1248x1664": ["1080P", "3:4"],
  "1080x1920": ["1080P", "9:16"],
  "2206x946": ["1080P", "21:9"],
};
const TASK_TYPES = ["text_to_video", "first_frame", "last_frame", "first_last_frame", "reference", "edit", "extend"];
const MEDIA_LIMITS = { first_frame: 1, last_frame: 1, reference_image: 50, reference_video: 10, reference_audio: 10 };
const FRAME_TYPES = ["first_frame", "last_frame"];
const REFERENCE_TYPES = ["reference_image", "reference_video", "reference_audio"];
const TASK_TYPE_VALUES = ["auto", "reference", "edit", "extend"];
const MAX_PROMPT = 25000;
const MIN_DURATION = 2;
const MAX_DURATION = 45;

const TASK_TYPE_LABELS = {
  text_to_video: { en: "Text to video", zh: "文生视频" },
  first_frame: { en: "First frame", zh: "首帧生视频" },
  last_frame: { en: "Last frame", zh: "尾帧生视频" },
  first_last_frame: { en: "First and last frame", zh: "首尾帧生视频" },
  reference: { en: "Reference to video", zh: "参考生视频" },
  edit: { en: "Video edit", zh: "视频编辑" },
  extend: { en: "Video extend", zh: "视频延长" },
};

const RESOLUTION_LABELS = {
  "480P": { en: "480P", zh: "480P" },
  "720P": { en: "720P", zh: "720P" },
  "1080P": { en: "1080P", zh: "1080P" },
};

const USAGE_SCHEMA = {
  seconds: {
    type: "number",
    unit: "second",
    description: { en: "Video generation unit price", zh: "视频生成单价" },
  },
  // Official billing charges input video seconds separately. The rate still
  // follows the output resolution, so it is a second price on every row.
  input_video_seconds: {
    type: "number",
    unit: "second",
    description: { en: "Video input unit price", zh: "视频输入单价" },
  },
  resolution: {
    enum: RESOLUTIONS,
    enumLabels: RESOLUTION_LABELS,
    description: { en: "Output video resolution", zh: "输出视频分辨率" },
  },
  task_type: {
    enum: TASK_TYPES,
    enumLabels: TASK_TYPE_LABELS,
    description: { en: "Video task type", zh: "视频任务类型" },
  },
};

const USAGE_EXAMPLES = TASK_TYPES.map(function (taskType) {
  return {
    label: TASK_TYPE_LABELS[taskType].zh + " · 1080P · 5秒",
    facts: { seconds: 5, input_video_seconds: taskType === "edit" || taskType === "extend" ? 5 : 0, resolution: "1080P", task_type: taskType },
  };
}).concat([
  { label: "文生视频 · 720P · 5秒", facts: { seconds: 5, input_video_seconds: 0, resolution: "720P", task_type: "text_to_video" } },
  { label: "文生视频 · 480P · 5秒", facts: { seconds: 5, input_video_seconds: 0, resolution: "480P", task_type: "text_to_video" } },
]);

export const meta = {
  apiVersion: 1,
  key: "happywan",
  name: "HappyWan",
  icon: "text:HW",
  description: {
    en: "Alibaba Model Studio HappyWan video generation",
    zh: "阿里云百炼 HappyWan 视频生成",
  },
  version: "1.0.1",
  author: { name: "sunyuhang404", url: "https://github.com/sunyuhang404/trident-api-plugin" },
  models: MODELS,
  fetchMode: "per_task",
  upstreams: ["vendor", "new_api"],
  requiredCapabilities: ["duration-auto@1"],
  usageSchema: USAGE_SCHEMA,
  usageExamples: USAGE_EXAMPLES,
  usageProfiles: [{ models: MODELS, schema: USAGE_SCHEMA, examples: USAGE_EXAMPLES }],
  // Official HappyWan paths. The gateway also serves each under /happywan.
  // The unprefixed path is shared with the Bailian plugin; this route only
  // accepts the two HappyWan models.
  routes: [
    {
      method: "POST",
      path: "/api/v1/services/aigc/video-generation/video-synthesis",
      type: "submit",
      models: MODELS,
      decode: "createVideo",
      render: "taskCreated",
    },
    { method: "GET", path: "/api/v1/tasks/:task_id", type: "query", render: "taskStatus" },
  ],
  protocols: [{ name: "openai_video", models: MODELS }],
};

function trimmed(value) {
  return String(value || "").trim();
}

function apiRoot(ctx) {
  const base = String(ctx.baseUrl || "").replace(/\/+$/, "");
  return base + (ctx.upstream && ctx.upstream.kind === "new_api" ? "/happywan" : "");
}

function objectValue(value, name) {
  if (value === undefined || value === null) return {};
  if (typeof value !== "object" || Array.isArray(value)) throw new Error(name + " must be an object");
  return value;
}

function headerValue(ctx, name) {
  const headers = (ctx && ctx.requestHeaders) || {};
  const wanted = name.toLowerCase();
  for (const key of Object.keys(headers)) {
    if (key.toLowerCase() === wanted) return trimmed(headers[key]);
  }
  return "";
}

function assertModel(model) {
  if (!MODELS.includes(model)) throw new Error("unsupported HappyWan model: " + (model || ""));
  return model;
}

function parsePrompt(value, required) {
  if (value === undefined || value === null || value === "") {
    if (required) throw new Error("prompt is required");
    return "";
  }
  if (typeof value !== "string") throw new Error("prompt must be a string");
  if (value.length > MAX_PROMPT) throw new Error("prompt must be at most 25000 characters");
  return value;
}

function parseDuration(value) {
  if (value === undefined || value === null || value === "") return -1;
  if (typeof value !== "number" && typeof value !== "string") throw new Error("duration must be an integer");
  const text = typeof value === "string" ? value.trim() : value;
  if (text === "") return -1;
  const n = typeof text === "number" ? text : Number(text);
  if (!Number.isInteger(n) || (n !== -1 && (n < MIN_DURATION || n > MAX_DURATION))) {
    throw new Error("duration must be -1 or an integer from 2 to 45");
  }
  return n;
}

// resolution and ratio already set on parameters win. A named size such as
// 720P only fills a missing resolution. A width x height fills whichever of
// resolution and ratio is still missing. An unknown pixel size is rejected.
function applyVideoSize(parameters, size) {
  if (size === undefined || size === null || size === "") return;
  const text = trimmed(size);
  const named = text.toUpperCase();
  if (RESOLUTIONS.includes(named)) {
    if (parameters.resolution === undefined) parameters.resolution = named;
    return;
  }
  const pixels = text.replace(/×/g, "x").replace(/\*/g, "x").toLowerCase();
  if (!/^\d+x\d+$/.test(pixels)) throw new Error("size must be 480P, 720P, 1080P, or width x height");
  const spec = PIXEL_SIZES[pixels];
  if (!spec) throw new Error("size " + text + " is not a supported HappyWan resolution");
  if (parameters.resolution === undefined) parameters.resolution = spec[0];
  if (parameters.ratio === undefined) parameters.ratio = spec[1];
}

function normalizeResolution(value) {
  if (value === undefined || value === null || value === "") return "1080P";
  const text = String(value).trim().toUpperCase();
  if (!RESOLUTIONS.includes(text)) throw new Error("resolution must be 480P, 720P, or 1080P");
  return text;
}

function normalizeRatio(value, taskType) {
  const ratio = value === undefined || value === null || value === "" ? "adaptive" : String(value).trim();
  if ((taskType === "edit" || taskType === "extend") && ratio !== "adaptive") {
    throw new Error(taskType + " requires ratio adaptive");
  }
  if (!RATIOS.includes(ratio)) throw new Error("ratio must be one of " + RATIOS.join(", "));
  return ratio;
}

function booleanParameter(value, name) {
  if (value === undefined) return undefined;
  if (typeof value !== "boolean") throw new Error(name + " must be a boolean");
  return value;
}

function normalizeMedia(media) {
  if (media === undefined || media === null) return [];
  if (!Array.isArray(media)) throw new Error("media must be an array");
  const counts = {};
  return media.map(function (item, index) {
    if (!item || typeof item !== "object" || Array.isArray(item)) throw new Error("media[" + index + "] must be an object");
    const type = trimmed(item.type);
    if (!Object.prototype.hasOwnProperty.call(MEDIA_LIMITS, type)) throw new Error("media[" + index + "].type is not supported");
    const url = trimmed(item.url);
    if (!url) throw new Error("media[" + index + "].url is required");
    counts[type] = (counts[type] || 0) + 1;
    if (counts[type] > MEDIA_LIMITS[type]) throw new Error(type + " exceeds the limit of " + MEDIA_LIMITS[type]);
    return Object.assign({}, item, { type: type, url: url });
  });
}

function countOf(media, type) {
  let count = 0;
  for (const item of media) if (item.type === type) count += 1;
  return count;
}

function hasAny(media, types) {
  return media.some(function (item) {
    return types.includes(item.type);
  });
}

// Official combinations: frames and reference media are mutually exclusive.
// edit and extend need at least one reference_video. auto is the default and
// can be classified when the media cannot be edit or extend. A reference
// video can be reference, edit, or extend, so auto does not pick a price row.
function classify(media, declared) {
  const frames = hasAny(media, FRAME_TYPES);
  const references = hasAny(media, REFERENCE_TYPES);
  if (frames && references) throw new Error("first_frame and last_frame cannot be combined with reference media");
  const taskType = declared || "auto";
  if (taskType === "edit" || taskType === "extend") {
    if (frames) throw new Error(taskType + " cannot include first_frame or last_frame");
    if (!countOf(media, "reference_video")) throw new Error(taskType + " requires reference_video");
    return taskType;
  }
  if (taskType === "reference") {
    if (frames) throw new Error("reference cannot include first_frame or last_frame");
    if (!references) throw new Error("reference requires reference media");
    return "reference";
  }
  if (taskType !== "auto") throw new Error("reference_task_type must be auto, reference, edit, or extend");
  if (references) {
    if (countOf(media, "reference_video")) throw new Error("reference_video requires reference_task_type reference, edit, or extend");
    return "reference";
  }
  if (countOf(media, "first_frame") && countOf(media, "last_frame")) return "first_last_frame";
  if (countOf(media, "first_frame")) return "first_frame";
  if (countOf(media, "last_frame")) return "last_frame";
  return "text_to_video";
}

function prepare(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("request body must be an object");
  for (const key of Object.keys(body)) {
    if (key !== "model" && key !== "input" && key !== "parameters") throw new Error("unsupported field: " + key);
  }
  const model = assertModel(trimmed(body.model));
  const input = objectValue(body.input, "input");
  for (const key of Object.keys(input)) {
    if (key !== "prompt" && key !== "media") throw new Error("unsupported input field: " + key);
  }
  const parameters = objectValue(body.parameters, "parameters");
  for (const key of Object.keys(parameters)) {
    if (!["resolution", "ratio", "duration", "audio", "return_last_frame", "output_format", "watermark", "reference_task_type"].includes(key)) {
      throw new Error("unsupported parameter: " + key);
    }
  }
  const media = normalizeMedia(input.media);
  let declared = parameters.reference_task_type;
  if (declared !== undefined && declared !== null && declared !== "") {
    declared = trimmed(declared);
    if (!TASK_TYPE_VALUES.includes(declared)) throw new Error("reference_task_type must be auto, reference, edit, or extend");
  } else {
    declared = "";
  }
  const taskType = classify(media, declared);
  const prompt = parsePrompt(input.prompt, taskType === "text_to_video");
  if (!prompt && !media.length) throw new Error("prompt or media is required");
  const duration = parseDuration(parameters.duration);
  if (taskType === "edit" && duration !== -1) throw new Error("edit requires duration -1");
  const resolution = normalizeResolution(parameters.resolution);
  const ratio = normalizeRatio(parameters.ratio, taskType);
  const audio = booleanParameter(parameters.audio, "audio");
  const returnLastFrame = booleanParameter(parameters.return_last_frame, "return_last_frame");
  const watermark = booleanParameter(parameters.watermark, "watermark");
  let outputFormat = parameters.output_format;
  if (outputFormat !== undefined && outputFormat !== null && outputFormat !== "") {
    outputFormat = trimmed(outputFormat);
    if (outputFormat !== "mp4" && outputFormat !== "mov") throw new Error("output_format must be mp4 or mov");
  } else {
    outputFormat = undefined;
  }
  const sentInput = {};
  if (prompt) sentInput.prompt = prompt;
  if (media.length) sentInput.media = media;
  const sentParameters = {
    resolution: resolution,
    ratio: ratio,
    duration: duration,
    reference_task_type: taskType === "reference" || taskType === "edit" || taskType === "extend" ? taskType : "auto",
  };
  if (audio !== undefined) sentParameters.audio = audio;
  if (returnLastFrame !== undefined) sentParameters.return_last_frame = returnLastFrame;
  if (watermark !== undefined) sentParameters.watermark = watermark;
  if (outputFormat !== undefined) sentParameters.output_format = outputFormat;
  return {
    taskType: taskType,
    resolution: resolution,
    duration: duration,
    vendorBody: { model: model, input: sentInput, parameters: sentParameters },
  };
}

function reserveSeconds(duration) {
  return duration === -1 ? MAX_DURATION : duration;
}

function positiveNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function resolutionFromUsage(usage) {
  const sr = Number(usage && usage.SR);
  if (sr === 480 || sr === 720 || sr === 1080) return sr + "P";
  const text = trimmed(usage && usage.resolution).toUpperCase();
  return RESOLUTIONS.includes(text) ? text : "";
}

function vendorFromProtocol(model, req) {
  if (!req || typeof req !== "object" || Array.isArray(req)) throw new Error("request body must be an object");
  const metadata = req.metadata === undefined ? {} : objectValue(req.metadata, "metadata");
  const input = {};
  if (req.prompt !== undefined) input.prompt = req.prompt;
  if (metadata.media !== undefined) {
    input.media = metadata.media;
  } else {
    if (req.input_reference && (req.image || req.images)) throw new Error("use either input_reference or images");
    const images = [];
    if (trimmed(req.input_reference)) images.push(trimmed(req.input_reference));
    if (trimmed(req.image)) images.push(trimmed(req.image));
    if (req.images !== undefined) {
      if (!Array.isArray(req.images)) throw new Error("images must be an array");
      for (const image of req.images) if (trimmed(image)) images.push(trimmed(image));
    }
    if (images.length > 2) throw new Error("at most two images are accepted; put reference media in metadata.media");
    const media = [];
    if (images.length >= 1) media.push({ type: "first_frame", url: images[0] });
    if (images.length === 2) media.push({ type: "last_frame", url: images[1] });
    if (media.length) input.media = media;
  }
  const parameters = {};
  if (req.resolution !== undefined) parameters.resolution = req.resolution;
  else if (metadata.resolution !== undefined) parameters.resolution = metadata.resolution;
  if (req.ratio !== undefined) parameters.ratio = req.ratio;
  else if (metadata.ratio !== undefined) parameters.ratio = metadata.ratio;
  applyVideoSize(parameters, req.size);
  const duration = req.seconds !== undefined ? req.seconds : req.duration !== undefined ? req.duration : metadata.duration;
  if (duration !== undefined) parameters.duration = duration;
  if (metadata.reference_task_type !== undefined) parameters.reference_task_type = metadata.reference_task_type;
  if (metadata.audio !== undefined) parameters.audio = metadata.audio;
  if (metadata.return_last_frame !== undefined) parameters.return_last_frame = metadata.return_last_frame;
  if (metadata.output_format !== undefined) parameters.output_format = metadata.output_format;
  if (metadata.watermark !== undefined) parameters.watermark = metadata.watermark;
  return { model: model, input: input, parameters: parameters };
}

function outputOf(body) {
  const output = body && body.output;
  return output && typeof output === "object" && !Array.isArray(output) ? output : {};
}

const ERROR_CODES = { 400: "InvalidParameter", 401: "InvalidApiKey", 403: "AccessDenied", 404: "InvalidTask", 429: "Throttling" };

export const native = {
  createVideo: function (ctx) {
    if (!ctx.body || ctx.body.kind !== "json") throw new Error("JSON body required");
    const prepared = prepare(ctx.body.value);
    return {
      kind: "submit",
      model: prepared.vendorBody.model,
      action: prepared.taskType,
      requestBody: { model: prepared.vendorBody.model, vendorBody: prepared.vendorBody },
    };
  },
  taskCreated: function (ctx, task) {
    const data = task.data && typeof task.data === "object" && !Array.isArray(task.data) ? task.data : {};
    const output = Object.assign({}, outputOf(data), { task_id: task.task_id });
    return Object.assign({}, data, { output: output });
  },
  taskStatus: function (ctx, task) {
    const data = task.data && typeof task.data === "object" && !Array.isArray(task.data) ? task.data : {};
    const output = Object.assign({}, outputOf(data), { task_id: task.task_id });
    if (task.status === "FAILURE" && ["PENDING", "RUNNING", undefined].includes(output.task_status)) {
      output.task_status = "FAILED";
      output.code = "InternalError";
      output.message = task.fail_reason || "task failed";
    }
    return Object.assign({}, data, { output: output });
  },
  error: function (ctx, error) {
    if (error.httpStatus === 404 && ctx.params && ctx.params.task_id) {
      return {
        __status: 200,
        __body: { output: { task_id: ctx.params.task_id, task_status: "UNKNOWN" } },
      };
    }
    return { code: ERROR_CODES[error.httpStatus] || "InternalError", message: error.message };
  },
};

export function buildSubmitRequest(ctx) {
  const req = ctx.requestBody || {};
  const prepared = prepare(req.vendorBody || req);
  const body = prepared.vendorBody;
  body.model = ctx.upstreamModel || body.model;
  const headers = {
    Authorization: "Bearer " + ctx.apiKey,
    "Content-Type": "application/json",
    Accept: "application/json",
    "X-DashScope-Async": "enable",
  };
  if (headerValue(ctx, "X-DashScope-OssResourceResolve") === "enable") headers["X-DashScope-OssResourceResolve"] = "enable";
  return {
    url: apiRoot(ctx) + "/api/v1/services/aigc/video-generation/video-synthesis",
    method: "POST",
    headers: headers,
    body: body,
    action: prepared.taskType,
    rewriteModel: body.model,
  };
}

export function parseSubmitResponse(ctx, resp) {
  const taskId = trimmed(outputOf(resp.body).task_id);
  if (!taskId) throw new Error("task_id is empty");
  return { taskId: taskId, taskData: resp.body };
}

function reservedInputSeconds(vendorBody) {
  const media = vendorBody && vendorBody.input && Array.isArray(vendorBody.input.media) ? vendorBody.input.media : [];
  for (const item of media) {
    if (item && item.type === "reference_video") return MAX_DURATION;
  }
  return 0;
}

function nonNegativeNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

export function extractUsage(ctx) {
  const req = ctx.requestBody || {};
  const prepared = prepare(req.vendorBody || req);
  const seconds = reserveSeconds(prepared.duration);
  if (ctx.usagePurpose === "billing_ratios") return { seconds: seconds };
  return {
    seconds: seconds,
    input_video_seconds: reservedInputSeconds(prepared.vendorBody),
    task_type: prepared.taskType,
    resolution: prepared.resolution,
  };
}

export function buildQueryRequest(ctx) {
  return {
    url: apiRoot(ctx) + "/api/v1/tasks/" + ctx.taskId,
    method: "GET",
    headers: { Accept: "application/json", Authorization: "Bearer " + ctx.apiKey },
  };
}

export function parseTaskResult(ctx, body) {
  const output = outputOf(body);
  const status = output.task_status;
  if (status === "PENDING") return { status: "QUEUED" };
  if (status === "RUNNING") return { status: "IN_PROGRESS" };
  if (status === "SUCCEEDED") {
    return { status: "SUCCESS", progress: "100%", url: trimmed(output.video_url) };
  }
  if (status === "FAILED" || status === "CANCELED" || status === "UNKNOWN") {
    const reason = trimmed(output.message) || trimmed(body && body.message) || status;
    return { status: "FAILURE", reason: reason };
  }
  return { status: "UNKNOWN", reason: "unrecognized status: " + String(status || "") };
}

export function listArtifacts(task) {
  if (task.status !== "SUCCESS") return [];
  const output = outputOf(task.data);
  const artifacts = [];
  if (trimmed(output.video_url)) {
    artifacts.push({ key: "video", type: "video", mimeType: output.output_format === "mov" ? "video/quicktime" : "video/mp4" });
  }
  if (trimmed(output.last_frame_url)) artifacts.push({ key: "last_frame", type: "image", mimeType: "image/jpeg" });
  return artifacts;
}

export function buildContentRequest(ctx) {
  const output = outputOf(ctx.data);
  const urls = { video: output.video_url, last_frame: output.last_frame_url };
  const url = trimmed(urls[ctx.artifactKey]);
  if (!url) throw new Error("artifact_not_found");
  return { url: url, method: ctx.clientRequest.method, credentialless: true };
}

export function extractUsageOnComplete(task, taskResult, body) {
  if (outputOf(body).task_status !== "SUCCEEDED") return {};
  const usage = body && body.usage && typeof body.usage === "object" ? body.usage : {};
  const seconds = positiveNumber(usage.output_video_duration) || positiveNumber(usage.duration);
  const facts = {};
  if (seconds) facts.seconds = seconds;
  const inputSeconds = nonNegativeNumber(usage.input_video_duration);
  facts.input_video_seconds = inputSeconds === null ? 0 : inputSeconds;
  const resolution = resolutionFromUsage(usage);
  if (resolution) facts.resolution = resolution;
  return facts;
}

export const protocols = {
  openai_video: {
    decodeRequest: function (ctx) {
      if (!ctx.body || (ctx.body.kind !== "json" && ctx.body.kind !== "multipart")) throw new Error("JSON or multipart body required");
      let req = ctx.body.value;
      if (ctx.body.kind === "multipart") {
        if ((ctx.body.files || []).length) throw new Error("HappyWan requires media URLs; file uploads are not accepted");
        req = {};
        const fields = ctx.body.fields || {};
        for (const name of Object.keys(fields)) {
          const values = fields[name] || [];
          if (values.length > 1) throw new Error(name + " must be provided once");
          req[name] = values[0];
        }
        if (req.metadata !== undefined) {
          let parsed;
          try {
            parsed = JSON.parse(req.metadata);
          } catch (e) {
            throw new Error("metadata must be a JSON object string");
          }
          if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("metadata must be a JSON object string");
          req.metadata = parsed;
        }
        if (req.seconds !== undefined) req.seconds = Number(req.seconds);
      }
      // ctx.model is the client name, including a channel alias. The upstream
      // model is what HappyWan accepts; the outer model must stay the alias
      // so the host's pinned-model check still matches.
      const clientModel = trimmed(ctx.model) || trimmed(req && req.model);
      if (!clientModel) throw new Error("model is required");
      const upstreamModel = trimmed(ctx.upstreamModel) || clientModel;
      assertModel(upstreamModel);
      const prepared = prepare(vendorFromProtocol(upstreamModel, req));
      return {
        kind: "submit",
        model: clientModel,
        action: prepared.taskType,
        requestBody: { model: clientModel, vendorBody: prepared.vendorBody },
      };
    },
    render: function (ctx, task) {
      const statusMap = { NOT_START: "queued", SUBMITTED: "queued", QUEUED: "queued", IN_PROGRESS: "in_progress", SUCCESS: "completed", FAILURE: "failed" };
      const output = {
        id: task.task_id,
        object: "video",
        model: task.properties ? task.properties.origin_model_name || "" : "",
        status: statusMap[task.status] || "unknown",
        progress: Number(String(task.progress || "0").replace("%", "")),
        created_at: task.created_at,
        completed_at: task.updated_at,
      };
      if (output.status === "failed") {
        const upstream = outputOf(task.data);
        output.error = {
          code: trimmed(upstream.code) || "task_failed",
          message: trimmed(upstream.message) || trimmed(task.fail_reason) || "task failed",
        };
      }
      return output;
    },
  },
};
