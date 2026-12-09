import React from "react";
import { BugFoundDialog } from "@/components/BugFoundDialog"

export default function FooterInfo() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm text-zinc-500">
      <small>© {new Date().getFullYear()} quickurl · v0.0.12</small>
      <BugFoundDialog />
    </div>
  );
}
