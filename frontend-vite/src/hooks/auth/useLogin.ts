import type { AuthResponse } from "@/@types/auth";
import { errMsg, login } from "@/services/api";
import { useAuth } from "@/store/authStore";
import { useState } from "react";
import { useNavigate } from "react-router";

/** Wraps a login/signup request with pending + error state; on success stores the session and opens the dashboard. */
export function useAuthRequest<T>(request: (body: T) => Promise<AuthResponse>) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const setAuth = useAuth((s) => s.setAuth);
  const navigate = useNavigate();

  const submit = async (body: T) => {
    setPending(true);
    setError(null);
    try {
      const { user, token } = await request(body);
      setAuth(user, token);
      navigate("/dashboard");
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setPending(false);
    }
  };
  return { submit, pending, error };
}

export const useLogin = () => useAuthRequest(login);
