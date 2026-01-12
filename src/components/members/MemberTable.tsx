"use client";

import React from "react";
import type { Member } from "@/lib/hooks/useMembers";

type Props = {
  members: Member[];
  onEdit: (m: Member) => void;
  onDelete: (id: string) => Promise<void> | void;
  onCheckIn: (id: string) => Promise<void> | void;
  onCheckOut: (id: string) => Promise<void> | void;
};

export default function MemberTable({
  members,
  onEdit,
  onDelete,
  onCheckIn,
  onCheckOut,
}: Props): JSX.Element {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-4 py-2 text-left text-sm font-medium text-gray-500">
              Name
            </th>
            <th className="px-4 py-2 text-left text-sm font-medium text-gray-500">
              Plan
            </th>
            <th className="px-4 py-2 text-left text-sm font-medium text-gray-500">
              Status
            </th>
            <th className="px-4 py-2 text-right text-sm font-medium text-gray-500">
              Actions
            </th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {members.map((m) => {
            const mm: any = m;
            const status =
              typeof mm.active === "boolean"
                ? mm.active
                  ? "Active"
                  : "Archived"
                : typeof mm.isActive === "boolean"
                  ? mm.isActive
                    ? "Active"
                    : "Archived"
                  : typeof mm.archived === "boolean"
                    ? mm.archived
                      ? "Archived"
                      : "Active"
                    : "Unknown";

            return (
              <tr key={m.id}>
                <td className="px-4 py-3 text-sm text-gray-700">{m.name}</td>
                <td className="px-4 py-3 text-sm text-gray-700">{m.plan}</td>
                <td className="px-4 py-3 text-sm text-gray-700">{status}</td>
                <td className="px-4 py-3 text-sm text-right space-x-2">
                  <button
                    className="text-blue-600 hover:underline"
                    onClick={() => onEdit(m)}
                  >
                    Edit
                  </button>
                  <button
                    className="text-red-600 hover:underline"
                    onClick={() => onDelete(m.id)}
                  >
                    Archive
                  </button>
                  <button
                    className="text-green-600 hover:underline"
                    onClick={() => onCheckIn(m.id)}
                  >
                    Check In
                  </button>
                  <button
                    className="text-yellow-600 hover:underline"
                    onClick={() => onCheckOut(m.id)}
                  >
                    Check Out
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
