"use client";

import { GraduationCap } from "@phosphor-icons/react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import FeedbackPdfList from "@/components/FeedbackPdfList";
import { sanitizeFeedbackHtml } from "@/lib/sanitize-html";
import { getRatingInfo } from "@/lib/utils";

interface FeedbackCardProps {
  submissionId: string;
  grade: string | null;
  feedback: string | null;
}

export function FeedbackCard({ submissionId, grade, feedback }: FeedbackCardProps) {
  if (!grade && !feedback) return null;

  const rating = getRatingInfo(grade);

  return (
    <Card className="border-t-4 border-t-primary shadow-sm">
      <CardHeader className="border-b bg-primary/5 pb-4">
        <div className="flex items-center justify-between gap-3">
          <CardTitle className="flex items-center gap-2 font-heading text-lg text-foreground">
            <GraduationCap className="h-5 w-5 text-primary" weight="duotone" />
            Teacher&apos;s Feedback
          </CardTitle>
          {grade && (
            <div className="flex flex-col items-end gap-1">
              <Badge className="bg-primary px-3 py-1 text-sm text-primary-foreground hover:bg-primary/90">
                Score: {grade} / 100
              </Badge>
              {rating && <Badge className={rating.color}>{rating.label}</Badge>}
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent className="pt-5">
        {feedback ? (
          <div
            className="prose prose-sm dark:prose-invert max-w-none text-foreground prose-p:leading-relaxed"
            dangerouslySetInnerHTML={{ __html: sanitizeFeedbackHtml(feedback) }}
          />
        ) : (
          <p className="italic text-muted-foreground">No written feedback provided.</p>
        )}
        <FeedbackPdfList key={submissionId} submissionId={submissionId} />
      </CardContent>
    </Card>
  );
}
