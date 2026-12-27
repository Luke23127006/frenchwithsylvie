"use client";

import { useState } from "react";
import { ArrowSquareOut, FileText, Microphone } from "@phosphor-icons/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { SubmissionWithAttachments } from "@/lib/types";

interface SubmissionViewerProps {
  studentName: string;
  submission: SubmissionWithAttachments;
}

export function SubmissionViewer({ studentName, submission }: SubmissionViewerProps) {
  const [selectedPreviewDocUrl, setSelectedPreviewDocUrl] = useState<string | null>(null);

  const attachments = submission.submission_attachments || [];
  const documents = attachments.filter((a) => a.file_type === "document");
  const audios = attachments.filter((a) => a.file_type === "audio");

  const hasLegacyFile = attachments.length === 0 && Boolean(submission.file_url);
  const hasLegacyAudio = attachments.length === 0 && Boolean(submission.audio_url);

  const defaultPreviewUrl =
    documents.length > 0 ? documents[0].file_url : hasLegacyFile ? submission.file_url : null;
  const activePreviewUrl = selectedPreviewDocUrl || defaultPreviewUrl;
  const activeDocName =
    documents.find((d) => d.file_url === activePreviewUrl)?.file_name ||
    (hasLegacyFile ? "Submitted Document" : null);

  const showAudioIndex = audios.length > 1;
  const showDocPicker = documents.length > 1;

  return (
    <Card className="shadow-warm-sm flex w-full shrink-0 flex-col gap-0 overflow-hidden bg-card py-0">
      {/* Slim Top Bar: Student + Timestamp + Filename + Open Full */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/30 px-4 py-2.5">
        <div className="flex min-w-0 items-baseline gap-2.5">
          <h2 className="truncate font-heading text-lg font-semibold text-foreground">
            {studentName}
          </h2>
          <span className="shrink-0 text-xs text-muted-foreground">
            {new Date(submission.submitted_at).toLocaleString()}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {!showDocPicker && activeDocName && (
            <span className="hidden max-w-[240px] items-center gap-1.5 truncate text-xs font-medium text-muted-foreground sm:inline-flex">
              <FileText className="h-3.5 w-3.5 shrink-0 text-primary" weight="duotone" />
              <span className="truncate">{activeDocName}</span>
            </span>
          )}
          {activePreviewUrl && (
            <Button variant="outline" size="xs" asChild className="h-7 shrink-0 gap-1">
              <a href={activePreviewUrl} target="_blank" rel="noopener noreferrer">
                Open Full
                <ArrowSquareOut className="h-3.5 w-3.5" />
              </a>
            </Button>
          )}
        </div>
      </div>

      {!attachments.length && !hasLegacyFile && !hasLegacyAudio ? (
        <p className="py-12 text-center text-sm text-muted-foreground">
          No attachments submitted.
        </p>
      ) : (
        <div className="flex flex-col">
          {(audios.length > 0 || hasLegacyAudio) && (
            <div className="flex flex-col gap-2 border-b bg-primary/4 p-3">
              {audios.map((audio, i) => (
                <div
                  key={audio.id || i}
                  className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3"
                >
                  <div className="flex min-w-0 items-center gap-2 sm:w-52 sm:shrink-0">
                    {showAudioIndex && (
                      <Badge variant="secondary" className="px-1.5 text-[11px] font-bold">
                        #{i + 1}
                      </Badge>
                    )}
                    <Microphone className="h-4 w-4 shrink-0 text-primary" weight="duotone" />
                    <span className="truncate text-xs font-semibold text-foreground">
                      {audio.file_name}
                    </span>
                  </div>
                  <audio controls className="h-9 w-full flex-1" src={audio.file_url}>
                    Your browser does not support the audio element.
                  </audio>
                </div>
              ))}
              {hasLegacyAudio && submission.audio_url && (
                <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
                  <div className="flex items-center gap-2 sm:w-52 sm:shrink-0">
                    <Microphone className="h-4 w-4 shrink-0 text-primary" weight="duotone" />
                    <span className="text-xs font-semibold text-foreground">
                      Recorded Audio
                    </span>
                  </div>
                  <audio controls className="h-9 w-full flex-1" src={submission.audio_url}>
                    Your browser does not support the audio element.
                  </audio>
                </div>
              )}
            </div>
          )}

          {showDocPicker && (
            <div className="flex gap-2 overflow-x-auto border-b bg-muted/20 px-4 py-2">
              {documents.map((doc, i) => {
                const isSelected =
                  selectedPreviewDocUrl === doc.file_url ||
                  (!selectedPreviewDocUrl && i === 0);
                return (
                  <button
                    type="button"
                    key={doc.id || i}
                    onClick={() => setSelectedPreviewDocUrl(doc.file_url)}
                    className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1 text-xs font-medium transition-colors ${
                      isSelected
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground"
                    }`}
                  >
                    <FileText className="h-3.5 w-3.5" weight="duotone" />
                    <span className="max-w-[180px] truncate">{doc.file_name}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Edge-to-edge Tall PDF Viewer */}
          {activePreviewUrl && (
            <iframe
              src={`${activePreviewUrl}#toolbar=1&navpanes=0`}
              className="h-[calc(100vh-14.5rem)] min-h-[620px] w-full border-0 bg-muted/20"
              title={`${studentName} submission preview`}
            />
          )}
        </div>
      )}
    </Card>
  );
}
