"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowSquareOut,
  FileText,
  Headphones,
  Pause,
  Play,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import type { AssignmentAttachment, SubmissionAttachment } from "@/lib/types";

type PreviewAttachment = AssignmentAttachment | SubmissionAttachment;

interface MaterialViewerProps {
  assignmentTitle: string;
  hasSubmission: boolean;
  viewMode: "assignment" | "submission";
  onViewModeChange: (mode: "assignment" | "submission") => void;
  assignmentAttachments: AssignmentAttachment[];
  submissionAttachments: SubmissionAttachment[];
}

export function MaterialViewer({
  assignmentTitle,
  hasSubmission,
  viewMode,
  onViewModeChange,
  assignmentAttachments,
  submissionAttachments,
}: MaterialViewerProps) {
  const [selectedAssignmentDocId, setSelectedAssignmentDocId] = useState<string | null>(
    null
  );
  const [selectedSubmissionDocId, setSelectedSubmissionDocId] = useState<string | null>(
    null
  );
  const [selectedAudioTrackId, setSelectedAudioTrackId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  const sortedAssignmentAttachments = [...assignmentAttachments].sort(
    (a, b) => a.order_index - b.order_index
  );
  const assignmentDocs = sortedAssignmentAttachments.filter(
    (a) => a.file_type === "document"
  );
  const assignmentAudios = sortedAssignmentAttachments.filter(
    (a) => a.file_type === "audio"
  );

  const submittedDocs = submissionAttachments.filter((a) => a.file_type === "document");
  const submittedAudios = [...submissionAttachments]
    .filter((a) => a.file_type === "audio")
    .sort((a, b) => a.order_index - b.order_index);

  const activeAudios: PreviewAttachment[] =
    viewMode === "assignment" ? assignmentAudios : submittedAudios;
  const activeAudioTrack: PreviewAttachment | null =
    activeAudios.find((a) => a.id === selectedAudioTrackId) || activeAudios[0] || null;

  const activeAssignmentDocId =
    assignmentDocs.find((a) => a.id === selectedAssignmentDocId)?.id ||
    assignmentDocs[0]?.id ||
    null;
  const activeSubmissionDocId =
    submittedDocs.find((a) => a.id === selectedSubmissionDocId)?.id ||
    submittedDocs[0]?.id ||
    null;

  const previewUrl =
    viewMode === "assignment"
      ? assignmentDocs.find((a) => a.id === activeAssignmentDocId)?.file_url
      : submittedDocs.find((a) => a.id === activeSubmissionDocId)?.file_url;

  const handleModeSwitch = (nextMode: "assignment" | "submission") => {
    setSelectedAudioTrackId(null);
    setIsPlaying(false);
    onViewModeChange(nextMode);
  };

  const togglePlay = (track: PreviewAttachment) => {
    if (activeAudioTrack?.id === track.id) {
      if (isPlaying) {
        audioRef.current?.pause();
      } else {
        audioRef.current?.play();
      }
    } else {
      setSelectedAudioTrackId(track.id);
      setTimeout(() => {
        if (audioRef.current) {
          audioRef.current.play().catch((e) => console.error("Playback failed:", e));
        }
      }, 50);
    }
  };

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);

    audio.addEventListener("play", handlePlay);
    audio.addEventListener("pause", handlePause);

    return () => {
      audio.removeEventListener("play", handlePlay);
      audio.removeEventListener("pause", handlePause);
    };
  }, [activeAudioTrack?.id]);

  return (
    <div className="relative flex w-full flex-col gap-4 bg-card p-4 md:h-[calc(100vh-65px)] md:w-[60%] md:overflow-y-auto md:border-r md:p-7">
      {/* Header Row: Back + Title + View Full */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            asChild
            aria-label="Back to assignments"
            className="-ml-2 h-8 w-8 shrink-0 text-muted-foreground hover:text-foreground"
          >
            <Link href="/student">
              <ArrowLeft className="h-5 w-5" />
            </Link>
          </Button>
          <h1 className="truncate font-heading text-2xl font-bold text-foreground">
            {assignmentTitle}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          {hasSubmission && (
            <div className="flex rounded-lg bg-muted p-0.5">
              <Button
                variant={viewMode === "assignment" ? "default" : "ghost"}
                size="xs"
                onClick={() => handleModeSwitch("assignment")}
                className="rounded-md px-3 font-semibold"
              >
                Assignment
              </Button>
              <Button
                variant={viewMode === "submission" ? "default" : "ghost"}
                size="xs"
                onClick={() => handleModeSwitch("submission")}
                className="rounded-md px-3 font-semibold"
              >
                My Submission
              </Button>
            </div>
          )}
          {previewUrl && (
            <Button variant="outline" size="sm" asChild className="h-8 gap-1.5">
              <a href={previewUrl} target="_blank" rel="noopener noreferrer">
                Open Full
                <ArrowSquareOut className="h-3.5 w-3.5 text-primary" />
              </a>
            </Button>
          )}
        </div>
      </div>

      {/* Master Audio Player */}
      {activeAudioTrack && (
        <div className="flex shrink-0 items-center gap-3 rounded-xl border border-primary/20 bg-primary/5 p-3">
          <div className="shrink-0 rounded-lg bg-primary/15 p-2 text-primary">
            <Headphones className="h-5 w-5" weight="duotone" />
          </div>
          <div className="flex min-w-0 flex-1 flex-col justify-center">
            <p className="mb-1 truncate px-1 text-sm font-semibold text-foreground">
              {activeAudioTrack.file_name}
            </p>
            <audio
              ref={audioRef}
              controls
              className="h-9 w-full outline-none"
              src={activeAudioTrack.file_url}
            >
              Your browser does not support the audio element.
            </audio>
          </div>
        </div>
      )}

      {/* Audio Track Selector — only shown when there are 2+ audio tracks */}
      {activeAudios.length > 1 && (
        <div className="flex shrink-0 gap-2 overflow-x-auto pb-1">
          {activeAudios.map((att) => {
            const isCurrent = activeAudioTrack?.id === att.id;
            return (
              <button
                type="button"
                key={att.id}
                onClick={() => togglePlay(att)}
                className={`flex shrink-0 items-center gap-2 rounded-lg border px-3 py-1.5 text-left transition-colors ${
                  isCurrent
                    ? "border-primary/40 bg-primary/10 text-primary"
                    : "border-border bg-muted/40 text-foreground hover:bg-accent"
                }`}
              >
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full ${
                    isCurrent
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {isCurrent && isPlaying ? (
                    <Pause className="h-3 w-3" weight="fill" />
                  ) : (
                    <Play className="ml-0.5 h-3 w-3" weight="fill" />
                  )}
                </span>
                <span className="whitespace-nowrap text-xs font-medium">
                  {att.file_name}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Multi-Document Tabs — only shown when 2+ documents */}
      {viewMode === "assignment" && assignmentDocs.length > 1 && (
        <div className="flex shrink-0 gap-2 overflow-x-auto pb-1">
          {assignmentDocs.map((att, index) => (
            <button
              type="button"
              key={att.id}
              onClick={() => setSelectedAssignmentDocId(att.id)}
              className={`shrink-0 rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                activeAssignmentDocId === att.id
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground"
              }`}
            >
              {att.file_name || `Document ${index + 1}`}
            </button>
          ))}
        </div>
      )}

      {viewMode === "submission" && submittedDocs.length > 1 && (
        <div className="flex shrink-0 gap-2 overflow-x-auto pb-1">
          {submittedDocs.map((att, index) => (
            <button
              type="button"
              key={att.id}
              onClick={() => setSelectedSubmissionDocId(att.id)}
              className={`shrink-0 rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                activeSubmissionDocId === att.id
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground"
              }`}
            >
              {att.file_name || `Document ${index + 1}`}
            </button>
          ))}
        </div>
      )}

      {/* Direct Document Preview Frame */}
      <div className="relative flex min-h-[440px] flex-1 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-muted/35 md:min-h-[480px]">
        {previewUrl ? (
          <iframe
            src={previewUrl}
            className="absolute inset-0 h-full w-full"
            title={viewMode === "assignment" ? assignmentTitle : "Preview"}
          />
        ) : (
          <div className="flex flex-col items-center p-8 text-center text-muted-foreground">
            <FileText className="mb-3 h-12 w-12 opacity-25" weight="duotone" />
            <p className="text-sm">No document for this {viewMode}.</p>
          </div>
        )}
      </div>
    </div>
  );
}
