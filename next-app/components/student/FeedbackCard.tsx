"use client";

import { GraduationCap } from "lucide-react";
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
    <Card className="border-t-4 border-t-blue-500 shadow-md">
      <CardHeader className="bg-blue-50/50 pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center text-blue-900">
            <GraduationCap className="w-5 h-5 mr-2 text-blue-600" />
            Teacher&apos;s Feedback
          </CardTitle>
          {grade && (
            <div className="flex flex-col items-end gap-1">
              <Badge className="bg-blue-600 hover:bg-blue-700 text-sm px-3 py-1">
                Score: {grade} / 100
              </Badge>
              {rating && <Badge className={rating.color}>{rating.label}</Badge>}
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent className="pt-6">
        {feedback ? (
          <div
            className="prose prose-sm max-w-none text-slate-700 prose-p:leading-relaxed"
            dangerouslySetInnerHTML={{ __html: sanitizeFeedbackHtml(feedback) }}
          />
        ) : (
          <p className="text-muted-foreground italic">No written feedback provided.</p>
        )}
        <FeedbackPdfList key={submissionId} submissionId={submissionId} />
      </CardContent>
    </Card>
  );
}
