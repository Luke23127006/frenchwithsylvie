import { ArrowRight, FileText } from "@phosphor-icons/react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function MockAssignmentCard({ onClick }: { onClick?: () => void }) {
  return (
    <Card
      className="relative flex cursor-pointer flex-col border-t-4 border-t-brand-coral transition-all hover:-translate-y-0.5 hover:border-primary/60 hover:shadow-md"
      data-testid="mock-assignment-card"
      onClick={onClick}
    >
      <div className="absolute right-0 top-0 z-10 rounded-bl-lg bg-brand-coral-soft px-3 py-1 text-xs font-bold text-brand-coral-ink">
        Tutorial
      </div>
      <CardHeader>
        <div className="flex items-start justify-between pr-16">
          <CardTitle className="flex items-center gap-2 font-heading text-lg">
            <FileText className="h-5 w-5 text-primary" weight="duotone" />
            Mission 0: Getting Started
          </CardTitle>
        </div>
        <CardDescription>Posted on {new Date().toLocaleDateString()}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-1 items-end">
        <Button variant="default" className="mt-4 w-full">
          Start Assignment <ArrowRight className="ml-2 h-4 w-4" weight="bold" />
        </Button>
      </CardContent>
    </Card>
  );
}
