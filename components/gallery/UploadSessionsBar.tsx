"use client";

import React from "react";
import { Clock } from "lucide-react";
import { formatUploadSessionTime } from "@/lib/file-validation";
import type { UploadSessionSummary } from "@/types/screenshot";

interface UploadSessionsBarProps {
  sessions: readonly UploadSessionSummary[];
  activeSessionId: string;
  totalCount: number;
  onSelectSession: (sessionId: string) => void;
}

export function UploadSessionsBar({
  sessions,
  activeSessionId,
  totalCount,
  onSelectSession,
}: UploadSessionsBarProps) {
  if (sessions.length === 0) {
    return null;
  }

  return (
    <div
      id="upload-sessions-bar"
      aria-label="Filter by upload session"
      className="rounded-2xl border border-line bg-surface px-4 py-3 shadow-[0_1px_2px_rgba(28,32,38,0.03)] space-y-2.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
          <Clock className="h-3.5 w-3.5 text-brand shrink-0" aria-hidden="true" />
          <span>Upload Sessions</span>
        </div>
        <span className="text-[11px] text-ink-muted">
          {sessions.length}{" "}
          {sessions.length === 1 ? "import batch" : "import batches"} · Local
          time
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => onSelectSession("all")}
          aria-pressed={activeSessionId === "all"}
          className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
            activeSessionId === "all"
              ? "border-brand-border bg-brand-soft text-brand"
              : "border-line bg-canvas text-ink-secondary hover:bg-subtle hover:text-ink"
          }`}
        >
          <span>All sessions</span>
          <span className="font-mono text-[11px] opacity-80">{totalCount}</span>
        </button>

        {sessions.map((session) => {
          const isActive = activeSessionId === session.id;
          const label = session.isLegacy
            ? "Earlier uploads"
            : formatUploadSessionTime(session.createdAt ?? 0);

          return (
            <button
              key={session.id}
              type="button"
              onClick={() => onSelectSession(isActive ? "all" : session.id)}
              aria-pressed={isActive}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                isActive
                  ? "border-brand-border bg-brand-soft text-brand"
                  : "border-line bg-canvas text-ink-secondary hover:bg-subtle hover:text-ink"
              }`}
            >
              <span>{label}</span>
              <span className="font-mono text-[11px] opacity-80">
                {session.count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
