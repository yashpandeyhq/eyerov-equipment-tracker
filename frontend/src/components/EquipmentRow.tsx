import { useState, type KeyboardEvent } from "react";
import type { Equipment, EquipmentStatus, EquipmentUpdate } from "../types";

const STATUS_STYLES: Record<EquipmentStatus, string> = {
  AVAILABLE: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  DEPLOYED: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  MAINTENANCE: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  RETIRED: "bg-slate-500/15 text-slate-400 border-slate-500/30",
};

const STATUS_OPTIONS: EquipmentStatus[] = [
  "AVAILABLE",
  "DEPLOYED",
  "MAINTENANCE",
  "RETIRED",
];

interface EquipmentRowProps {
  item: Equipment;
  canEdit: boolean;
  onUpdate: (id: string, payload: EquipmentUpdate) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function EquipmentRow({
  item,
  canEdit,
  onUpdate,
  onDelete,
}: EquipmentRowProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draftName, setDraftName] = useState(item.name);
  const [draftType, setDraftType] = useState(item.type);
  const [busy, setBusy] = useState(false);

  const startEditing = () => {
    setDraftName(item.name);
    setDraftType(item.type);
    setIsEditing(true);
  };

  const handleSave = async () => {
    const trimmedName = draftName.trim();
    const trimmedType = draftType.trim();
    if (!trimmedName || !trimmedType) return;

    const payload: EquipmentUpdate = {};
    if (trimmedName !== item.name) payload.name = trimmedName;
    if (trimmedType !== item.type) payload.type = trimmedType;

    if (Object.keys(payload).length === 0) {
      setIsEditing(false);
      return;
    }

    setBusy(true);
    try {
      await onUpdate(item.id, payload);
      setIsEditing(false);
    } finally {
      setBusy(false);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      void handleSave();
    } else if (e.key === "Escape") {
      setIsEditing(false);
    }
  };

  const handleStatusChange = async (newStatus: EquipmentStatus) => {
    if (newStatus === item.status) return;
    setBusy(true);
    try {
      await onUpdate(item.id, { status: newStatus });
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    setBusy(true);
    try {
      await onDelete(item.id);
    } finally {
      setBusy(false);
    }
  };

  return (
    <tr className="border-t border-slate-800 hover:bg-slate-900/60 transition-colors">
      <td className="px-4 py-3 text-sm font-medium text-slate-100">
        {isEditing ? (
          <input
            type="text"
            value={draftName}
            onChange={(e) => setDraftName(e.target.value)}
            onKeyDown={handleKeyDown}
            autoFocus
            className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-sm text-slate-100 focus:outline-none focus:border-sky-500"
          />
        ) : (
          item.name
        )}
      </td>

      <td className="px-4 py-3 text-sm text-slate-300">
        {isEditing ? (
          <input
            type="text"
            value={draftType}
            onChange={(e) => setDraftType(e.target.value)}
            onKeyDown={handleKeyDown}
            className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-sm text-slate-100 focus:outline-none focus:border-sky-500"
          />
        ) : (
          item.type
        )}
      </td>

      <td className="px-4 py-3 text-sm">
        {canEdit ? (
          <select
            value={item.status}
            disabled={busy}
            onChange={(e) =>
              handleStatusChange(e.target.value as EquipmentStatus)
            }
            className={`border rounded-full px-3 py-1 text-xs font-semibold cursor-pointer focus:outline-none ${STATUS_STYLES[item.status]}`}
          >
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s} className="bg-slate-900 text-slate-100">
                {s}
              </option>
            ))}
          </select>
        ) : (
          <span
            className={`inline-block border rounded-full px-3 py-1 text-xs font-semibold ${STATUS_STYLES[item.status]}`}
          >
            {item.status}
          </span>
        )}
      </td>

      <td className="px-4 py-3 text-xs text-slate-400 whitespace-nowrap">
        {new Date(item.updated_at).toLocaleString()}
      </td>

      <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
        {!canEdit ? (
          <span className="text-xs text-slate-500">Read-only</span>
        ) : isEditing ? (
          <>
            <button
              onClick={handleSave}
              disabled={busy}
              className="text-xs font-medium bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 rounded-md cursor-pointer"
            >
              Save
            </button>
            <button
              onClick={() => setIsEditing(false)}
              disabled={busy}
              className="text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-md cursor-pointer"
            >
              Cancel
            </button>
          </>
        ) : (
          <>
            <button
              onClick={startEditing}
              disabled={busy}
              className="text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1.5 rounded-md cursor-pointer"
            >
              Edit
            </button>
            <button
              onClick={handleDelete}
              disabled={busy}
              className="text-xs font-medium bg-rose-600/20 hover:bg-rose-600/40 text-rose-300 px-3 py-1.5 rounded-md cursor-pointer"
            >
              Delete
            </button>
          </>
        )}
      </td>
    </tr>
  );
}