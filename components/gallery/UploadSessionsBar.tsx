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
      role="group"
      aria-label="Filter by upload session"
      className="flex items-center gap-1.5 overflow-x-auto rail-scroll py-0.5 text-xs"
    >
      <span className="inline-flex items-center gap-1 pr-1 text-[11px] font-semibold uppercase tracking-wider text-ink-muted shrink-0">
        <Clock className="h-3 w-3 text-brand" aria-hidden="true" />
        <span>Sessions</span>
      </span>

      <button
        type="button"
        onClick={() => onSelectSession("all")}
        aria-pressed={activeSessionId === "all"}
        className={`inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
          activeSessionId === "all"
            ? "border-brand bg-brand-soft text-brand"
            : "border-control/70 bg-surface text-ink-secondary hover:bg-subtle hover:text-ink hover:border-control"
        }`}
      >
        <span>All</span>
        <span className="font-mono text-[11px] tabular-nums opacity-85">
          {totalCount}
        </span>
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
            className={`inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
              isActive
                ? "border-brand bg-brand-soft text-brand"
                : "border-control/70 bg-surface text-ink-secondary hover:bg-subtle hover:text-ink hover:border-control"
            }`}
          >
            <span>{label}</span>
            <span className="font-mono text-[11px] tabular-nums opacity-85">
              {session.count}
            </span>
          </button>
        );
      })}
    </div>
  );
}
