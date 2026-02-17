import React, { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { User, UserRole } from "@shared/api";

interface AuthContextType {
  user: User | null;
  login: (
    role: UserRole,
    name: string,
    email: string,
    password: string,
  ) => Promise<void>;
  signup: (
    role: UserRole,
    name: string,
    email: string,
    password: string,
  ) => Promise<void>;
  logout: () => Promise<void>;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const setUserFromSession = (session: any) => {
    const metadata = session.user?.user_metadata || {};
    setUser({
      id: session.user.id,
      name: metadata.name || session.user.email || "User",
      email: session.user.email || "",
      role: (metadata.role || "student") as UserRole,
      isGuest: false,
    });
  };

  // Optimistically set user from auth session metadata, then fetch
  // canonical profile in the background and patch if different.
  const loadProfile = async (session: any) => {
    try {
      setUserFromSession(session);

      const { data } = await supabase
        .from("profiles")
        .select("name, role")
        .eq("id", session.user.id)
        .single();

      if (data) {
        setUser((prev) => ({
          id: session.user.id,
          name: data.name || prev?.name || session.user.email || "User",
          email: session.user.email || "",
          role: (data.role || prev?.role || "student") as UserRole,
          isGuest: false,
        }));
      }
    } catch (err) {
      console.error("Error loading profile:", err);
    }
  };

  useEffect(() => {
    const init = async () => {
      if (!supabase) {
        console.error('Supabase client not initialized. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY environment variables.');
        setIsLoading(false);
        return;
      }

      try {
        const { data } = await supabase.auth.getSession();
        if (data.session) {
          // don't await background profile fetch — show UI quickly
          void loadProfile(data.session);
        }
      } catch (err) {
        console.error('Error initializing auth:', err);
      } finally {
        setIsLoading(false);
      }
    };

    init();

    if (!supabase) {
      return;
    }

    const { data: listener } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        try {
          if (session) {
            void loadProfile(session);
          } else {
            setUser(null);
          }
        } finally {
          setIsLoading(false);
        }
      },
    );

    return () => {
      try {
        listener?.subscription?.unsubscribe?.();
      } catch (err) {
        // ignore
      }
    };
  }, []);

  // ✅ LOGIN = AUTH ONLY
  const login = async (
    _role: UserRole,
    _name: string,
    email: string,
    password: string,
  ) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) throw error;
  };

  // ✅ SIGNUP = AUTH ONLY (PROFILE CREATED BY DB TRIGGER)
  const signup = async (
    role: UserRole,
    name: string,
    email: string,
    password: string,
  ) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { name, role },
      },
    });

    if (error) throw error;
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      if (supabase && supabase.auth && typeof supabase.auth.signOut === "function") {
        const { error } = await supabase.auth.signOut();
        if (error) console.error("Error signing out:", error);
      }
    } catch (err) {
      console.error("Logout error:", err);
    } finally {
      try {
        // best-effort clear of client-side auth cache
        if (typeof window !== "undefined") {
          // Remove common supabase localStorage keys if present
          try { localStorage.removeItem('sb:token'); } catch {};
          try { localStorage.removeItem('supabase.auth.token'); } catch {};
        }
      } catch {}
      setUser(null);
      setIsLoading(false);
    }
  };

  return (
    <AuthContext.Provider value={{ user, login, signup, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
};
