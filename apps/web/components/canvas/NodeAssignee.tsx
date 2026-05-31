"use client";

interface NodeAssigneeProps {
  data: {
    assigneeAvatarUrl?: string;
    assigneeName?: string;
    [key: string]: unknown;
  };
}

export function NodeAssignee({ data }: NodeAssigneeProps) {
  if (!data.assigneeAvatarUrl) return null;

  return (
    <div className="absolute -bottom-2 -left-2 z-10" title={data.assigneeName as string ?? "Assigned"}>
      <img
        src={data.assigneeAvatarUrl as string}
        alt={data.assigneeName as string ?? "Assignee"}
        className="w-6 h-6 rounded-full border-2 border-[#1a1a24] object-cover"
      />
    </div>
  );
}
