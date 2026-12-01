import { assetUrl } from "../api";
import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, Handshake, Leaf, LogOut, ShieldCheck, Sprout } from "lucide-react";
import { api, post, type User } from "../api";
import { Brand, Header, ErrorBox, Speak, useAuth } from "../shared";

export function Welcome() {
  return (
    <main className="welcome">
      <Brand />
      <div className="hero-photo">
        <img src={assetUrl("/products/comunidade.jpg")} alt="Agricultura e vida em comunidade" />
        <span>
          <Sprout /> Cultivando uma comunidade mais forte
        </span>
      </div>
      <div className="welcome-copy">
        <p className="eyebrow">DA NOSSA TERRA. PARA NOSSA GENTE.</p>
        <h1>
          O que você tem
          <br />
          pode fazer <em>o bem.</em>
        </h1>
        <p>Troque, empreste, doe ou venda. Encontre o que precisa com pessoas da sua comunidade.</p>
      </div>
      <div className="actions">
        <Link className="primary-button" to="/catalogo">
          Explorar a comunidade <ArrowRight />
        </Link>
        <Link className="secondary-button" to="/cadastro">
          Quero fazer parte
        </Link>
        <Speak text="Bem-vinda à Rede Raiz. Você pode trocar alimentos por sementes, emprestar ferramentas, doar ou comprar. Explore a comunidade. Para anunciar ou conversar, crie sua conta." />
        <p className="safe-note">
          <ShieldCheck size={17} /> Sem pagamentos pelo aplicativo.
        </p>
      </div>
      <section className="welcome-examples">
        <div>
          <Handshake />
          <h2>Troque saberes e recursos</h2>
          <p>Feijão por sementes de milho. Cada pessoa tem algo a oferecer.</p>
        </div>
        <div>
          <Leaf />
          <h2>Cuide da comunidade</h2>
          <p>Conheça o anunciante, combine em local público e confirme a entrega.</p>
        </div>
      </section>
    </main>
  );
}
export function AuthPage({ register = false }: { register?: boolean }) {
  const a = useAuth(),
    n = useNavigate(),
    l = useLocation(),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const f = new FormData(e.currentTarget);
    try {
      const d = await post<{ user: User; csrf_token: string }>(
        register ? "/auth/register" : "/auth/login",
        register
          ? {
              name: f.get("name"),
              phone: String(f.get("phone")).replace(/\D/g, ""),
              password: f.get("password"),
              location: f.get("location") || "Região de Londrina",
              consent: f.get("consent") === "on",
            }
          : { phone: String(f.get("phone")).replace(/\D/g, ""), password: f.get("password") },
      );
      a.login(d.user, d.csrf_token);
      n(l.state?.from || "/catalogo", { replace: true });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="page narrow">
      <Header title={register ? "Criar minha conta" : "Entrar na Rede Raiz"} back="/" />
      <p className="success" role="status">
        {l.state?.loggedOut || a.loggedOut
          ? "Você saiu da sua conta. Sua sessão foi encerrada."
          : ""}
      </p>
      <p className="form-help">
        {register
          ? "Faça parte. Precisamos apenas do básico para começar."
          : "Que bom ter você de volta. Entre para anunciar e negociar."}
      </p>
      <form className="form-card" onSubmit={submit}>
        {register && (
          <label>
            Seu nome
            <input
              name="name"
              autoComplete="name"
              required
              minLength={2}
              maxLength={80}
              placeholder="Como você quer ser chamado?"
            />
          </label>
        )}
        <label>
          Celular com DDD
          <input
            name="phone"
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            required
            minLength={10}
            maxLength={20}
            placeholder="43 99999-0000"
          />
        </label>
        <label>
          {register ? "Crie uma senha" : "Senha"}
          <input
            name="password"
            type="password"
            required
            minLength={register ? 8 : 1}
            maxLength={128}
            autoComplete={register ? "new-password" : "current-password"}
          />
          {register && (
            <small>Use pelo menos 8 caracteres. Não use sua senha pessoal durante o teste.</small>
          )}
        </label>
        {register && (
          <>
            <label>
              Comunidade ou região
              <input name="location" required maxLength={100} defaultValue="Região de Londrina" />
            </label>
            <label className="check-label">
              <input name="consent" type="checkbox" required />
              Concordo com o uso dos meus dados para conta e negociações. Meu telefone não será
              público.
            </label>
            <Link to="/privacidade">Como cuidamos dos seus dados</Link>
          </>
        )}
        {error && <ErrorBox error={error} />}
        <button className="primary-button" disabled={busy}>
          {busy ? "Aguarde…" : register ? "Cadastrar e entrar" : "Entrar na Rede Raiz"}
        </button>
        <p>
          {register ? "Já faz parte?" : "Ainda não tem uma conta?"}{" "}
          <Link to={register ? "/entrar" : "/cadastro"}>{register ? "Entrar" : "Criar conta"}</Link>
        </p>
      </form>
      {import.meta.env.DEV && (
        <details className="demo-box">
          <summary>Contas de demonstração (ambiente local)</summary>
          <p>Dona Ana · 43999990001 · AnaDemo123!</p>
          <p>Maria · 43999990002 · MariaDemo123!</p>
          <p>Disponíveis após executar o seed. Use somente dados fictícios.</p>
        </details>
      )}
    </main>
  );
}
export function Profile() {
  const a = useAuth(),
    n = useNavigate(),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false);
  async function save(e: FormEvent<HTMLFormElement>, password = false) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    const f = new FormData(e.currentTarget);
    try {
      if (password)
        await post("/auth/password", {
          current_password: f.get("current"),
          new_password: f.get("new"),
        });
      else {
        await api("/auth/profile", {
          method: "PATCH",
          body: JSON.stringify({ name: f.get("name"), location: f.get("location") }),
        });
        await a.refresh();
      }
      setNotice(password ? "Senha atualizada." : "Dados atualizados.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="page narrow">
      <Header title="Meu perfil" />
      <section className="profile-card">
        <div className="profile-big-avatar">{a.user?.name[0]}</div>
        <h2>{a.user?.name}</h2>
        <p>{a.user?.location}</p>
        <p>Celular privado: {a.user?.phone}</p>
      </section>
      <div className="quick-links">
        <Link to="/meus-anuncios">Meus anúncios</Link>
        <Link to="/negociacoes">Minhas negociações</Link>
      </div>
      {error && <ErrorBox error={error} />}
      <p role="status" className="success">
        {notice}
      </p>
      <form className="form-card" onSubmit={(e) => void save(e)}>
        <h2>Atualizar meus dados</h2>
        <label>
          Nome
          <input name="name" required minLength={2} maxLength={80} defaultValue={a.user?.name} />
        </label>
        <label>
          Comunidade
          <input name="location" required maxLength={100} defaultValue={a.user?.location} />
        </label>
        <button className="primary-button" disabled={busy}>
          Salvar dados
        </button>
      </form>
      <form className="form-card" onSubmit={(e) => void save(e, true)}>
        <h2>Atualizar senha</h2>
        <label>
          Senha atual
          <input name="current" type="password" autoComplete="current-password" required />
        </label>
        <label>
          Nova senha
          <input
            name="new"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            maxLength={128}
          />
        </label>
        <button className="secondary-button" disabled={busy}>
          Salvar nova senha
        </button>
      </form>
      <button
        className="logout-button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          try {
            await a.logout();
            n("/entrar", { state: { loggedOut: true }, replace: true });
          } catch (e) {
            setError((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <LogOut />
        Sair da minha conta
      </button>
    </main>
  );
}
export function Privacy() {
  return (
    <main className="page narrow">
      <Header title="Seus dados e sua segurança" back="/" />
      <article className="form-card">
        <h2>O básico para participar</h2>
        <p>
          Nome, telefone e senha permitem criar sua conta. O nome e a comunidade aproximada aparecem
          nos anúncios. O telefone fica privado. A senha é protegida por hash no servidor.
        </p>
        <h2>Conversas privadas</h2>
        <p>
          Somente as duas pessoas envolvidas podem ver a negociação e suas mensagens. Evite enviar
          documentos, senhas, endereços completos ou dados bancários.
        </p>
        <h2>Encontros com cuidado</h2>
        <p>
          Prefira um local público durante o dia. Confira o produto antes de entregar o seu. Não há
          pagamento ou garantia de entrega pelo aplicativo.
        </p>
        <h2>Protótipo acadêmico</h2>
        <p>
          Use dados fictícios nesta versão. O teste de usabilidade com pessoas está pendente. A
          política definitiva, o atendimento aos direitos de dados e a operação de moderação
          precisam ser definidos antes do uso público.
        </p>
      </article>
    </main>
  );
}
