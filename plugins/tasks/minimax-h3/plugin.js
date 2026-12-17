export const meta = {
  apiVersion: 1,
  key: "minimax-h3",
  name: "MiniMax H3",
  version: "1.0.1",
  author: { name: "QuantumNous" },
  description: {
    en: "MiniMax H3 video generation via an OpenAI-compatible /v1/videos endpoint",
    zh: "MiniMax H3 视频生成（OpenAI /v1/videos 兼容接口）",
  },
  baseUrl: "https://newapi.megabyai.cc",
  models: [
    "minimax-h3-f-high",
    "minimax-h3-high",
    "minimax-h3-f",
    "minimax-h3-f-fast",
  ],
  fetchMode: "per_task",
  usageSchema: resolutionSchema(["480p", "768p", "1088p", "1440p"]),
  usageProfiles: [
    {
      models: ["minimax-h3-f-high", "minimax-h3-high"],
      schema: resolutionSchema(["480p", "768p", "1088p", "1440p"]),
    },
    {
      models: ["minimax-h3-f"],
      schema: resolutionSchema(["480p", "768p", "1080p"]),
    },
    {
      models: ["minimax-h3-f-fast"],
      schema: resolutionSchema(["480p", "608p"]),
    },
  ],
  protocols: ["openai_video"],
};

function resolutionSchema(resolutions) {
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
  const resolution = String(req.resolution || "480p").trim().toLowerCase();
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
