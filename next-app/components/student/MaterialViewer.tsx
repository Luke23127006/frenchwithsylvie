"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, FileAudio, FileText, Pause, Play } from "lucide-react";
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
  const [selectedAssignmentDocId, setSelectedAssignmentDocId] = useState<string | null>(null);
  const [selectedSubmissionDocId, setSelectedSubmissionDocId] = useState<string | null>(null);
  const [selectedAudioTrackId, setSelectedAudioTrackId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  const sortedAssignmentAttachments = [...assignmentAttachments].sort(
    (a, b) => a.order_index - b.order_index
  );
  const assignmentDocs = sortedAssignmentAttachments.filter((a) => a.file_type === "document");
  const assignmentAudios = sortedAssignmentAttachments.filter((a) => a.file_type === "audio");

  const submittedDocs = submissionAttachments.filter((a) => a.file_type === "document");
  const submittedAudios = [...submissionAttachments]
    .filter((a) => a.file_type === "audio")
    .sort((a, b) => a.order_index - b.order_index);

  const activeAudios: PreviewAttachment[] = viewMode === "assignment" ? assignmentAudios : submittedAudios;
  const activeAudioTrack: PreviewAttachment | null =
    activeAudios.find((a) => a.id === selectedAudioTrackId) || activeAudios[0] || null;

  const activeAssignmentDocId =
    assignmentDocs.find((a) => a.id === selectedAssignmentDocId)?.id || assignmentDocs[0]?.id || null;
  const activeSubmissionDocId =
    submittedDocs.find((a) => a.id === selectedSubmissionDocId)?.id || submittedDocs[0]?.id || null;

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
    <div className="w-full md:w-[60%] border-r bg-white p-4 md:p-8 flex flex-col h-[50vh] md:h-[calc(100vh-65px)] overflow-y-auto relative custom-scrollbar">
      <div className="flex justify-between items-start mb-4 flex-wrap gap-4 shrink-0">
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" asChild className="h-8 w-8 -ml-2 shrink-0">
              <Link href="/student">
                <ArrowLeft className="h-5 w-5 text-slate-500 hover:text-slate-900" />
              </Link>
            </Button>
            <h1 className="text-2xl font-bold">{assignmentTitle}</h1>
          </div>
          {hasSubmission && (
            <div className="flex bg-slate-100 p-1.5 rounded-xl w-fit mt-1">
              <Button
                variant={viewMode === "assignment" ? "default" : "ghost"}
                size="lg"
                onClick={() => handleModeSwitch("assignment")}
                className={`rounded-lg font-semibold text-base px-6 ${
                  viewMode === "assignment" ? "shadow-sm" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Assignment
              </Button>
              <Button
                variant={viewMode === "submission" ? "default" : "ghost"}
                size="lg"
                onClick={() => handleModeSwitch("submission")}
                className={`rounded-lg font-semibold text-base px-6 ${
                  viewMode === "submission" ? "shadow-sm" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                My Submission
              </Button>
            </div>
          )}
        </div>
      </div>

      {activeAudioTrack && (
        <div className="shrink-0 bg-white border rounded-xl shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] p-3 flex items-center gap-4 animate-in fade-in mb-4">
          <div className="bg-indigo-100 p-2.5 rounded-lg shrink-0">
            <FileAudio className="h-5 w-5 text-indigo-700" />
          </div>
          <div className="flex-1 min-w-0 flex flex-col justify-center">
            <p className="text-sm font-semibold text-slate-800 truncate mb-1 px-1">
              {activeAudioTrack.file_name}
            </p>
            <audio
              ref={audioRef}
              controls
              className="w-full h-8 outline-none [&::-webkit-media-controls-panel]:bg-slate-50"
              src={activeAudioTrack.file_url}
            >
              Your browser does not support the audio element.
            </audio>
          </div>
        </div>
      )}

      {activeAudios.length > 0 && (
        <div className="mb-4 space-y-3 shrink-0">
          <h3 className="font-semibold text-slate-700">
            {viewMode === "assignment" ? "Listening Audio" : "My Speaking Audios"}
          </h3>
          <div className="flex gap-3 overflow-x-auto pb-2 custom-scrollbar">
            {activeAudios.map((att) => {
              const isCurrent = activeAudioTrack?.id === att.id;
              return (
                <div
                  key={att.id}
                  onClick={() => togglePlay(att)}
                  className={`flex-shrink-0 flex items-center gap-3 p-2 pr-4 rounded-md cursor-pointer transition-colors border ${
                    isCurrent
                      ? "bg-indigo-50 border-indigo-200"
                      : "bg-slate-50 border-transparent hover:bg-slate-100 hover:border-slate-200"
                  }`}
                >
                  <div className="flex items-center gap-2 overflow-hidden">
                    <div
                      className={`p-1.5 rounded-full ${
                        isCurrent ? "bg-indigo-100 text-indigo-700" : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {isCurrent && isPlaying ? (
                        <Pause className="h-4 w-4" />
                      ) : (
                        <Play className="h-4 w-4 ml-0.5" />
                      )}
                    </div>
                    <span
                      className={`text-sm font-medium whitespace-nowrap ${
                        isCurrent ? "text-indigo-900" : "text-slate-700"
                      }`}
                    >
                      {att.file_name}
                    </span>
                  </div>
                  {isCurrent && isPlaying && (
                    <div className="flex gap-1 items-end h-4 ml-2">
                      <span className="w-1 bg-indigo-400 animate-pulse h-full rounded-t-sm" />
                      <span
                        className="w-1 bg-indigo-400 animate-pulse h-2/3 rounded-t-sm"
                        style={{ animationDelay: "150ms" }}
                      />
                      <span
                        className="w-1 bg-indigo-400 animate-pulse h-4/5 rounded-t-sm"
                        style={{ animationDelay: "300ms" }}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="flex justify-between items-center mb-3 shrink-0 mt-2">
        <h3 className="font-semibold text-slate-700">Document Preview</h3>
        {previewUrl && (
          <Button variant="outline" size="sm" asChild className="h-8">
            <a href={previewUrl} target="_blank" rel="noopener noreferrer">
              <FileText className="mr-2 h-3.5 w-3.5 text-blue-600" />
              View Full
            </a>
          </Button>
        )}
      </div>

      {viewMode === "assignment" && assignmentDocs.length > 1 && (
        <div className="flex gap-2 mb-4 overflow-x-auto pb-2 shrink-0 custom-scrollbar">
          {assignmentDocs.map((att, index) => (
            <button
              key={att.id}
              onClick={() => setSelectedAssignmentDocId(att.id)}
              className={`flex-shrink-0 px-4 py-2 rounded-md border text-sm font-medium transition-colors ${
                activeAssignmentDocId === att.id
                  ? "bg-blue-50 border-blue-500 text-blue-700"
                  : "bg-white hover:bg-slate-50 text-slate-600"
              }`}
            >
              {att.file_name || `Document ${index + 1}`}
            </button>
          ))}
        </div>
      )}

      {viewMode === "submission" && submittedDocs.length > 1 && (
        <div className="flex gap-2 mb-4 overflow-x-auto pb-2 shrink-0 custom-scrollbar">
          {submittedDocs.map((att, index) => (
            <button
              key={att.id}
              onClick={() => setSelectedSubmissionDocId(att.id)}
              className={`flex-shrink-0 px-4 py-2 rounded-md border text-sm font-medium transition-colors ${
                activeSubmissionDocId === att.id
                  ? "bg-blue-50 border-blue-500 text-blue-700"
                  : "bg-white hover:bg-slate-50 text-slate-600"
              }`}
            >
              {att.file_name || `Document ${index + 1}`}
            </button>
          ))}
        </div>
      )}

      <div className="flex-1 min-h-[40vh] md:min-h-[400px] lg:min-h-[500px] bg-slate-100 rounded-lg border-2 border-dashed border-slate-300 flex items-center justify-center overflow-hidden relative mb-4 shrink-0 group">
        {previewUrl ? (
          <iframe
            src={previewUrl}
            className="absolute inset-0 w-full h-full"
            title={viewMode === "assignment" ? assignmentTitle : "Preview"}
          />
        ) : (
          <div className="text-muted-foreground flex flex-col items-center p-8 text-center">
            <FileText className="h-16 w-16 mb-4 opacity-20" />
            <p>No document provided for this {viewMode}.</p>
          </div>
        )}
      </div>
    </div>
  );
}
