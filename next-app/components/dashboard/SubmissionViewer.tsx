"use client";

import { useState } from "react";
import { ArrowSquareOut, FileText, Microphone } from "@phosphor-icons/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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

  return (
    <Card className="flex w-full shrink-0 flex-col overflow-hidden bg-card">
      <CardHeader className="border-b bg-muted/35 pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="font-heading text-xl">
              {studentName}&apos;s Submission
            </CardTitle>
            <CardDescription>
              Submitted on {new Date(submission.submitted_at).toLocaleString()}
            </CardDescription>
          </div>
          <div className="flex items-center gap-1.5">
            {audios.length > 0 && (
              <Badge variant="secondary" className="gap-1">
                <Microphone className="h-3.5 w-3.5 text-primary" weight="duotone" />
                {audios.length} Audio
              </Badge>
            )}
            {documents.length > 0 && (
              <Badge variant="secondary" className="gap-1">
                <FileText className="h-3.5 w-3.5 text-primary" weight="duotone" />
                {documents.length} PDF
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>

      <div className="flex flex-col gap-5 p-5">
        {!attachments.length && !hasLegacyFile && !hasLegacyAudio ? (
          <p className="py-8 text-center text-muted-foreground">No attachments found.</p>
        ) : (
          <div className="flex flex-col gap-5">
            {(audios.length > 0 || hasLegacyAudio) && (
              <div className="space-y-3">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Audio Playlist
                </h4>
                <div className="flex flex-col gap-3">
                  {audios.map((audio, i) => (
                    <div
                      key={audio.id || i}
                      className="flex flex-col gap-2.5 rounded-xl border border-primary/20 bg-primary/5 p-3.5 transition-colors"
                    >
                      <div className="flex items-center gap-2.5">
                        <Badge variant="secondary" className="px-2 font-bold">
                          #{i + 1}
                        </Badge>
                        <Microphone className="h-4 w-4 text-primary" weight="duotone" />
                        <span className="truncate text-sm font-semibold text-foreground">
                          {audio.file_name}
                        </span>
                      </div>
                      <audio controls className="h-10 w-full" src={audio.file_url}>
                        Your browser does not support the audio element.
                      </audio>
                    </div>
                  ))}
                  {hasLegacyAudio && submission.audio_url && (
                    <div className="flex flex-col gap-2.5 rounded-xl border border-primary/20 bg-primary/5 p-3.5">
                      <div className="flex items-center gap-2.5">
                        <Badge variant="secondary" className="px-2 font-bold">
                          #1
                        </Badge>
                        <Microphone className="h-4 w-4 text-primary" weight="duotone" />
                        <span className="text-sm font-semibold text-foreground">
                          Recorded Audio
                        </span>
                      </div>
                      <audio controls className="h-10 w-full" src={submission.audio_url}>
                        Your browser does not support the audio element.
                      </audio>
                    </div>
                  )}
                </div>
              </div>
            )}

            {(documents.length > 0 || hasLegacyFile) && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Documents
                  </h4>
                  {activePreviewUrl && (
                    <Button variant="ghost" size="sm" asChild className="h-7 gap-1 text-xs">
                      <a href={activePreviewUrl} target="_blank" rel="noopener noreferrer">
                        Open Full
                        <ArrowSquareOut className="h-3.5 w-3.5" />
                      </a>
                    </Button>
                  )}
                </div>
                <div className="flex flex-col gap-2">
                  {documents.map((doc, i) => {
                    const isSelected =
                      selectedPreviewDocUrl === doc.file_url ||
                      (!selectedPreviewDocUrl && i === 0);
                    return (
                      <div
                        key={doc.id || i}
                        className={`flex items-center justify-between rounded-lg border p-2.5 transition-colors ${
                          isSelected
                            ? "border-primary/40 bg-primary/8"
                            : "border-border bg-muted/35 hover:bg-accent/50"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 overflow-hidden">
                          <div className="shrink-0 rounded-md bg-primary/12 p-1.5 text-primary">
                            <FileText className="h-4 w-4" weight="duotone" />
                          </div>
                          <span className="truncate text-sm font-medium text-foreground">
                            {doc.file_name}
                          </span>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="shrink-0 text-primary hover:bg-primary/10 hover:text-primary"
                          onClick={() => setSelectedPreviewDocUrl(doc.file_url)}
                        >
                          Preview
                        </Button>
                      </div>
                    );
                  })}
                  {hasLegacyFile && submission.file_url && (
                    <div
                      className={`flex items-center justify-between rounded-lg border p-2.5 transition-colors ${
                        selectedPreviewDocUrl === submission.file_url ||
                        (!selectedPreviewDocUrl && documents.length === 0)
                          ? "border-primary/40 bg-primary/8"
                          : "border-border bg-muted/35 hover:bg-accent/50"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 overflow-hidden">
                        <div className="shrink-0 rounded-md bg-primary/12 p-1.5 text-primary">
                          <FileText className="h-4 w-4" weight="duotone" />
                        </div>
                        <span className="truncate text-sm font-medium text-foreground">
                          Uploaded Document
                        </span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="shrink-0 text-primary hover:bg-primary/10 hover:text-primary"
                        onClick={() => setSelectedPreviewDocUrl(submission.file_url!)}
                      >
                        Preview
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {activePreviewUrl && (
              <Card className="flex h-[520px] flex-col overflow-hidden bg-muted/30 shadow-xs">
                <iframe
                  src={`${activePreviewUrl}#toolbar=1&navpanes=0`}
                  className="h-full w-full border-0"
                  title={`${studentName} submission preview`}
                />
              </Card>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}
