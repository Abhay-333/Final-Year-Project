import { useEffect, useState } from "react";
import { apiFetch } from "../lib/api";
import { useAuth } from "../hooks/useAuth";
import { SessionContext } from "./sessionContext";

export function SessionProvider({ children }) {
  const { user } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    let ignore = false;

    async function loadSessions() {
      if (!user || user.role !== "user") {
        setSessions([]);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);

      try {
        const data = await apiFetch("/sessions");
        if (!ignore) {
          setSessions(data.sessions);
        }
      } catch {
        if (!ignore) {
          setSessions([]);
        }
      } finally {
        if (!ignore) {
          setIsLoading(false);
        }
      }
    }

    loadSessions();

    return () => {
      ignore = true;
    };
  }, [user]);

  async function refreshSessions() {
    if (!user || user.role !== "user") {
      setSessions([]);
      return;
    }

    const data = await apiFetch("/sessions");
    setSessions(data.sessions);
  }

  async function addSession(payload) {
    const data = await apiFetch("/sessions", {
      method: "POST",
      body: payload,
    });
    setSessions((current) =>
      [...current, data.session].sort(
        (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
      ),
    );
    return data.session;
  }

  async function updateSession(id, payload) {
    const data = await apiFetch(`/sessions/${id}`, {
      method: "PUT",
      body: payload,
    });
    setSessions((current) =>
      current
        .map((session) => (session._id === id ? data.session : session))
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()),
    );
    return data.session;
  }

  async function deleteSession(id) {
    await apiFetch(`/sessions/${id}`, { method: "DELETE" });
    setSessions((current) => current.filter((session) => session._id !== id));
  }

  async function toggleSessionCompletion(id, completed) {
    const data = await apiFetch(`/sessions/${id}/completion`, {
      method: "PATCH",
      body: { completed },
    });

    setSessions((current) =>
      current.map((session) => (session._id === id ? data.session : session)),
    );

    return data.session;
  }

  async function trackSessionProgress(id, minutes) {
    const data = await apiFetch(`/sessions/${id}/progress`, {
      method: "PATCH",
      body: { minutes },
    });

    setSessions((current) =>
      current.map((session) => (session._id === id ? data.session : session)),
    );

    return data.session;
  }

  return (
    <SessionContext.Provider
      value={{
        sessions,
        isLoading,
        refreshSessions,
        addSession,
        updateSession,
        deleteSession,
        toggleSessionCompletion,
        trackSessionProgress,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}
