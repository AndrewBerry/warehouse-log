import { create } from "zustand";
import { immer } from "zustand/middleware/immer";
import { createJSONStorage, persist } from "zustand/middleware";
import type { StateStorage } from "zustand/middleware";
import { seededColor } from "../../shared/seededColor";
import {
  validateBoxWeight,
  validateSessionName,
  normalizeBoxWeight,
  systemClock,
  type ActionResult,
  type Session,
  type Box,
} from "./session-domain";

type StoreState = {
  sessions: Session[];
};

type StoreActions = {
  createSession: (name: string) => ActionResult;
  endSession: (sessionId: string) => ActionResult;
  createBox: (sessionId: string, weightKg: number) => ActionResult;
  removeBox: (sessionId: string, boxId: string) => ActionResult;
  updateBoxWeight: (sessionId: string, boxId: string, weightKg: number) => ActionResult;
};

type PersistedSession = Omit<Session, "sessionId" | "color" | "boxes"> & {
  boxes: Array<Omit<Box, "boxId">>;
};

export const getSessionById = (
  state: StoreState,
  sessionId: string,
): Session | undefined =>
  state.sessions.find((session) => session.sessionId === sessionId);

export const getSessionIds = (state: StoreState): string[] =>
  state.sessions.map((session) => session.sessionId);

const isPersistedSessions = (
  obj: unknown,
): obj is { sessions: PersistedSession[] } => {
  if (typeof obj !== "object" || obj === null || Array.isArray(obj)) {
    return false;
  }

  const storeRecord = obj as Record<string, unknown>;
  const sessions = storeRecord.sessions;

  if (!Array.isArray(sessions)) {
    return false;
  }

  return sessions.every((session) => {
    if (
      typeof session !== "object" ||
      session === null ||
      Array.isArray(session)
    ) {
      return false;
    }

    const sessionRecord = session as Record<string, unknown>;

    return (
      typeof sessionRecord.name === "string" &&
      sessionRecord.name.trim().length > 0 &&
      typeof sessionRecord.startedAt === "number" &&
      Number.isFinite(sessionRecord.startedAt) &&
      Array.isArray(sessionRecord.boxes) &&
      sessionRecord.boxes.every((box) => {
        if (typeof box !== "object" || box === null || Array.isArray(box)) {
          return false;
        }

        const boxRecord = box as Record<string, unknown>;

        return (
          typeof boxRecord.weightKg === "number" &&
          Number.isFinite(boxRecord.weightKg) &&
          boxRecord.weightKg > 0 &&
          typeof boxRecord.loggedAt === "number" &&
          Number.isFinite(boxRecord.loggedAt)
        );
      })
    );
  });
};

const safeStorage: StateStorage = {
  getItem: (name) => {
    try {
      return window.localStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem: (name, value) => {
    try {
      window.localStorage.setItem(name, value);
    } catch {
      // Storage can be unavailable or full. Keep the in-memory store usable.
    }
  },
  removeItem: (name) => {
    try {
      window.localStorage.removeItem(name);
    } catch {
      // Storage can be unavailable. The in-memory store can still be used.
    }
  },
};

export const useSessionsStore = create<StoreState & StoreActions>()(
  persist(
    immer((set, get) => ({
      sessions: [],
      createSession: (name) => {
        try {
          validateSessionName(name);
        } catch {
          return { ok: false, error: "INVALID_NAME" };
        }

        const trimmedName = name.trim();
        set((state) => {
          state.sessions.push({
            sessionId: crypto.randomUUID(),
            startedAt: systemClock(),
            name: trimmedName,
            color: seededColor(trimmedName),
            boxes: [],
          });
        });
        return { ok: true };
      },
      endSession: (sessionId) => {
        if (!get().sessions.some((session) => session.sessionId === sessionId)) {
          return { ok: false, error: "SESSION_NOT_FOUND" };
        }

        set((state) => {
          state.sessions = state.sessions.filter(
            (search) => search.sessionId !== sessionId,
          );
        });
        return { ok: true };
      },
      createBox: (sessionId, weightKg) => {
        try {
          validateBoxWeight(weightKg);
        } catch {
          return { ok: false, error: "INVALID_WEIGHT" };
        }

        if (!get().sessions.some((session) => session.sessionId === sessionId)) {
          return { ok: false, error: "SESSION_NOT_FOUND" };
        }

        set((state) => {
          const session = state.sessions.find(
            (search) => search.sessionId === sessionId,
          );
          if (session == null) {
            return;
          }

          session.boxes.push({
            boxId: crypto.randomUUID(),
            loggedAt: systemClock(),
            weightKg: normalizeBoxWeight(weightKg),
          });
        });
        return { ok: true };
      },
      removeBox: (sessionId, boxId) => {
        const session = get().sessions.find(
          (search) => search.sessionId === sessionId,
        );
        if (session == null) {
          return { ok: false, error: "SESSION_NOT_FOUND" };
        }
        if (!session.boxes.some((box) => box.boxId === boxId)) {
          return { ok: false, error: "BOX_NOT_FOUND" };
        }

        set((state) => {
          const session = state.sessions.find(
            (search) => search.sessionId === sessionId,
          );
          if (session == null) {
            return;
          }

          session.boxes = session.boxes.filter(
            (search) => search.boxId !== boxId,
          );
        });
        return { ok: true };
      },
      updateBoxWeight: (sessionId, boxId, weightKg) => {
        try {
          validateBoxWeight(weightKg);
        } catch {
          return { ok: false, error: "INVALID_WEIGHT" };
        }

        const session = get().sessions.find(
          (search) => search.sessionId === sessionId,
        );
        if (session == null) {
          return { ok: false, error: "SESSION_NOT_FOUND" };
        }
        if (!session.boxes.some((box) => box.boxId === boxId)) {
          return { ok: false, error: "BOX_NOT_FOUND" };
        }

        set((state) => {
          const session = state.sessions.find(
            (search) => search.sessionId === sessionId,
          );
          if (session == null) {
            return;
          }

          const box = session.boxes.find((search) => search.boxId === boxId);
          if (box == null) {
            return;
          }

          box.weightKg = normalizeBoxWeight(weightKg);
        });
        return { ok: true };
      },
    })),
    {
      name: "WH_SESSIONS",
      storage: createJSONStorage(() => safeStorage),
      partialize: (state) => ({
        sessions: state.sessions.map(({ name, startedAt, boxes }) => ({
          name,
          startedAt,
          boxes: boxes.map(({ weightKg, loggedAt }) => ({
            weightKg,
            loggedAt,
          })),
        })),
      }),
      merge: (persisted, initial) => {
        if (!isPersistedSessions(persisted)) {
          console.warn("Ignoring invalid persisted warehouse session data");
          try {
            const rawValue = safeStorage.getItem("WH_SESSIONS");
            if (typeof rawValue === "string") {
              window.localStorage.setItem("WH_SESSIONS.backup", rawValue);
            }
          } catch {
            // A backup is best-effort if browser storage is unavailable.
          }
          return initial;
        }

        return {
          ...initial,
          sessions: persisted.sessions.map((session) => ({
            ...session,
            name: session.name.trim(),
            sessionId: crypto.randomUUID(),
            color: seededColor(session.name),
            boxes: session.boxes.map((box) => ({
              ...box,
              boxId: crypto.randomUUID(),
            })),
          })),
        };
      },
    },
  ),
);
