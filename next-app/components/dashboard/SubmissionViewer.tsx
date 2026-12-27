"use client";

import { useState } from "react";
import { ArrowSquareOut, FileText, Microphone } from "@phosphor-icons/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
    <Card className="flex w-full shrink-0 flex-col overflow-hidden bg-card py-0">
      <CardHeader className="flex flex-row items-center justify-between gap-2 border-b bg-muted/30 py-3.5">
        <div className="min-w-0">
          <CardTitle className="truncate font-heading text-lg">{studentName}</CardTitle>
          <CardDescription className="text-xs">
            {new Date(submission.submitted_at).toLocaleString()}
          </CardDescription>
        </div>
        {activePreviewUrl && (
          <Button variant="ghost" size="sm" asChild className="h-8 shrink-0 gap-1 text-xs">
            <a href={activePreviewUrl} target="_blank" rel="noopener noreferrer">
              Open Full
              <ArrowSquareOut className="h-3.5 w-3.5" />
            </a>
          </Button>
        )}
      </CardHeader>

      <div className="flex flex-col gap-4 p-4">
        {!attachments.length && !hasLegacyFile && !hasLegacyAudio ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No attachments submitted.
          </p>
        ) : (
          <>
            {(audios.length > 0 || hasLegacyAudio) && (
              <div className="flex flex-col gap-2.5">
                {audios.map((audio, i) => (
                  <div
                    key={audio.id || i}
                    className="flex flex-col gap-2 rounded-xl border border-primary/20 bg-primary/5 p-3"
                  >
                    <div className="flex items-center gap-2">
                      {showAudioIndex && (
                        <Badge variant="secondary" className="px-1.5 text-[11px] font-bold">
                          #{i + 1}
                        </Badge>
                      )}
                      <Microphone className="h-4 w-4 shrink-0 text-primary" weight="duotone" />
                      <span className="truncate text-sm font-medium text-foreground">
                        {audio.file_name}
                      </span>
                    </div>
                    <audio controls className="h-9 w-full" src={audio.file_url}>
                      Your browser does not support the audio element.
                    </audio>
                  </div>
                ))}
                {hasLegacyAudio && submission.audio_url && (
                  <div className="flex flex-col gap-2 rounded-xl border border-primary/20 bg-primary/5 p-3">
                    <div className="flex items-center gap-2">
                      <Microphone className="h-4 w-4 shrink-0 text-primary" weight="duotone" />
                      <span className="text-sm font-medium text-foreground">
                        Recorded Audio
                      </span>
                    </div>
                    <audio controls className="h-9 w-full" src={submission.audio_url}>
                      Your browser does not support the audio element.
                    </audio>
                  </div>
                )}
              </div>
            )}

            {/* Multi-document selector only shown when 2+ documents exist */}
            {showDocPicker && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {documents.map((doc, i) => {
                  const isSelected =
                    selectedPreviewDocUrl === doc.file_url ||
                    (!selectedPreviewDocUrl && i === 0);
                  return (
                    <button
                      type="button"
                      key={doc.id || i}
                      onClick={() => setSelectedPreviewDocUrl(doc.file_url)}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                        isSelected
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border bg-muted/35 text-muted-foreground hover:bg-accent hover:text-foreground"
                      }`}
                    >
                      <FileText className="h-3.5 w-3.5" weight="duotone" />
                      <span className="max-w-[180px] truncate">{doc.file_name}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {activePreviewUrl && (
              <div className="flex flex-col overflow-hidden rounded-xl border border-border bg-muted/25">
                {!showDocPicker && activeDocName && (
                  <div className="flex items-center gap-2 border-b bg-muted/35 px-3 py-2 text-xs font-medium text-muted-foreground">
                    <FileText className="h-3.5 w-3.5 text-primary" weight="duotone" />
                    <span className="truncate">{activeDocName}</span>
                  </div>
                )}
                <iframe
                  src={`${activePreviewUrl}#toolbar=1&navpanes=0`}
                  className="h-[520px] w-full border-0"
                  title={`${studentName} submission preview`}
                />
              </div>
            )}
          </>
        )}
      </div>
    </Card>
  );
}
