import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { clearSession, findAccount, loadSession, saveSession, type Account } from "@/lib/accounts";

interface SignInResult {
  ok: boolean;
  error?: string;
}

interface AuthContextValue {
  user: Account | null;
  loading: boolean;
  signIn: (email: string, password: string) => SignInResult;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  signIn: () => ({ ok: false, error: "Autentikasi belum siap." }),
  signOut: () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Account | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setUser(loadSession());
    setLoading(false);
  }, []);

  function signIn(email: string, password: string): SignInResult {
    const account = findAccount(email, password);
    if (!account) {
      return { ok: false, error: "Akun atau kata sandi salah." };
    }
    saveSession(account);
    setUser(account);
    return { ok: true };
  }

  function signOut() {
    clearSession();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
