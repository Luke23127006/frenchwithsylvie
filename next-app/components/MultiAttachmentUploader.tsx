"use client";

import React, { useState, useRef, useCallback } from "react";
import {
  CloudArrowUp,
  DotsSixVertical,
  FileAudio,
  FilePdf,
  FileText,
  Microphone,
  Stop,
  Trash,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  rectSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { v4 as uuidv4 } from "uuid";
import toast from "react-hot-toast";

export interface StagedAttachment {
  id: string;
  type: "document" | "audio";
  file?: File;
  blob?: Blob;
  url: string;
  name: string;
}

function SortableAttachmentItem({
  item,
  onRemove,
  onRename,
  uploadProgress,
}: {
  item: StagedAttachment;
  onRemove: (id: string) => void;
  onRename: (id: string, name: string) => void;
  uploadProgress?: number;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id: item.id,
  });
  const style = { transform: CSS.Transform.toString(transform), transition };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="group relative mb-2.5 flex flex-col gap-2.5 overflow-hidden rounded-xl border border-border bg-card p-3 shadow-xs transition-colors hover:bg-accent/40"
    >
      {uploadProgress !== undefined && (
        <div
          className="absolute bottom-0 left-0 top-0 z-0 bg-primary/15 transition-all duration-300"
          style={{ width: `${uploadProgress}%` }}
        />
      )}
      <div className="relative z-10 flex w-full items-center gap-2.5">
        <div
          {...attributes}
          {...listeners}
          className="shrink-0 cursor-grab text-muted-foreground hover:text-foreground active:cursor-grabbing"
        >
          <DotsSixVertical className="h-4 w-4" weight="bold" />
        </div>

        <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-primary/10 text-primary">
          {item.type === "document" ? (
            item.file?.type.startsWith("image/") ? (
              <img src={item.url} alt="preview" className="h-full w-full object-cover" />
            ) : (
              <FileText className="h-4 w-4" weight="duotone" />
            )
          ) : (
            <FileAudio className="h-4 w-4" weight="duotone" />
          )}
        </div>

        <div className="flex min-w-0 flex-grow items-center justify-between pr-1">
          <Input
            value={item.name}
            onChange={(e) => onRename(item.id, e.target.value)}
            className="h-8 w-full border-transparent bg-transparent px-2 text-sm hover:border-border focus:border-primary disabled:cursor-not-allowed disabled:opacity-100"
            placeholder="Attachment name"
            disabled={uploadProgress !== undefined}
          />
          {uploadProgress !== undefined && (
            <span className="ml-2 whitespace-nowrap text-xs font-semibold text-primary">
              {uploadProgress}%
            </span>
          )}
        </div>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Remove ${item.name}`}
          className="h-8 w-8 shrink-0 text-destructive transition-opacity hover:bg-destructive/10 hover:text-destructive sm:opacity-60 group-hover:opacity-100"
          onClick={() => onRemove(item.id)}
        >
          <Trash className="h-4 w-4" />
        </Button>
      </div>

      {item.type === "audio" && (
        <div className="relative z-10 w-full">
          <audio src={item.url} controls className="h-10 w-full" />
        </div>
      )}
    </div>
  );
}

function SortableImageItem({ item }: { item: StagedAttachment }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: item.id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    touchAction: "none",
    zIndex: isDragging ? 50 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={`relative aspect-square cursor-grab overflow-hidden rounded-xl border-2 bg-muted shadow-xs transition-all ${
        isDragging
          ? "scale-105 rotate-2 cursor-grabbing border-primary shadow-xl"
          : "border-border hover:border-primary/60 hover:shadow-md"
      }`}
    >
      <img
        src={item.url}
        alt={item.name}
        className="pointer-events-none h-full w-full object-cover"
      />
    </div>
  );
}

interface MultiAttachmentUploaderProps {
  attachments: StagedAttachment[];
  setAttachments: React.Dispatch<React.SetStateAction<StagedAttachment[]>>;
  uploadProgress: Record<string, number>;
  isUploading: boolean;
  allowRecord?: boolean;
  onRecordingChange?: (isRecording: boolean) => void;
}

export function MultiAttachmentUploader({
  attachments,
  setAttachments,
  uploadProgress,
  isUploading,
  allowRecord = true,
  onRecordingChange,
}: MultiAttachmentUploaderProps) {
  const [recordState, setRecordState] = useState<"idle" | "recording">("idle");
  const [recordingTime, setRecordingTime] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const [isCombining, setIsCombining] = useState(false);
  const [isCombineModalOpen, setIsCombineModalOpen] = useState(false);
  const [modalImages, setModalImages] = useState<StagedAttachment[]>([]);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (active.id !== over?.id) {
      setAttachments((items) => {
        const oldIndex = items.findIndex((i) => i.id === active.id);
        const newIndex = items.findIndex((i) => i.id === over?.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  const addFiles = useCallback(
    (files: File[]) => {
      const newAtts: StagedAttachment[] = files.map((file) => ({
        id: uuidv4(),
        type: file.type.startsWith("audio/") ? "audio" : "document",
        file,
        url: URL.createObjectURL(file),
        name: file.name,
      }));
      setAttachments((prev) => [...prev, ...newAtts]);
    },
    [setAttachments]
  );

  const removeAttachment = (id: string) => {
    setAttachments((prev) => {
      const item = prev.find((i) => i.id === id);
      if (item) URL.revokeObjectURL(item.url);
      return prev.filter((i) => i.id !== id);
    });
  };

  const renameAttachment = (id: string, newName: string) => {
    setAttachments((prev) =>
      prev.map((item) => (item.id === id ? { ...item, name: newName } : item))
    );
  };

  const getSupportedMimeType = () => {
    if (typeof MediaRecorder === "undefined") return "";
    if (MediaRecorder.isTypeSupported("audio/webm")) return "audio/webm";
    if (MediaRecorder.isTypeSupported("audio/mp4")) return "audio/mp4";
    if (MediaRecorder.isTypeSupported("audio/mpeg")) return "audio/mpeg";
    return "";
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = getSupportedMimeType();
      const mediaRecorder = new MediaRecorder(
        stream,
        mimeType ? { mimeType } : undefined
      );
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = () => {
        const finalMimeType = mediaRecorder.mimeType || "audio/mp4";
        const blob = new Blob(audioChunksRef.current, { type: finalMimeType });
        const ext = finalMimeType.includes("mp4")
          ? "m4a"
          : finalMimeType.includes("webm")
            ? "webm"
            : "mp3";
        const filename = `Recording - ${new Date().toLocaleTimeString()}.${ext}`;

        const newAtt: StagedAttachment = {
          id: uuidv4(),
          type: "audio",
          blob,
          url: URL.createObjectURL(blob),
          name: filename,
        };
        setAttachments((prev) => [...prev, newAtt]);
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start();
      setRecordState("recording");
      onRecordingChange?.(true);
      setRecordingTime(0);
      timerRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);
    } catch (err: unknown) {
      toast.error("Microphone access denied or not available.");
      console.error(err);
    }
  };

  const stopRecording = () => {
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state === "recording"
    ) {
      mediaRecorderRef.current.stop();
      if (timerRef.current) clearInterval(timerRef.current);
      setRecordState("idle");
      onRecordingChange?.(false);
    }
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60)
      .toString()
      .padStart(2, "0");
    const s = (seconds % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  const imageAttachments = attachments.filter(
    (a) => a.file && a.file.type.startsWith("image/")
  );
  const canCombineToPdf = imageAttachments.length >= 1;

  const openCombineModal = () => {
    setModalImages([...imageAttachments]);
    setIsCombineModalOpen(true);
  };

  const confirmCombineImages = async () => {
    setIsCombining(true);
    try {
      const { convertImagesToPDF } = await import("@/lib/pdf");
      const filesToCombine = modalImages.map((a) => a.file!);
      const pdfFile = await convertImagesToPDF(filesToCombine);

      const imageIds = new Set(modalImages.map((a) => a.id));

      const newAtt: StagedAttachment = {
        id: uuidv4(),
        type: "document",
        file: pdfFile,
        url: URL.createObjectURL(pdfFile),
        name: pdfFile.name,
      };

      setAttachments((prev) => [
        ...prev.filter((a) => !imageIds.has(a.id)),
        newAtt,
      ]);
      setIsCombineModalOpen(false);
      toast.success("Images combined into PDF!");
    } catch (e) {
      console.error(e);
      toast.error("Failed to combine images");
    } finally {
      setIsCombining(false);
    }
  };

  const handleModalDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (active.id !== over?.id) {
      setModalImages((items) => {
        const oldIndex = items.findIndex((i) => i.id === active.id);
        const newIndex = items.findIndex((i) => i.id === over?.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      if (isUploading) return;
      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        addFiles(Array.from(e.dataTransfer.files));
      }
    },
    [isUploading, addFiles]
  );

  return (
    <div className="space-y-3">
      <div className={`grid grid-cols-1 ${allowRecord ? "sm:grid-cols-2" : ""} gap-3`}>
        <Card
          className={`group relative cursor-pointer overflow-hidden border-2 border-dashed border-border bg-muted/25 py-0 transition-colors hover:border-primary/60 hover:bg-primary/5 ${
            isUploading ? "pointer-events-none opacity-50" : ""
          }`}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
        >
          <CardContent className="flex min-h-[116px] flex-col items-center justify-center gap-2 p-4 text-center">
            <div className="rounded-full bg-primary/10 p-2.5 text-primary transition-transform group-hover:scale-105">
              <CloudArrowUp className="h-5 w-5" weight="duotone" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">Upload files</p>
              <p className="text-xs text-muted-foreground">PDF, images, audio</p>
            </div>
            <Input
              type="file"
              multiple
              onChange={(e) => {
                if (e.target.files) {
                  addFiles(Array.from(e.target.files));
                  e.target.value = "";
                }
              }}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
          </CardContent>
        </Card>

        {allowRecord && (
          <Card
            onClick={recordState === "idle" ? startRecording : stopRecording}
            className={`group relative cursor-pointer overflow-hidden border-2 border-dashed py-0 transition-colors ${
              isUploading ? "pointer-events-none opacity-50" : ""
            } ${
              recordState === "idle"
                ? "border-border bg-muted/25 hover:border-brand-coral/60 hover:bg-brand-coral-soft/50"
                : "border-solid border-brand-coral bg-brand-coral-soft/65"
            }`}
          >
            <CardContent className="pointer-events-none flex h-full min-h-[116px] flex-col items-center justify-center gap-2 p-4 text-center">
              {recordState === "idle" ? (
                <>
                  <div className="rounded-full bg-brand-coral-soft p-2.5 text-brand-coral-ink transition-transform group-hover:scale-105">
                    <Microphone className="h-5 w-5" weight="duotone" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">Record audio</p>
                    <p className="text-xs text-muted-foreground">Tap to start</p>
                  </div>
                </>
              ) : (
                <>
                  <div className="mic-ripple relative rounded-full bg-brand-coral p-2.5 text-white">
                    <Microphone className="h-5 w-5" weight="fill" />
                  </div>
                  <div className="flex items-center gap-2">
                    <p className="font-mono text-lg font-semibold text-brand-coral-ink">
                      {formatTime(recordingTime)}
                    </p>
                    <div className="flex h-5 items-center gap-0.5" aria-hidden="true">
                      <span className="eq-bar-anim w-1 rounded-full bg-brand-coral" />
                      <span
                        className="eq-bar-anim w-1 rounded-full bg-brand-coral"
                        style={{ animationDelay: "140ms" }}
                      />
                      <span
                        className="eq-bar-anim w-1 rounded-full bg-brand-coral"
                        style={{ animationDelay: "280ms" }}
                      />
                      <span
                        className="eq-bar-anim w-1 rounded-full bg-brand-coral"
                        style={{ animationDelay: "100ms" }}
                      />
                    </div>
                  </div>
                  <div className="flex items-center text-xs font-semibold text-brand-coral-ink">
                    <Stop className="mr-1 h-3.5 w-3.5" weight="fill" /> Tap to stop
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {canCombineToPdf && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-primary/25 bg-primary/5 px-3 py-2 text-xs">
          <div className="flex items-center gap-2 text-foreground">
            <FilePdf className="h-4 w-4 shrink-0 text-primary" weight="duotone" />
            <span>
              {imageAttachments.length} image{imageAttachments.length > 1 ? "s" : ""} · Auto-converts to PDF
            </span>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="xs"
            onClick={openCombineModal}
            disabled={isUploading}
            className="shrink-0"
          >
            {imageAttachments.length > 1 ? "Arrange" : "Convert"}
          </Button>
        </div>
      )}

      {attachments.length > 0 && (
        <div className="rounded-xl border border-border bg-muted/25 p-3">
          <Label className="mb-2.5 block text-xs font-semibold text-muted-foreground">
            Attachments ({attachments.length})
          </Label>
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={attachments.map((a) => a.id)}
              strategy={verticalListSortingStrategy}
            >
              <div>
                {attachments.map((att) => (
                  <SortableAttachmentItem
                    key={att.id}
                    item={att}
                    onRemove={removeAttachment}
                    onRename={renameAttachment}
                    uploadProgress={uploadProgress[att.id] ?? uploadProgress[att.name]}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        </div>
      )}

      <Dialog open={isCombineModalOpen} onOpenChange={setIsCombineModalOpen}>
        <DialogContent className="w-[95vw] sm:max-w-[800px]">
          <DialogHeader>
            <DialogTitle>Arrange PDF Pages</DialogTitle>
            <DialogDescription>Drag images to set page order.</DialogDescription>
          </DialogHeader>

          <div className="max-h-[70vh] overflow-y-auto px-1 py-3">
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleModalDragEnd}
            >
              <SortableContext
                items={modalImages.map((a) => a.id)}
                strategy={rectSortingStrategy}
              >
                <div className="grid grid-cols-1 gap-4 p-1 sm:grid-cols-2 md:grid-cols-3">
                  {modalImages.map((att) => (
                    <SortableImageItem key={att.id} item={att} />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          </div>

          <div className="flex justify-end gap-2 border-t pt-3">
            <Button
              variant="outline"
              onClick={() => setIsCombineModalOpen(false)}
              disabled={isCombining}
            >
              Cancel
            </Button>
            <Button onClick={confirmCombineImages} disabled={isCombining}>
              {isCombining ? "Converting..." : "Convert to PDF"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
