import type { ClassificationDecision } from "@/lib/categories";
import type {
  WorkerInboundMessage,
  WorkerOutboundMessage,
} from "@/lib/ai/classifier.worker";
import type { AIExecutionBackend, AIModelStatus } from "@/types/screenshot";

export interface ModelStatusSnapshot {
  status: AIModelStatus;
  message: string;
  progress: number | null;
  backend: AIExecutionBackend | null;
  dtype: string | null;
  fallbackUsed: boolean;
  fallbackReason: string | null;
  loadDurationMs: number | null;
}

export interface ClassifyBlobResponse {
  screenshotId: string;
  decision: ClassificationDecision;
  modelId: string;
  backend: AIExecutionBackend;
  inferenceMs: number;
}

type StatusListener = (snapshot: ModelStatusSnapshot) => void;

interface PendingRequest {
  resolve: (result: ClassifyBlobResponse) => void;
  reject: (error: Error) => void;
}

const INITIAL_SNAPSHOT: ModelStatusSnapshot = {
  status: "idle",
  message: "AI not loaded.",
  progress: null,
  backend: null,
  dtype: null,
  fallbackUsed: false,
  fallbackReason: null,
  loadDurationMs: null,
};

class ScreenshotClassifierClient {
  private worker: Worker | null = null;
  private snapshot: ModelStatusSnapshot = { ...INITIAL_SNAPSHOT };
  private listeners = new Set<StatusListener>();
  private pending = new Map<string, PendingRequest>();
  private initPromise: Promise<ModelStatusSnapshot> | null = null;
  private initResolvers: Array<{
    resolve: (s: ModelStatusSnapshot) => void;
    reject: (err: Error) => void;
  }> = [];

  getSnapshot(): ModelStatusSnapshot {
    return this.snapshot;
  }

  subscribe(listener: StatusListener): () => void {
    this.listeners.add(listener);
    listener(this.snapshot);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private updateSnapshot(partial: Partial<ModelStatusSnapshot>): void {
    this.snapshot = { ...this.snapshot, ...partial };
    for (const listener of this.listeners) {
      listener(this.snapshot);
    }
  }

  private ensureWorker(): Worker {
    if (this.worker) {
      return this.worker;
    }

    if (typeof window === "undefined" || typeof Worker === "undefined") {
      const message =
        "Web Workers are not supported in this browser, so local AI classification is unavailable.";
      this.updateSnapshot({ status: "error", message });
      throw new Error(message);
    }

    const worker = new Worker(
      new URL("./classifier.worker.ts", import.meta.url),
      { type: "module" }
    );

    worker.addEventListener(
      "message",
      (event: MessageEvent<WorkerOutboundMessage>) => {
        const msg = event.data;
        if (!msg) return;

        if (msg.type === "model-status") {
          this.updateSnapshot({
            status: msg.status,
            message: msg.message,
            progress:
              typeof msg.progress === "number"
                ? msg.progress
                : msg.status === "ready"
                  ? 100
                  : this.snapshot.progress,
            backend: msg.backend ?? this.snapshot.backend,
            dtype: msg.dtype ?? this.snapshot.dtype,
            fallbackUsed: msg.fallbackUsed ?? this.snapshot.fallbackUsed,
            fallbackReason:
              msg.fallbackReason !== undefined
                ? msg.fallbackReason
                : this.snapshot.fallbackReason,
            loadDurationMs:
              msg.loadDurationMs ?? this.snapshot.loadDurationMs,
          });

          if (msg.status === "ready") {
            const resolvers = this.initResolvers.splice(0);
            for (const entry of resolvers) {
              entry.resolve(this.snapshot);
            }
          } else if (msg.status === "error") {
            this.initPromise = null;
            const err = new Error(msg.message);
            const resolvers = this.initResolvers.splice(0);
            for (const entry of resolvers) {
              entry.reject(err);
            }
          }
          return;
        }

        if (msg.type === "classify-result") {
          const pending = this.pending.get(msg.requestId);
          if (pending) {
            this.pending.delete(msg.requestId);
            pending.resolve({
              screenshotId: msg.screenshotId,
              decision: msg.decision,
              modelId: msg.modelId,
              backend: msg.backend,
              inferenceMs: msg.inferenceMs,
            });
          }
          return;
        }

        if (msg.type === "classify-error") {
          const pending = this.pending.get(msg.requestId);
          if (pending) {
            this.pending.delete(msg.requestId);
            pending.reject(new Error(msg.message));
          }
        }
      }
    );

    worker.addEventListener("error", (event) => {
      const errMessage =
        event.message ||
        "The local AI worker encountered an unexpected error.";
      this.updateSnapshot({
        status: "error",
        message: errMessage,
      });
      this.initPromise = null;

      const err = new Error(errMessage);
      for (const entry of this.initResolvers.splice(0)) {
        entry.reject(err);
      }
      for (const [key, req] of this.pending.entries()) {
        this.pending.delete(key);
        req.reject(err);
      }

      worker.terminate();
      if (this.worker === worker) {
        this.worker = null;
      }
    });

    this.worker = worker;
    return worker;
  }

  async ensureModelReady(): Promise<ModelStatusSnapshot> {
    if (this.snapshot.status === "ready") {
      return this.snapshot;
    }

    if (this.initPromise) {
      return this.initPromise;
    }

    const worker = this.ensureWorker();

    this.initPromise = new Promise<ModelStatusSnapshot>((resolve, reject) => {
      this.initResolvers.push({ resolve, reject });
      const message: WorkerInboundMessage = { type: "init" };
      worker.postMessage(message);
    });

    return this.initPromise;
  }

  async classifyBlob(
    screenshotId: string,
    blob: Blob
  ): Promise<ClassifyBlobResponse> {
    const worker = this.ensureWorker();
    const requestId =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `req-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

    return new Promise<ClassifyBlobResponse>((resolve, reject) => {
      this.pending.set(requestId, { resolve, reject });
      const message: WorkerInboundMessage = {
        type: "classify",
        requestId,
        screenshotId,
        blob,
      };
      worker.postMessage(message);
    });
  }

  dispose(): void {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    this.initPromise = null;
    for (const [, req] of this.pending.entries()) {
      req.reject(new Error("AI classifier was stopped."));
    }
    this.pending.clear();
    this.initResolvers.splice(0);
    this.updateSnapshot({ ...INITIAL_SNAPSHOT });
  }
}

export const screenshotClassifierClient = new ScreenshotClassifierClient();
