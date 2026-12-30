const MODELS = [
  "happywan-线路2",
  "kling-v4.0",
  "kling-v4.0-flash",
  "seedance-2.5-满血-线路3",
];

const RESOLUTIONS = ["480p", "720p", "768p", "1080p", "1440p", "2k", "4k"];
const RESOLUTION_LABELS = {};
for (const value of RESOLUTIONS) {
  RESOLUTION_LABELS[value] = { en: value, zh: value };
}

export const meta = {
  apiVersion: 1,
  key: "chentu-video",
  name: "Chentu Video",
  icon: "text",
  description: {
    en: "Chentu video generation via an OpenAI-compatible /v1/videos endpoint",
    zh: "辰途视频生成（OpenAI /v1/videos 兼容接口）",
  },
  version: "1.0.0",
  author: { name: "suixuapi" },
  baseUrl: "https://tu.988236.xyz",
  models: MODELS,
  fetchMode: "per_task",
  usageSchema: {
    duration: {
      type: "number",
      unit: "second",
      description: { en: "Video generation unit price", zh: "视频生成单价" },
    },
    resolution: {
      enum: RESOLUTIONS,
      enumLabels: RESOLUTION_LABELS,
      description: { en: "Output video resolution", zh: "输出视频分辨率" },
    },
  },
  protocols: ["openai_video"],
};

function trimmed(value) {
  return String(value === undefined || value === null ? "" : value).trim();
}

function validateSeconds(req) {
  const raw = req.seconds === undefined ? req.duration : req.seconds;
  if (raw === undefined || raw === null || raw === "") return;
  const value = Number(raw);
  if (!Number.isFinite(value) || value <= 0 || value > 3600) {
    throw new Error("seconds must be between 1 and 3600");
  }
}

function normalizeResolution(req) {
  const raw = trimmed(req.resolution || req.resolution_name).toLowerCase();
  if (raw) {
    if (raw === "4k") return "4k";
    if (raw === "2k") return "2k";
    if (RESOLUTIONS.includes(raw)) return raw;
    return raw;
  }
  const size = trimmed(req.size).toLowerCase();
  const match = /^(\d+)\s*[x×*]\s*(\d+)$/.exec(size);
  if (match) {
    const height = Math.min(Number(match[1]), Number(match[2]));
    if (height >= 2000) return "4k";
    if (height >= 1400) return "1440p";
    if (height >= 1080) return "1080p";
    if (height >= 768) return "768p";
    if (height >= 720) return "720p";
    return "480p";
  }
  return "720p";
}

function isImageAction(req) {
  return Boolean(
    req.input_reference ||
      req.last_frame ||
      req.first_frame ||
      (Array.isArray(req.images) && req.images.length > 0) ||
      (Array.isArray(req.reference_images) && req.reference_images.length > 0) ||
      (Array.isArray(req.reference_image_urls) &&
        req.reference_image_urls.length > 0) ||
      (Array.isArray(req.references) && req.references.length > 0)
  );
}

function decodeBody(ctx) {
  const body = ctx.body;
  if (!body) throw new Error("request body is required");
  if (body.kind === "json") {
    if (!body.value || typeof body.value !== "object" || Array.isArray(body.value)) {
      throw new Error("JSON object required");
    }
    const req = Object.assign({}, body.value);
    validateSeconds(req);
    return {
      kind: "submit",
      model: ctx.model,
      action: isImageAction(req) ? "image_to_video" : "text_to_video",
      requestBody: Object.assign({}, req, { model: ctx.model }),
    };
  }
  if (body.kind === "multipart" || body.kind === "form") {
    const req = {};
    const fields = body.fields || {};
    for (const key of Object.keys(fields)) {
      const values = fields[key] || [];
      req[key] = values.length > 1 ? values.slice() : values[0];
    }
    validateSeconds(req);
    return {
      kind: "submit",
      model: ctx.model,
      action: isImageAction(req) ? "image_to_video" : "text_to_video",
      requestBody: Object.assign({}, req, { model: ctx.model }),
    };
  }
  throw new Error("JSON or multipart body required");
}

function requestValues(req, model) {
  const values = Object.assign({}, req || {});
  values.model = model;
  return values;
}

export function buildSubmitRequest(ctx) {
  const req = ctx.requestBody || {};
  validateSeconds(req);
  const values = requestValues(req, ctx.upstreamModel || ctx.model);
  const headers = { Authorization: "Bearer " + ctx.apiKey };
  if ((ctx.files || []).length) {
    const parts = [];
    for (const key of Object.keys(values)) {
      const value = values[key];
      if (value === undefined || value === null) continue;
      if (typeof value === "object") {
        parts.push({ name: key, value: JSON.stringify(value) });
      } else {
        parts.push({ name: key, value: String(value) });
      }
    }
    for (const file of ctx.files) {
      parts.push({ name: file.field, fileRef: file.ref, filename: file.filename });
    }
    return {
      url: ctx.baseUrl + "/v1/videos",
      method: "POST",
      headers,
      bodyType: "multipart",
      parts,
    };
  }
  headers["Content-Type"] = "application/json";
  return {
    url: ctx.baseUrl + "/v1/videos",
    method: "POST",
    headers,
    body: values,
  };
}

export function parseSubmitResponse(ctx, resp) {
  const body = resp && resp.body ? resp.body : {};
  const taskId = body.id || body.task_id;
  if (!taskId) throw new Error("task_id is empty");
  return { taskId: String(taskId), taskData: body };
}

export function extractUsage(ctx) {
  const req = ctx.requestBody || {};
  let duration = Number(req.seconds === undefined ? req.duration : req.seconds);
  if (!Number.isFinite(duration) || duration <= 0) duration = 5;
  return {
    duration: Math.min(duration, 3600),
    resolution: normalizeResolution(req),
  };
}

export function extractUsageOnComplete(task, result, body) {
  const facts = {};
  if (!body || typeof body !== "object" || Array.isArray(body)) return facts;
  const rawDuration =
    body.seconds === undefined ? body.duration : body.seconds;
  const duration = Number(rawDuration);
  if (Number.isFinite(duration) && duration > 0) {
    facts.duration = Math.min(duration, 3600);
  }
  const resolution = trimmed(body.resolution || body.resolution_name).toLowerCase();
  if (RESOLUTIONS.includes(resolution)) facts.resolution = resolution;
  return facts;
}

export function buildQueryRequest(ctx) {
  return {
    url: ctx.baseUrl + "/v1/videos/" + encodeURIComponent(ctx.taskId),
    method: "GET",
    headers: { Authorization: "Bearer " + ctx.apiKey },
  };
}

export function parseTaskResult(ctx, body) {
  const data = body && typeof body === "object" ? body : {};
  const statuses = {
    queued: "QUEUED",
    pending: "QUEUED",
    submitted: "QUEUED",
    in_progress: "IN_PROGRESS",
    processing: "IN_PROGRESS",
    running: "IN_PROGRESS",
    completed: "SUCCESS",
    succeeded: "SUCCESS",
    success: "SUCCESS",
    failed: "FAILURE",
    failure: "FAILURE",
    cancelled: "FAILURE",
    canceled: "FAILURE",
  };
  const rawStatus = trimmed(data.status).toLowerCase();
  const mapped = statuses[rawStatus];
  const result = { status: mapped || "UNKNOWN" };
  if (!mapped) result.reason = "unrecognized status: " + trimmed(data.status);
  const progress = Number(data.progress);
  if (Number.isFinite(progress) && progress > 0 && progress < 100) {
    result.progress = progress + "%";
  }
  if (result.status === "FAILURE") {
    const error = data.error;
    const message =
      error && typeof error === "object" ? trimmed(error.message) : trimmed(error);
    result.reason = message || trimmed(data.message) || "task failed";
  }
  return result;
}

export function listArtifacts(task) {
  return task.status === "SUCCESS" ? [{ key: "video", type: "video" }] : [];
}

export function buildContentRequest(ctx) {
  if (ctx.artifactKey !== "video") throw new Error("artifact_not_found");
  return {
    url:
      ctx.baseUrl +
      "/v1/videos/" +
      encodeURIComponent(ctx.upstreamTaskId) +
      "/content",
    method: ctx.clientRequest.method,
    headers: { Authorization: "Bearer " + ctx.apiKey },
  };
}

const videoRenderers = {
  openai_video: function (task) {
    const statuses = {
      NOT_START: "queued",
      SUBMITTED: "queued",
      QUEUED: "queued",
      IN_PROGRESS: "in_progress",
      SUCCESS: "completed",
      FAILURE: "failed",
    };
    const output = {
      id: task.task_id,
      object: "video",
      model: (task.properties || {}).origin_model_name || "",
      status: statuses[task.status] || "unknown",
      progress: Number(String(task.progress || "0").replace("%", "")),
      created_at: Number(task.created_at || 0),
    };
    const completedAt = Number(task.finished_at || task.updated_at || 0);
    if (completedAt > 0) output.completed_at = completedAt;
    if (task.status === "FAILURE") {
      output.error = {
        code: "video_generation_failed",
        message: "The video generation task failed.",
      };
    }
    return output;
  },
};

export const protocols = {
  openai_video: {
    decodeRequest: function (ctx) {
      return decodeBody(ctx);
    },
    render: function (ctx, task) {
      if (task.data && typeof task.data === "object" && !Array.isArray(task.data)) {
        return task.data;
      }
      return videoRenderers.openai_video(task);
    },
  },
};
