import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, House, Leaf, LoaderCircle, Volume2, WifiOff } from "lucide-react";
import { api, setCsrf, post, type User, ApiError } from "./api";

type Auth = {
  user: User | null;
  loading: boolean;
  loggedOut: boolean;
  error: string;
  refresh: () => Promise<void>;
  login: (u: User, csrf: string) => void;
  logout: () => Promise<void>;
};
const AuthContext = createContext<Auth>(null!);
export const useAuth = () => useContext(AuthContext);
export function AuthProvider({ children }: { children: ReactNode }) {
  const [loggedOut, setLoggedOut] = useState(false);
  const [user, setUser] = useState<User | null>(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  const authEpoch = useRef(0);
  const settled = useRef(false);
  const refresh = async () => {
    const epoch = ++authEpoch.current;
    if (!settled.current) setLoading(true);
    setError("");
    try {
      const d = await api<{ user: User | null; csrf_token: string }>("/auth/me");
      if (epoch !== authEpoch.current) return;
      settled.current = true;
      setUser(d.user);
      setCsrf(d.csrf_token);
    } catch (e) {
      if (epoch === authEpoch.current) setError((e as Error).message);
    } finally {
      if (epoch === authEpoch.current) setLoading(false);
    }
  };
  useEffect(() => {
    void refresh();
    const end = () => {
      ++authEpoch.current;
      settled.current = true;
      setLoading(false);
      setUser(null);
      setCsrf("");
    };
    window.addEventListener("rr-session-ended", end);
    return () => {
      ++authEpoch.current;
      window.removeEventListener("rr-session-ended", end);
    };
  }, []);
  const login = (u: User, csrf: string) => {
    ++authEpoch.current;
    settled.current = true;
    setLoading(false);
    setCsrf(csrf);
    setLoggedOut(false);
    setError("");
    setUser(u);
  };
  const logout = async () => {
    ++authEpoch.current;
    await post("/auth/logout");
    ++authEpoch.current;
    settled.current = true;
    setLoading(false);
    setError("");
    setLoggedOut(true);
    setCsrf("");
    setUser(null);
  };
  return (
    <AuthContext.Provider value={{ user, loading, loggedOut, error, refresh, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
export function Protected({ children }: { children: ReactNode }) {
  const a = useAuth(),
    l = useLocation();
  if (a.loading) return <Loading />;
  if (a.error) return <ErrorBox error={a.error} retry={() => void a.refresh()} />;
  return a.user ? <>{children}</> : <Navigate to="/entrar" state={{ from: l.pathname }} replace />;
}
export function Brand() {
  return (
    <Link to="/" className="brand" title="Rede Raiz, início">
      <span className="brand-mark">
        <Leaf size={26} />
      </span>
      <span>
        rede<span className="brand-light">raiz</span>
        <small>O que é nosso, floresce junto.</small>
      </span>
    </Link>
  );
}
export function Header({ title, back = "/catalogo" }: { title: string; back?: string }) {
  const n = useNavigate();
  return (
    <header className="screen-header">
      <button
        className="icon-button"
        onClick={() => (window.history.state?.idx > 0 ? n(-1) : n(back))}
        aria-label="Voltar"
      >
        <ArrowLeft />
      </button>
      <h1>{title}</h1>
      <Link className="icon-button" to="/catalogo" aria-label="Ir para o início">
        <House />
      </Link>
    </header>
  );
}
export function Loading() {
  return (
    <div className="loading" role="status">
      <LoaderCircle className="spin" /> Carregando…
    </div>
  );
}
export function ErrorBox({ error, retry }: { error: string; retry?: () => void }) {
  return (
    <div className="error-box" role="alert">
      <p>{error}</p>
      {retry && (
        <button className="text-button" onClick={retry}>
          Tentar novamente
        </button>
      )}
    </div>
  );
}
export function Empty({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  children?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <Leaf size={34} />
      <h2>{title}</h2>
      <p>{text}</p>
      {children}
    </div>
  );
}
export function useLoad<T>(path: string) {
  const [data, setData] = useState<T | null>(null),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(true),
    [version, setVersion] = useState(0);
  const retry = () => setVersion((v) => v + 1);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    api<T>(path)
      .then((d) => {
        if (active) setData(d);
      })
      .catch((e) => {
        if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [path, version]);
  return { data, error, loading, retry, setData };
}
export function Speak({ text }: { text: string }) {
  const [message, setMessage] = useState("");
  return (
    <>
      <button
        className="listen-button"
        onClick={() => {
          if (!("speechSynthesis" in window)) {
            setMessage("Leitura em voz alta indisponível neste aparelho.");
            return;
          }
          window.speechSynthesis.cancel();
          const utterance = new SpeechSynthesisUtterance(text);
          utterance.lang = "pt-BR";
          utterance.onerror = () => setMessage("Não foi possível ler neste aparelho.");
          window.speechSynthesis.speak(utterance);
          setMessage("Leitura iniciada.");
        }}
      >
        <Volume2 />
        Ouvir explicação
      </button>
      <span className="sr-only" role="status">
        {message}
      </span>
    </>
  );
}
export function RouteFocus() {
  const l = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
    const h = document.querySelector<HTMLElement>("main h1");
    if (h) {
      h.tabIndex = -1;
      h.focus({ preventScroll: true });
      document.title = `${h.textContent} · Rede Raiz`;
    }
    window.speechSynthesis?.cancel();
  }, [l.pathname]);
  return null;
}
export function Connection() {
  const [offline, setOffline] = useState(!navigator.onLine);
  useEffect(() => {
    const up = () => setOffline(false),
      down = () => setOffline(true);
    window.addEventListener("online", up);
    window.addEventListener("offline", down);
    return () => {
      window.removeEventListener("online", up);
      window.removeEventListener("offline", down);
    };
  }, []);
  return offline ? (
    <p className="offline" role="alert">
      <WifiOff />
      Você está sem conexão. Suas ações serão enviadas quando tentar novamente online.
    </p>
  ) : null;
}
export function Confirm({
  title,
  onConfirm,
  children,
}: {
  title: string;
  onConfirm: () => Promise<void>;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  return (
    <>
      <button
        type="button"
        className="danger-button"
        onClick={() => {
          setError("");
          ref.current?.showModal();
        }}
      >
        {title}
      </button>
      <dialog ref={ref} className="confirm-dialog">
        <h2>{title}?</h2>
        <p>{children}</p>
        {error && <ErrorBox error={error} />}
        <div className="two-actions">
          <button
            type="button"
            className="secondary-button"
            disabled={busy}
            onClick={() => ref.current?.close()}
          >
            Voltar
          </button>
          <button
            type="button"
            className="primary-button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await onConfirm();
                ref.current?.close();
              } catch (e) {
                setError((e as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? "Salvando…" : "Sim, confirmar"}
          </button>
        </div>
      </dialog>
    </>
  );
}
export { ApiError };
