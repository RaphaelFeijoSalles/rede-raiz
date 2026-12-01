import { useState } from "react";
import { HashRouter, Link, NavLink, Route, Routes, useNavigate, useParams } from "react-router-dom";
import { House, MessageCircle, Plus, UserRound } from "lucide-react";
import {
  AuthProvider,
  Brand,
  Connection,
  ErrorBox,
  Protected,
  RouteFocus,
  useAuth,
} from "./shared";
import { AuthPage, Privacy, Profile, Welcome } from "./pages/Account";
import { Catalog, Community, MyProducts, ProductDetail, ProductForm } from "./pages/Catalog";
import { NegotiationDetail, Negotiations, Propose } from "./pages/Negotiations";
function ProductEditorRoute() {
  const { id } = useParams();
  return <ProductForm key={id || "new"} />;
}
function Shell() {
  const a = useAuth(),
    n = useNavigate(),
    [error, setError] = useState("");
  const items = [
    ["/catalogo", "Explorar", House],
    ["/anunciar", "Anunciar", Plus],
    ["/negociacoes", "Conversas", MessageCircle],
    ["/perfil", "Meu perfil", UserRound],
  ] as const;
  return (
    <div className="app-shell">
      <a
        className="skip-link"
        href="#main-content"
        onClick={(event) => {
          event.preventDefault();
          const target = document.getElementById("main-content");
          target?.focus();
          target?.scrollIntoView();
        }}
      >
        Pular para o conteúdo
      </a>
      <header className="site-header">
        <div>
          <Brand />
          <nav aria-label="Menu principal">
            {items.map(([url, label, Icon]) => (
              <NavLink key={url} to={url}>
                <Icon size={19} />
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="account-link">
            {a.user ? (
              <>
                <Link to="/perfil">Olá, {a.user.name.split(" ")[0]}</Link>
                <button
                  className="text-button"
                  onClick={async () => {
                    try {
                      await a.logout();
                      n("/entrar", { state: { loggedOut: true } });
                    } catch (e) {
                      setError((e as Error).message);
                    }
                  }}
                >
                  Sair
                </button>
              </>
            ) : (
              <Link to="/entrar">
                Entrar <UserRound size={18} />
              </Link>
            )}
          </div>
        </div>
      </header>
      <Connection />
      {error && <ErrorBox error={error} />}
      <div id="main-content" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Welcome />} />
          <Route path="/entrar" element={<AuthPage />} />
          <Route path="/cadastro" element={<AuthPage register />} />
          <Route path="/privacidade" element={<Privacy />} />
          <Route path="/catalogo" element={<Catalog />} />
          <Route path="/produtos/:id" element={<ProductDetail />} />
          <Route
            path="/produtos/:id/propor"
            element={
              <Protected>
                <Propose />
              </Protected>
            }
          />
          <Route
            path="/perfil"
            element={
              <Protected>
                <Profile />
              </Protected>
            }
          />
          <Route
            path="/meus-anuncios"
            element={
              <Protected>
                <MyProducts />
              </Protected>
            }
          />
          <Route
            path="/anunciar"
            element={
              <Protected>
                <ProductEditorRoute />
              </Protected>
            }
          />
          <Route
            path="/anuncios/:id/editar"
            element={
              <Protected>
                <ProductEditorRoute />
              </Protected>
            }
          />
          <Route
            path="/negociacoes"
            element={
              <Protected>
                <Negotiations />
              </Protected>
            }
          />
          <Route
            path="/negociacoes/:id"
            element={
              <Protected>
                <NegotiationDetail />
              </Protected>
            }
          />
          <Route path="/comunidade" element={<Community />} />
          <Route path="/comunidade/:id" element={<Community />} />
          <Route
            path="*"
            element={
              <main className="page not-found">
                <p className="eyebrow">404 · CAMINHO NÃO ENCONTRADO</p>
                <h1>Vamos voltar para a comunidade?</h1>
                <p>Esta página não existe ou o endereço mudou.</p>
                <Link className="primary-button fit" to="/catalogo">
                  Explorar produtos
                </Link>
              </main>
            }
          />
        </Routes>
      </div>
      <footer className="site-footer">
        <p>Rede Raiz · O que é nosso, floresce junto.</p>
        <Link to="/privacidade">Privacidade e segurança</Link>
        <span>Protótipo acadêmico · Entrega simulada</span>
      </footer>
      <nav className="bottom-nav" aria-label="Navegação mobile">
        {items.map(([url, label, Icon]) => (
          <NavLink key={url} to={url}>
            <Icon size={22} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
      <RouteFocus />
    </div>
  );
}
export default function App() {
  return (
    <HashRouter>
      <AuthProvider>
        <Shell />
      </AuthProvider>
    </HashRouter>
  );
}
