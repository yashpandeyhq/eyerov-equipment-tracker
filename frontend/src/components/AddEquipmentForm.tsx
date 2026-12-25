import { useState, type FormEvent } from "react";
import type { EquipmentCreate, EquipmentStatus } from "../types";

const STATUS_OPTIONS: EquipmentStatus[] = [
  "AVAILABLE",
  "DEPLOYED",
  "MAINTENANCE",
  "RETIRED",
];

interface AddEquipmentFormProps {
  onAdd: (payload: EquipmentCreate) => Promise<void>;
}

export function AddEquipmentForm({ onAdd }: AddEquipmentFormProps) {
  const [name, setName] = useState("");
  const [type, setType] = useState("");
  const [status, setStatus] = useState<EquipmentStatus>("AVAILABLE");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !type.trim()) return;

    setSubmitting(true);
    try {
      await onAdd({ name: name.trim(), type: type.trim(), status });
      setName("");
      setType("");
      setStatus("AVAILABLE");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-slate-900 border border-slate-800 rounded-xl p-4 mb-6 flex flex-col sm:flex-row gap-3"
    >
      <input
        type="text"
        placeholder="Equipment name (e.g. Thruster A)"
        value={name}
        onChange={(e) => setName(e.target.value)}
        required
        className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-500"
      />
      <input
        type="text"
        placeholder="Type (e.g. Thruster, Sonar)"
        value={type}
        onChange={(e) => setType(e.target.value)}
        required
        className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-500"
      />
      <select
        value={status}
        onChange={(e) => setStatus(e.target.value as EquipmentStatus)}
        className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-sky-500"
      >
        {STATUS_OPTIONS.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
      <button
        type="submit"
        disabled={submitting}
        className="bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white font-medium text-sm px-5 py-2 rounded-lg transition-colors cursor-pointer"
      >
        {submitting ? "Adding..." : "Add Equipment"}
      </button>
    </form>
  );
}