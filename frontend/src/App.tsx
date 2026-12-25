import { useCallback, useEffect, useState } from "react";
import {
  createEquipment,
  deleteEquipment,
  fetchCurrentUser,
  fetchEquipment,
  getStoredToken,
  setStoredToken,
  updateEquipment,
} from "./api";
import { AddEquipmentForm } from "./components/AddEquipmentForm";
import { AuthModal } from "./components/AuthModal";
import { EquipmentRow } from "./components/EquipmentRow";
import { useEquipmentSocket } from "./hooks/useEquipmentSocket";
import type {
  ConnectionState,
  Equipment,
  EquipmentCreate,
  EquipmentStatus,
  EquipmentUpdate,
  EquipmentWsEvent,
  User,
} from "./types";

const STATUS_LIST: EquipmentStatus[] = [
  "AVAILABLE",
  "DEPLOYED",
  "MAINTENANCE",
  "RETIRED",
];

const BADGE_STYLES: Record<
  ConnectionState,
  { dot: string; text: string; label: string }
> = {
  connected: {
    dot: "bg-emerald-400 animate-pulse",
    text: "text-emerald-300 border-emerald-500/30 bg-emerald-500/10",
    label: "Live",
  },
  connecting: {
    dot: "bg-amber-400",
    text: "text-amber-300 border-amber-500/30 bg-amber-500/10",
    label: "Reconnecting...",
  },
  disconnected: {
    dot: "bg-rose-500",
    text: "text-rose-300 border-rose-500/30 bg-rose-500/10",
    label: "Offline",
  },
};

export default function App() {
  const [items, setItems] = useState<Equipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);

  // Restore session if a valid token is already in localStorage
  useEffect(() => {
    if (!getStoredToken()) return;
    fetchCurrentUser()
      .then(setUser)
      .catch(() => setStoredToken(null));
  }, []);

  const syncFromServer = useCallback(async () => {
    try {
      const data = await fetchEquipment();
      setItems(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load equipment");
    } finally {
      setLoading(false);
    }
  }, []);

  const handleWsEvent = useCallback((event: EquipmentWsEvent) => {
    setItems((prev) => {
      switch (event.type) {
        case "equipment.created":
          return prev.some((item) => item.id === event.data.id)
            ? prev
            : [event.data, ...prev];
        case "equipment.updated":
          return prev.map((item) =>
            item.id === event.data.id ? event.data : item
          );
        case "equipment.deleted":
          return prev.filter((item) => item.id !== event.data.id);
      }
    });
  }, []);

  const connectionState = useEquipmentSocket({
    onOpen: syncFromServer,
    onEvent: handleWsEvent,
  });

  const handleLogout = () => {
    setStoredToken(null);
    setUser(null);
  };

  const handleAdd = async (payload: EquipmentCreate) => {
    try {
      setError(null);
      await createEquipment(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add equipment");
    }
  };

  const handleUpdate = async (id: string, payload: EquipmentUpdate) => {
    try {
      setError(null);
      await updateEquipment(id, payload);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update equipment"
      );
    }
  };

  const handleDelete = async (id: string) => {
    try {
      setError(null);
      await deleteEquipment(id);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete equipment"
      );
    }
  };

  const badge = BADGE_STYLES[connectionState];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="max-w-5xl mx-auto px-4 py-8">
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              EyeROV Equipment Tracker
            </h1>
            <p className="text-sm text-slate-400">
              Real-time inventory synced across all open sessions
            </p>
          </div>

          <div className="flex items-center gap-3 self-start sm:self-auto">
            <div
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-medium ${badge.text}`}
            >
              <span className={`w-2 h-2 rounded-full ${badge.dot}`} />
              {badge.label}
            </div>

            {user ? (
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400 hidden md:inline">
                  {user.email}
                </span>
                <button
                  onClick={handleLogout}
                  className="text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1.5 rounded-lg cursor-pointer"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowAuthModal(true)}
                className="text-xs font-medium bg-sky-600 hover:bg-sky-500 text-white px-3.5 py-1.5 rounded-lg cursor-pointer"
              >
                Sign In
              </button>
            )}
          </div>
        </header>

        {error && (
          <div className="mb-4 bg-rose-500/15 border border-rose-500/40 text-rose-200 text-sm px-4 py-3 rounded-lg flex items-center justify-between">
            <span>{error}</span>
            <button
              onClick={() => setError(null)}
              className="text-rose-300 hover:text-white text-xs font-semibold cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          {STATUS_LIST.map((status) => (
            <div
              key={status}
              className="bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 flex items-center justify-between"
            >
              <span className="text-xs font-medium text-slate-400">
                {status}
              </span>
              <span className="text-lg font-bold text-slate-100">
                {items.filter((i) => i.status === status).length}
              </span>
            </div>
          ))}
        </div>

        {user ? (
          <AddEquipmentForm onAdd={handleAdd} />
        ) : (
          <div className="bg-slate-900/70 border border-slate-800 rounded-xl px-4 py-3 mb-6 flex items-center justify-between text-sm text-slate-400">
            <span>Viewing live board in read-only mode. Sign in to add or edit equipment.</span>
            <button
              onClick={() => setShowAuthModal(true)}
              className="text-sky-400 hover:text-sky-300 font-medium text-xs cursor-pointer"
            >
              Sign In →
            </button>
          </div>
        )}

        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-900/90 text-xs uppercase tracking-wider text-slate-400">
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Last Updated</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-8 text-center text-sm text-slate-400"
                    >
                      Loading equipment...
                    </td>
                  </tr>
                ) : items.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-8 text-center text-sm text-slate-500"
                    >
                      No equipment yet.
                    </td>
                  </tr>
                ) : (
                  items.map((item) => (
                    <EquipmentRow
                      key={item.id}
                      item={item}
                      canEdit={Boolean(user)}
                      onUpdate={handleUpdate}
                      onDelete={handleDelete}
                    />
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {showAuthModal && (
        <AuthModal
          onSuccess={setUser}
          onClose={() => setShowAuthModal(false)}
        />
      )}
    </div>
  );
}