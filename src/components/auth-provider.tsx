import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";

import { supabase } from "@/integrations/supabase/client";
import type { Role } from "@/lib/learning-rules";

interface SignInResult {
  ok: boolean;
  error?: string;
}

interface AuthProfile {
  full_name: string;
  class_name: string;
}

interface AuthContextValue {
  user: User | null;
  role: Role | null;
  profile: AuthProfile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<SignInResult>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  role: null,
  profile: null,
  loading: true,
  signIn: async () => ({ ok: false, error: "Autentikasi belum siap." }),
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<Role | null>(null);
  const [profile, setProfile] = useState<AuthProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const loadExtra = async (userId: string) => {
      const [roleResult, profileResult] = await Promise.all([
        supabase.from("user_roles").select("role").eq("user_id", userId).maybeSingle(),
        supabase.from("profiles").select("full_name, class_name").eq("id", userId).maybeSingle(),
      ]);
      if (!active) return;
      setRole((roleResult.data?.role as Role) ?? null);
      setProfile(profileResult.data ?? null);
    };

    const applySession = (sessionUser: User | null) => {
      if (!active) return;
      setUser(sessionUser);
      if (!sessionUser) {
        setRole(null);
        setProfile(null);
        setLoading(false);
        return;
      }
      setLoading(true);
      void loadExtra(sessionUser.id).finally(() => {
        if (active) setLoading(false);
      });
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      applySession(session?.user ?? null);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  async function signIn(email: string, password: string): Promise<SignInResult> {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  }

  async function signOut() {
    await supabase.auth.signOut();
    setUser(null);
    setRole(null);
    setProfile(null);
  }

  return (
    <AuthContext.Provider value={{ user, role, profile, loading, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
