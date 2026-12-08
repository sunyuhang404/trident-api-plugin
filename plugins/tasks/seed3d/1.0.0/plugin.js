// Volcengine Ark Seed3D 3.0. Token counts are the fixed per-tier meters in
// docs/seed3d-3.0.md; prices stay in the gateway console.
const MODEL = "doubao-seed3d-3-0-261128";
const ROLES = ["front_view", "back_view", "left_view", "right_view", "top_view", "bottom_view"];
const GEOMETRY = ["low", "medium", "high", "xhigh", "ultra"];
const DETAIL_GEOMETRY = ["high", "xhigh", "ultra"];
const DETAILS = ["smooth", "micro"];
const TEXTURE_RES = ["4k", "8k"];
const MESH_FORMATS = ["glb", "usdz", "usd", "fbx", "obj", "3mf", "stl"];
const TEXTURED_FORMATS = ["glb", "usdz", "usd", "fbx", "obj", "3mf"];
const GEOMETRY_TOKENS = { low: 14000, medium: 18000, high: 34000, xhigh: 42000, ultra: 182000 };
const TEXTURE_TOKENS = { "4k": 24000, "8k": 36000 };
const FACE = {
  low: [100000, 500000],
  medium: [300000, 1000000],
  high: [300000, 2000000],
  xhigh: [1500000, 2500000],
  ultra: [2000000, 3500000],
};
const BODY_KEYS = [
  "model",
  "content",
  "texture",
  "geometry_quality",
  "geometry_detail",
  "face",
  "texture_resolution",
  "preserve_uv",
  "file_format",
  "execution_expires_after",
  "priority",
  "service_tier",
  "safety_identifier",
  "callback_url",
];
const IMAGE_DATA_URI = /^data:image\/[a-z0-9.+-]+;base64,[A-Za-z0-9+/]+={0,2}$/;

const USAGE_SCHEMA = {
  geometry_tokens: {
    type: "number",
    unit: "token",
    description: { en: "Geometry generation unit price", zh: "几何生成单价" },
  },
  texture_tokens: {
    type: "number",
    unit: "token",
    description: { en: "Texture generation unit price", zh: "纹理生成单价" },
  },
};

export const meta = {
  apiVersion: 1,
  key: "seed3d",
  name: "Seed3D",
  icon: "text:S3",
  description: {
    en: "Volcengine Ark Seed3D 3.0 image-to-3D generation",
    zh: "火山方舟 Seed3D 3.0 图生三维",
  },
  version: "1.0.0",
  author: { name: "sunyuhang404", url: "https://github.com/sunyuhang404/trident-api-plugin" },
  baseUrl: "https://ark.cn-beijing.volces.com",
  models: [MODEL],
  fetchMode: "per_task",
  upstreams: ["vendor", "new_api"],
  usageSchema: USAGE_SCHEMA,
  usageExamples: [
    { label: "low · 白模", facts: { geometry_tokens: 14000, texture_tokens: 0 } },
    { label: "high · 4k", facts: { geometry_tokens: 34000, texture_tokens: 24000 } },
    { label: "白模贴纹理 · 4k", facts: { geometry_tokens: 0, texture_tokens: 24000 } },
    { label: "ultra · 8k", facts: { geometry_tokens: 182000, texture_tokens: 36000 } },
  ],
  routes: [
    { method: "POST", path: "/api/v3/contents/generations/tasks", type: "submit", decode: "createTask", render: "taskCreated", models: [MODEL] },
    { method: "GET", path: "/api/v3/contents/generations/tasks/:task_id", type: "query", render: "taskStatus" },
  ],
};

function trimmed(value) {
  return String(value || "").trim();
}

function apiRoot(ctx) {
  return ctx.baseUrl + (ctx.upstream && ctx.upstream.kind === "new_api" ? "/seed3d" : "");
}

function integerIn(value, name, min, max) {
  if (typeof value !== "number" || !Number.isInteger(value) || value < min || value > max) {
    throw new Error(name + " must be an integer from " + min + " to " + max);
  }
}

function httpURL(value, name) {
  const url = trimmed(value);
  if (!/^https?:\/\/\S+$/i.test(url)) throw new Error(name + " must be an http(s) URL");
  return url;
}

function imageURL(value) {
  const url = trimmed(value);
  if (url.startsWith("data:")) {
    if (!IMAGE_DATA_URI.test(url)) throw new Error("image data URI is invalid");
    return url;
  }
  return httpURL(url, "image url");
}

function copyTaskControls(body, sent) {
  if (body.execution_expires_after !== undefined) {
    integerIn(body.execution_expires_after, "execution_expires_after", 3600, 259200);
    sent.execution_expires_after = body.execution_expires_after;
  }
  if (body.priority !== undefined) {
    integerIn(body.priority, "priority", 0, 9);
    sent.priority = body.priority;
  }
  if (body.service_tier !== undefined) {
    if (body.service_tier !== "default") throw new Error("service_tier must be default");
    sent.service_tier = "default";
  }
  if (body.safety_identifier !== undefined) {
    if (typeof body.safety_identifier !== "string" || !/^[A-Za-z0-9]{1,64}$/.test(body.safety_identifier)) {
      throw new Error("safety_identifier must be 1 to 64 letters or digits");
    }
    sent.safety_identifier = body.safety_identifier;
  }
}

function fileFormat(body, allowed) {
  if (body.file_format === undefined) return undefined;
  if (!allowed.includes(body.file_format)) throw new Error("invalid file_format");
  return body.file_format;
}

function textureResolution(body) {
  if (body.texture_resolution === undefined) return undefined;
  if (!TEXTURE_RES.includes(body.texture_resolution)) throw new Error("invalid texture_resolution");
  return body.texture_resolution;
}

// Returns the Ark body the plugin will send, plus the task action used for logs.
function prepare(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("request body must be an object");
  for (const key of Object.keys(body)) {
    if (!BODY_KEYS.includes(key)) throw new Error("unknown field " + key);
  }
  if (body.callback_url !== undefined && body.callback_url !== null) throw new Error("callback_url is not supported; query the task instead");
  const model = trimmed(body.model);
  if (!model) throw new Error("model is required");
  if (!Array.isArray(body.content) || body.content.length === 0) throw new Error("content is required");

  const images = [];
  const files = [];
  for (const item of body.content) {
    if (!item || typeof item !== "object" || Array.isArray(item)) throw new Error("content item must be an object");
    if (item.type === "image_url") {
      const image = item.image_url;
      if (!image || typeof image !== "object" || Array.isArray(image)) throw new Error("image_url is required");
      const role = item.role === undefined || item.role === null || trimmed(item.role) === "" ? "front_view" : trimmed(item.role);
      if (!ROLES.includes(role)) throw new Error("invalid image role");
      images.push({ type: "image_url", image_url: { url: imageURL(image.url) }, role: role });
    } else if (item.type === "file_url") {
      const file = item.file_url;
      if (!file || typeof file !== "object" || Array.isArray(file)) throw new Error("file_url is required");
      if (trimmed(item.role) !== "mesh_to_texture") throw new Error("file role must be mesh_to_texture");
      files.push({ type: "file_url", file_url: { url: httpURL(file.url, "model file url") }, role: "mesh_to_texture" });
    } else {
      throw new Error("unsupported content type");
    }
  }
  if (files.length > 1) throw new Error("only one mesh file is allowed");
  if (images.length < 1 || images.length > 6) throw new Error("image count must be from 1 to 6");
  const seen = {};
  for (const image of images) {
    if (seen[image.role]) throw new Error("duplicate image role " + image.role);
    seen[image.role] = true;
  }
  if (!seen.front_view) throw new Error("front_view is required");

  const sent = { model: model, content: files.concat(images) };
  let action;
  if (files.length === 1) {
    action = "mesh_to_texture";
    if (body.texture !== undefined) throw new Error("texture is not supported for mesh texturing");
    if (body.geometry_quality !== undefined) throw new Error("geometry_quality is not supported for mesh texturing");
    if (body.geometry_detail !== undefined) throw new Error("geometry_detail is not supported for mesh texturing");
    if (body.face !== undefined) throw new Error("face is not supported for mesh texturing");
    if (body.preserve_uv !== undefined) {
      if (typeof body.preserve_uv !== "boolean") throw new Error("preserve_uv must be a boolean");
      sent.preserve_uv = body.preserve_uv;
    }
    const resolution = textureResolution(body);
    if (resolution) sent.texture_resolution = resolution;
    const format = fileFormat(body, TEXTURED_FORMATS);
    if (format) sent.file_format = format;
  } else {
    if (body.texture !== undefined && typeof body.texture !== "boolean") throw new Error("texture must be a boolean");
    const texture = body.texture !== false;
    action = texture ? "image_to_textured" : "image_to_mesh";
    if (body.texture !== undefined) sent.texture = body.texture;
    if (!GEOMETRY.includes(body.geometry_quality)) throw new Error("geometry_quality is required");
    sent.geometry_quality = body.geometry_quality;
    if (body.geometry_detail !== undefined) {
      if (!DETAIL_GEOMETRY.includes(body.geometry_quality)) throw new Error("geometry_detail is not supported for this geometry_quality");
      if (!DETAILS.includes(body.geometry_detail)) throw new Error("invalid geometry_detail");
      sent.geometry_detail = body.geometry_detail;
    }
    if (body.face !== undefined) {
      const bounds = FACE[body.geometry_quality];
      integerIn(body.face, "face", bounds[0], bounds[1]);
      sent.face = body.face;
    }
    if (body.preserve_uv !== undefined) throw new Error("preserve_uv is not supported for this task");
    if (texture) {
      const resolution = textureResolution(body);
      if (resolution) sent.texture_resolution = resolution;
      const format = fileFormat(body, TEXTURED_FORMATS);
      if (format) sent.file_format = format;
    } else {
      if (body.texture_resolution !== undefined) throw new Error("texture_resolution is not supported when texture is false");
      const format = fileFormat(body, MESH_FORMATS);
      if (format) sent.file_format = format;
    }
  }
  copyTaskControls(body, sent);
  return { model: model, action: action, body: sent };
}

function factsFor(sent) {
  const mesh = sent.content.some((item) => item.type === "file_url");
  const textured = mesh || sent.texture !== false;
  return {
    geometry_tokens: mesh ? 0 : GEOMETRY_TOKENS[sent.geometry_quality],
    texture_tokens: textured ? TEXTURE_TOKENS[sent.texture_resolution || "4k"] : 0,
  };
}

function tokenFact(value) {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0 || value > 2147483647) return null;
  return value;
}

const ERROR_CODES = {
  400: "InvalidParameter",
  401: "AuthenticationError",
  403: "AccessDenied",
  404: "NotFound",
  408: "RequestTimeout",
  413: "InvalidParameter",
  429: "AccountRateLimitExceeded",
};

export const native = {
  createTask: function (ctx) {
    if (!ctx.body || ctx.body.kind !== "json") throw new Error("JSON body required");
    const prepared = prepare(ctx.body.value);
    return { kind: "submit", model: prepared.model, action: prepared.action, requestBody: { vendorBody: prepared.body, action: prepared.action } };
  },
  taskCreated: function (ctx, task) {
    const data = task.data && typeof task.data === "object" && !Array.isArray(task.data) ? task.data : {};
    return Object.assign({}, data, { id: task.task_id });
  },
  taskStatus: function (ctx, task) {
    const statusMap = { NOT_START: "queued", SUBMITTED: "queued", QUEUED: "queued", IN_PROGRESS: "running", SUCCESS: "succeeded", FAILURE: "failed" };
    const data = task.data && typeof task.data === "object" && !Array.isArray(task.data) ? task.data : {};
    const output = Object.assign({}, data, { id: task.task_id });
    if (typeof output.status !== "string") output.status = statusMap[task.status] || "queued";
    if (task.status === "FAILURE" && (output.status === "queued" || output.status === "running")) {
      output.status = "failed";
      output.error = { code: "InternalServiceError", message: task.fail_reason || "task failed" };
    }
    return output;
  },
  error: function (ctx, error) {
    return { error: { code: ERROR_CODES[error.httpStatus] || "InternalServiceError", message: error.message } };
  },
};

export function buildSubmitRequest(ctx) {
  const req = ctx.requestBody || {};
  const sent = Object.assign({}, req.vendorBody, { model: ctx.upstreamModel || req.vendorBody.model });
  return {
    url: apiRoot(ctx) + "/api/v3/contents/generations/tasks",
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json", Authorization: "Bearer " + ctx.apiKey },
    body: sent,
    action: req.action,
    rewriteModel: sent.model,
  };
}

export function parseSubmitResponse(ctx, resp) {
  if (!resp.body || !resp.body.id) throw new Error("task_id is empty");
  return { taskId: resp.body.id, taskData: resp.body };
}

export function extractUsage(ctx) {
  if (ctx.usagePurpose === "billing_ratios") return null;
  const body = (ctx.requestBody || {}).vendorBody;
  if (!body) throw new Error("request body is required");
  return factsFor(body);
}

export function buildQueryRequest(ctx) {
  return {
    url: apiRoot(ctx) + "/api/v3/contents/generations/tasks/" + ctx.taskId,
    method: "GET",
    headers: { Accept: "application/json", "Content-Type": "application/json", Authorization: "Bearer " + ctx.apiKey },
  };
}

export function parseTaskResult(ctx, body) {
  if (body.status === "queued") return { status: "QUEUED", progress: "10%" };
  if (body.status === "running") return { status: "IN_PROGRESS", progress: "50%" };
  if (body.status === "succeeded") {
    const url = body.content && body.content.file_url ? body.content.file_url : "";
    return { status: "SUCCESS", progress: "100%", url: url };
  }
  if (body.status === "failed" || body.status === "expired" || body.status === "cancelled") {
    const reason = body.error && body.error.message ? body.error.message : body.status;
    return { status: "FAILURE", progress: "100%", reason: reason };
  }
  return { status: "UNKNOWN", reason: "unrecognized status: " + String(body.status || "") };
}

function artifactData(ctx) {
  const data = (ctx && ctx.data) || {};
  if (data.data && typeof data.data === "object" && data.data.task_id && Object.prototype.hasOwnProperty.call(data.data, "data")) return data.data.data || {};
  return data;
}

export function listArtifacts(task) {
  if (task.status !== "SUCCESS") return [];
  const content = (artifactData(task).content) || {};
  if (!trimmed(content.file_url)) return [];
  return [{ key: "model", type: "file", mimeType: "application/zip" }];
}

export function buildContentRequest(ctx) {
  const content = (artifactData(ctx).content) || {};
  const url = trimmed(content.file_url);
  if (!url || ctx.artifactKey !== "model") throw new Error("artifact_not_found");
  return { url: url, method: ctx.clientRequest.method, credentialless: true };
}

export function extractUsageOnComplete(task, taskResult, body) {
  if (!body || body.status !== "succeeded") return {};
  const usage = body.usage;
  if (!usage || usage.completion_tokens_details == null) return { geometry_tokens: 0, texture_tokens: 0 };
  const details = usage.completion_tokens_details;
  if (typeof details !== "object" || Array.isArray(details)) return {};
  const geometry = details.geometry_tokens == null ? 0 : tokenFact(details.geometry_tokens);
  const texture = details.texture_tokens == null ? 0 : tokenFact(details.texture_tokens);
  if (geometry == null || texture == null) return {};
  return { geometry_tokens: geometry, texture_tokens: texture };
}
