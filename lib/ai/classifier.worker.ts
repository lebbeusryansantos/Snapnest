/// <reference lib="webworker" />

import {
  env,
  pipeline,
  RawImage,
  type ZeroShotImageClassificationPipeline,
} from "@huggingface/transformers";
import {
  AI_MODEL_CONFIG,
  CLASSIFICATION_CANDIDATES,
  decideCategoryFromScores,
  type ClassificationDecision,
  type RawCandidateScore,
} from "@/lib/categories";
import type { AIExecutionBackend } from "@/types/screenshot";

export type WorkerInboundMessage =
  | { type: "init" }
  | {
      type: "classify";
      requestId: string;
      screenshotId: string;
      blob: Blob;
    };

export type WorkerOutboundMessage =
  | {
      type: "model-status";
      status: "preparing" | "downloading" | "loading" | "ready" | "error";
      message: string;
      progress?: number;
      file?: string;
      backend?: AIExecutionBackend;
      dtype?: string;
      fallbackUsed?: boolean;
      fallbackReason?: string | null;
      loadDurationMs?: number;
    }
  | {
      type: "classify-result";
      requestId: string;
      screenshotId: string;
      decision: ClassificationDecision;
      modelId: string;
      backend: AIExecutionBackend;
      inferenceMs: number;
    }
  | {
      type: "classify-error";
      requestId: string;
      screenshotId: string;
      message: string;
    };

const CANDIDATE_LABELS = CLASSIFICATION_CANDIDATES.map((item) => item.label);

let classifierInstance: ZeroShotImageClassificationPipeline | null = null;
let loadPromise: Promise<ZeroShotImageClassificationPipeline> | null = null;
let activeBackend: AIExecutionBackend = "wasm";
let activeDtype: string = AI_MODEL_CONFIG.wasmDtype;
let fallbackUsed = false;
let fallbackReason: string | null = null;
let lastProgressPostedAt = 0;

function post(message: WorkerOutboundMessage): void {
  self.postMessage(message);
}

async function detectWebGPU(): Promise<boolean> {
  try {
    const nav = self.navigator as Navigator & {
      gpu?: { requestAdapter: () => Promise<unknown | null> };
    };
    if (!nav?.gpu || typeof nav.gpu.requestAdapter !== "function") {
      return false;
    }
    const adapter = await nav.gpu.requestAdapter();
    return adapter !== null;
  } catch {
    return false;
  }
}

interface TransformersProgressEvent {
  status?: string;
  file?: string;
  progress?: number;
  loaded?: number;
  total?: number;
}

function handleDownloadProgress(event: TransformersProgressEvent): void {
  const now = performance.now();
  const status = event.status ?? "";

  if (status === "initiate") {
    post({
      type: "model-status",
      status: "downloading",
      message: "Downloading AI model...",
      file: event.file,
    });
    lastProgressPostedAt = now;
    return;
  }

  if (status === "progress") {
    if (now - lastProgressPostedAt < 120 && (event.progress ?? 0) < 100) {
      return;
    }
    lastProgressPostedAt = now;
    const pct =
      typeof event.progress === "number" && Number.isFinite(event.progress)
        ? Math.min(100, Math.max(0, Math.round(event.progress)))
        : undefined;
    post({
      type: "model-status",
      status: "downloading",
      message:
        pct !== undefined
          ? `Downloading AI model... (${pct}%)`
          : "Downloading AI model...",
      progress: pct,
      file: event.file,
    });
    return;
  }

  if (status === "done") {
    post({
      type: "model-status",
      status: "loading",
      message: "Loading classification model...",
      progress: 100,
      file: event.file,
    });
  }
}

async function initializeClassifier(): Promise<ZeroShotImageClassificationPipeline> {
  if (classifierInstance) {
    return classifierInstance;
  }

  if (loadPromise) {
    return loadPromise;
  }

  loadPromise = (async () => {
    const startTime = performance.now();

    // Never attempt to load models from local Next.js routes; rely on Hugging Face Hub + browser Cache API.
    env.allowLocalModels = false;
    env.useBrowserCache = true;

    post({
      type: "model-status",
      status: "preparing",
      message: "Preparing AI classification...",
    });

    const hasWebGPU = await detectWebGPU();
    fallbackUsed = false;
    fallbackReason = null;

    if (hasWebGPU) {
      try {
        post({
          type: "model-status",
          status: "loading",
          message: "Loading classification model (WebGPU)...",
        });

        const pipe = await pipeline(
          "zero-shot-image-classification",
          AI_MODEL_CONFIG.modelId,
          {
            device: "webgpu",
            dtype: AI_MODEL_CONFIG.webgpuDtype,
            progress_callback: handleDownloadProgress,
          }
        );

        classifierInstance = pipe;
        activeBackend = "webgpu";
        activeDtype = AI_MODEL_CONFIG.webgpuDtype;

        post({
          type: "model-status",
          status: "ready",
          message: "AI is ready.",
          backend: activeBackend,
          dtype: activeDtype,
          fallbackUsed: false,
          fallbackReason: null,
          loadDurationMs: Math.round(performance.now() - startTime),
        });

        return pipe;
      } catch (webgpuError) {
        fallbackUsed = true;
        fallbackReason =
          webgpuError instanceof Error && webgpuError.message
            ? `WebGPU unavailable (${webgpuError.message}); using WASM CPU fallback.`
            : "WebGPU initialization failed; using WASM CPU fallback.";
      }
    } else {
      fallbackUsed = true;
      fallbackReason =
        "WebGPU is not available in this browser; using WASM CPU execution.";
    }

    // Compatible WASM CPU fallback (quantized 8-bit ONNX ~154 MB)
    try {
      post({
        type: "model-status",
        status: "loading",
        message: "Loading classification model (WASM)...",
      });

      const pipe = await pipeline(
        "zero-shot-image-classification",
        AI_MODEL_CONFIG.modelId,
        {
          device: "wasm",
          dtype: AI_MODEL_CONFIG.wasmDtype,
          progress_callback: handleDownloadProgress,
        }
      );

      classifierInstance = pipe;
      activeBackend = "wasm";
      activeDtype = AI_MODEL_CONFIG.wasmDtype;

      post({
        type: "model-status",
        status: "ready",
        message: "AI is ready.",
        backend: activeBackend,
        dtype: activeDtype,
        fallbackUsed,
        fallbackReason,
        loadDurationMs: Math.round(performance.now() - startTime),
      });

      return pipe;
    } catch (wasmError) {
      loadPromise = null;
      const reason =
        wasmError instanceof Error && wasmError.message
          ? wasmError.message
          : "Could not download or initialize the local CLIP model.";

      post({
        type: "model-status",
        status: "error",
        message: `AI classification could not start: ${reason}`,
      });
      throw wasmError;
    }
  })();

  return loadPromise;
}

self.addEventListener(
  "message",
  async (event: MessageEvent<WorkerInboundMessage>) => {
    const data = event.data;
    if (!data) return;

    if (data.type === "init") {
      try {
        await initializeClassifier();
      } catch {
        // Error status was already posted by initializeClassifier.
      }
      return;
    }

    if (data.type === "classify") {
      const { requestId, screenshotId, blob } = data;
      try {
        const classifier = await initializeClassifier();
        const inferStart = performance.now();

        const rawImage = await RawImage.fromBlob(blob);
        const output = await classifier(rawImage, CANDIDATE_LABELS, {
          hypothesis_template: AI_MODEL_CONFIG.hypothesisTemplate,
        });

        const scores: RawCandidateScore[] = Array.isArray(output)
          ? output.map((item) => ({
              label: String(item.label),
              score: Number(item.score),
            }))
          : [];

        const decision = decideCategoryFromScores(scores);
        const inferenceMs = Math.round(performance.now() - inferStart);

        post({
          type: "classify-result",
          requestId,
          screenshotId,
          decision,
          modelId: AI_MODEL_CONFIG.modelId,
          backend: activeBackend,
          inferenceMs,
        });
      } catch (error) {
        const message =
          error instanceof Error && error.message
            ? error.message
            : "Failed to classify screenshot locally.";
        post({
          type: "classify-error",
          requestId,
          screenshotId,
          message,
        });
      }
    }
  }
);
