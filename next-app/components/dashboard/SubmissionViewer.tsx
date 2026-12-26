"use client";

import { useState } from "react";
import { FileText, Mic } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
    <Card className="w-full flex flex-col overflow-hidden bg-slate-50/50 flex-shrink-0">
      <CardHeader className="pb-3 border-b bg-white">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-xl">{studentName}&apos;s Submission</CardTitle>
            <CardDescription>
              Submitted on {new Date(submission.submitted_at).toLocaleString()}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <div className="bg-slate-50/50 p-6 flex flex-col gap-6">
        {!attachments.length && !hasLegacyFile && !hasLegacyAudio ? (
          <p className="text-muted-foreground text-center mt-10">No attachments found.</p>
        ) : (
          <div className="flex flex-col gap-6">
            <Card className="shadow-sm border border-slate-200 bg-white">
              <CardHeader className="bg-slate-50/80 border-b pb-4 pt-5 px-6">
                <CardTitle className="text-lg font-semibold text-slate-800">Attachments</CardTitle>
              </CardHeader>
              <CardContent className="p-0 flex flex-col divide-y divide-slate-100">
                {(audios.length > 0 || hasLegacyAudio) && (
                  <div className="p-6">
                    <h4 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4">
                      Audio Playlist
                    </h4>
                    <div className="flex flex-col gap-4">
                      {audios.map((audio, i) => (
                        <div
                          key={audio.id || i}
                          className="flex flex-col gap-3 p-4 rounded-xl border border-slate-200 bg-white shadow-sm hover:shadow-md transition-shadow"
                        >
                          <div className="flex items-center gap-3">
                            <Badge variant="secondary" className="bg-slate-100 text-slate-600 font-bold px-2.5">
                              #{i + 1}
                            </Badge>
                            <Mic className="h-5 w-5 text-indigo-500" />
                            <span className="font-semibold text-slate-700">{audio.file_name}</span>
                          </div>
                          <audio controls className="w-full h-12" src={audio.file_url}>
                            Your browser does not support the audio element.
                          </audio>
                        </div>
                      ))}
                      {hasLegacyAudio && submission.audio_url && (
                        <div className="flex flex-col gap-3 p-4 rounded-xl border border-slate-200 bg-white shadow-sm hover:shadow-md transition-shadow">
                          <div className="flex items-center gap-3">
                            <Badge variant="secondary" className="bg-slate-100 text-slate-600 font-bold px-2.5">
                              #1
                            </Badge>
                            <Mic className="h-5 w-5 text-indigo-500" />
                            <span className="font-semibold text-slate-700">Recorded Audio</span>
                          </div>
                          <audio controls className="w-full h-12" src={submission.audio_url}>
                            Your browser does not support the audio element.
                          </audio>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {(documents.length > 0 || hasLegacyFile) && (
                  <div className="p-6">
                    <h4 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4">
                      Documents
                    </h4>
                    <div className="flex flex-col gap-3">
                      {documents.map((doc, i) => (
                        <div
                          key={doc.id || i}
                          className={`flex items-center justify-between p-3 rounded-lg border transition-colors group ${
                            selectedPreviewDocUrl === doc.file_url || (!selectedPreviewDocUrl && i === 0)
                              ? "border-blue-300 bg-blue-50/50"
                              : "border-slate-200 bg-slate-50 hover:bg-slate-100"
                          }`}
                        >
                          <div className="flex items-center gap-3 overflow-hidden">
                            <div className="bg-blue-100 p-2 rounded-md shrink-0">
                              <FileText className="h-5 w-5 text-blue-600" />
                            </div>
                            <span className="font-medium text-sm text-slate-700 truncate">{doc.file_name}</span>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="shrink-0 text-blue-600 hover:text-blue-700 hover:bg-blue-100"
                            onClick={() => setSelectedPreviewDocUrl(doc.file_url)}
                          >
                            Preview
                          </Button>
                        </div>
                      ))}
                      {hasLegacyFile && submission.file_url && (
                        <div
                          className={`flex items-center justify-between p-3 rounded-lg border transition-colors group ${
                            selectedPreviewDocUrl === submission.file_url ||
                            (!selectedPreviewDocUrl && documents.length === 0)
                              ? "border-blue-300 bg-blue-50/50"
                              : "border-slate-200 bg-slate-50 hover:bg-slate-100"
                          }`}
                        >
                          <div className="flex items-center gap-3 overflow-hidden">
                            <div className="bg-blue-100 p-2 rounded-md shrink-0">
                              <FileText className="h-5 w-5 text-blue-600" />
                            </div>
                            <span className="font-medium text-sm text-slate-700 truncate">
                              Uploaded Document
                            </span>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="shrink-0 text-blue-600 hover:text-blue-700 hover:bg-blue-100"
                            onClick={() => setSelectedPreviewDocUrl(submission.file_url!)}
                          >
                            Preview
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {activePreviewUrl && (
              <Card className="flex flex-col overflow-hidden bg-white shadow-sm h-[550px]">
                <iframe
                  src={`${activePreviewUrl}#toolbar=1&navpanes=0`}
                  className="w-full h-full border-0"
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
