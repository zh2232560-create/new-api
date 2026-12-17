const MODEL_RESOLUTIONS = {
  "minimax-h3-high": ["480p", "768p", "1088p", "1440p"],
  "minimax-h3-quick": ["480p", "768p", "1088p", "1440p"],
  "minimax-h3-f-quick": ["480p", "768p", "1088p", "1440p"],
  "minimax-h3-f-high": ["480p", "768p", "1088p", "1440p"],
  "minimax-h3-f": ["480p", "768p", "1080p"],
  "minimax-h3-f-fast": ["480p", "608p"],
  "wan-3.0": ["480p", "720p", "1080p"],
  "kling-4.0": ["720p", "1080p"],
  "seedance-2.5-flash-m1": ["480p", "720p", "1080p"],
  "seedance-2.5-m6": ["480p", "720p", "1080p"],
  "seedance-2.5-flash-m6": ["480p", "720p"],
  "seedance-2.0-fast-m3": ["480p", "720p"],
  "seedance-2.0-m1": ["480p", "720p"],
  "seedance-2.0-mini-m1": ["480p", "720p"],
  "seedance-2.0-mini-m3": ["480p", "720p"],
  "seedance-2.5-flash-m3": ["480p", "720p"],
  "seedance-2.5-m3": ["480p", "720p", "1080p"],
  "seedance-2.0-fast-m1": ["480p", "720p"],
};

const PER_REQUEST_MODELS = [
  "T5-seedance-2.5",
  "video-sd20-10s",
  "T1-seedance-2.5-720",
  "T3-seedance-2.5",
];

const PER_REQUEST_SET = new Set(PER_REQUEST_MODELS);

function schemaFor(resolutions) {
  const enumLabels = {};
  for (const value of resolutions) {
    enumLabels[value] = { en: value, zh: value };
  }
  return {
    duration: {
      type: "number",
      unit: "second",
      description: { en: "Video generation unit price", zh: "视频生成单价" },
    },
    resolution: {
      enum: resolutions,
      enumLabels,
      description: { en: "Output resolution", zh: "输出分辨率" },
    },
  };
}

function perRequestSchema() {
  return {
    duration: {
      type: "number",
      unit: "second",
      description: { en: "Video generation unit price", zh: "视频生成单价" },
    },
  };
}

function buildProfiles() {
  const groups = new Map();
  for (const [model, resolutions] of Object.entries(MODEL_RESOLUTIONS)) {
    const key = resolutions.join(",");
    if (!groups.has(key)) {
      groups.set(key, { resolutions, models: [] });
    }
    groups.get(key).models.push(model);
  }
  const profiles = [];
  for (const group of groups.values()) {
    profiles.push({ models: group.models, schema: schemaFor(group.resolutions) });
  }
  profiles.push({ models: PER_REQUEST_MODELS, schema: perRequestSchema() });
  return profiles;
}

export const meta = {
  apiVersion: 1,
  key: "mega-video",
  name: "Mega Video",
  version: "1.0.0",
  author: { name: "QuantumNous" },
  description: {
    en: "MiniMax / Seedance / Wan / Kling video generation via an OpenAI-compatible /v1/videos endpoint",
    zh: "MiniMax / Seedance / Wan / Kling 视频生成（OpenAI /v1/videos 兼容接口）",
  },
  baseUrl: "https://newapi.megabyai.cc",
  models: [...Object.keys(MODEL_RESOLUTIONS), ...PER_REQUEST_MODELS],
  fetchMode: "per_task",
  usageSchema: schemaFor(["480p", "720p", "1080p", "1088p", "1440p"]),
  usageProfiles: buildProfiles(),
  protocols: ["openai_video"],
};

function requestValues(req, model) {
  const values = Object.assign({}, req || {});
  values.model = model;
  return values;
}

export function buildSubmitRequest(ctx) {
  const req = ctx.requestBody || {};
  if (!String(req.prompt || "").trim()) throw new Error("field prompt is required");
  return {
    url: ctx.baseUrl + "/v1/videos",
    method: "POST",
    headers: {
      Authorization: "Bearer " + ctx.apiKey,
      "Content-Type": "application/json",
    },
    body: requestValues(req, ctx.upstreamModel),
  };
}

export function parseSubmitResponse(ctx, resp) {
  const body = resp.body || {};
  const taskId = body.id || body.task_id;
  if (!taskId) throw new Error("task_id is empty");
  return { taskId, taskData: body };
}

export function extractUsage(ctx) {
  const req = ctx.requestBody || {};
  let duration = Number(req.duration === undefined ? req.seconds : req.duration);
  if (!Number.isFinite(duration) || duration <= 0) duration = 5;
  if (PER_REQUEST_SET.has(ctx.model)) {
    return { duration };
  }
  let resolution = String(req.resolution || "").trim().toLowerCase();
  if (!resolution) {
    const list = MODEL_RESOLUTIONS[ctx.model];
    resolution = list && list.length ? list[0] : "480p";
  }
  return { duration, resolution };
}

export function buildQueryRequest(ctx) {
  return {
    url: ctx.baseUrl + "/v1/videos/" + ctx.taskId,
    method: "GET",
    headers: { Authorization: "Bearer " + ctx.apiKey },
  };
}

export function parseTaskResult(ctx, body) {
  const statuses = {
    queued: "QUEUED",
    pending: "QUEUED",
    processing: "IN_PROGRESS",
    in_progress: "IN_PROGRESS",
    completed: "SUCCESS",
    failed: "FAILURE",
    cancelled: "FAILURE",
  };
  const mapped = statuses[body.status];
  const result = { status: mapped || "UNKNOWN" };
  if (!mapped) result.reason = "unrecognized status: " + String(body.status || "");
  if (body.progress > 0 && body.progress < 100) result.progress = body.progress + "%";
  if (result.status === "FAILURE") {
    result.reason =
      body.error && body.error.message ? body.error.message : "task failed";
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
      if (!ctx.body || ctx.body.kind !== "json") {
        throw new Error("JSON body required");
      }
      const req = ctx.body.value;
      if (!req || Array.isArray(req)) throw new Error("JSON object required");
      const seconds = req.seconds === undefined ? req.duration : req.seconds;
      if (
        seconds !== undefined &&
        (!Number.isFinite(Number(seconds)) ||
          Number(seconds) <= 0 ||
          Number(seconds) > 3600)
      ) {
        throw new Error("seconds must be between 1 and 3600");
      }
      return {
        kind: "submit",
        model: ctx.model,
        action: "text_to_video",
        requestBody: Object.assign({}, req, { model: ctx.model }),
      };
    },
    render: function (ctx, task) {
      if (task.data && typeof task.data === "object" && !Array.isArray(task.data)) {
        return task.data;
      }
      return videoRenderers.openai_video(task);
    },
  },
};
