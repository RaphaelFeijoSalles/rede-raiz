import { assetUrl } from "../api";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowRight,
  Check,
  CheckCheck,
  Handshake,
  MapPin,
  MessageCircle,
  RefreshCw,
  Send,
  ShieldCheck,
} from "lucide-react";
import {
  api,
  post,
  money,
  modes,
  states,
  type Message,
  type Product,
  type Proposal,
  type Quote,
  type Review,
} from "../api";
import { Confirm, Empty, ErrorBox, Header, Loading, useAuth, useLoad } from "../shared";

export function Propose() {
  const { id } = useParams(),
    n = useNavigate(),
    { data: p, error, loading, retry } = useLoad<Product>(`/products/${id}`),
    [delivery, setDelivery] = useState("retirada"),
    [cep, setCep] = useState(""),
    [quote, setQuote] = useState<Quote | null>(null),
    [quoteError, setQuoteError] = useState(""),
    [busy, setBusy] = useState(false),
    [sendError, setSendError] = useState("");
  const validCep = /^\d{8}$/.test(cep);
  useEffect(() => {
    let active = true;
    setQuote(null);
    setQuoteError("");
    if (!p || (delivery !== "retirada" && !validCep)) return;
    post<Quote>("/delivery/quote", { product_id: p.id, delivery, cep })
      .then((q) => {
        if (active) setQuote(q);
      })
      .catch((e) => {
        if (active) setQuoteError(e.message);
      });
    return () => {
      active = false;
    };
  }, [p, delivery, cep, validCep]);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!p || !quote) return;
    setBusy(true);
    setSendError("");
    const f = new FormData(e.currentTarget);
    try {
      const d = await post<Proposal>("/proposals", {
        product_id: p.id,
        offer: f.get("offer") || "",
        delivery,
        cep: delivery === "retirada" ? "" : cep,
        meeting_place: f.get("meeting_place"),
        meeting_at: f.get("meeting_at") || "",
        return_date: p.mode === "emprestimo" ? f.get("return_date") : null,
      });
      n(`/negociacoes/${d.id}`, { replace: true, state: { sent: true } });
    } catch (e) {
      setSendError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (loading)
    return (
      <main className="page">
        <Loading />
      </main>
    );
  if (error || !p)
    return (
      <main className="page">
        <Header title="Criar proposta" />
        <ErrorBox error={error || "Produto não encontrado"} retry={retry} />
      </main>
    );
  return (
    <main className="page narrow">
      <Header
        title={p.mode === "troca" ? "Propor uma troca" : `Solicitar ${modes[p.mode].toLowerCase()}`}
        back={`/produtos/${p.id}`}
      />
      <p className="form-help">
        Confira os detalhes. {p.owner_name} precisará aceitar sua proposta.
      </p>
      <form onSubmit={submit} className="proposal-form">
        <section className="summary-card">
          <div className="summary-product">
            <img src={assetUrl(p.image)} alt={p.title} />
            <div>
              <span>Você quer receber de {p.owner_name}</span>
              <strong>{p.title}</strong>
              <span>{modes[p.mode]}</span>
            </div>
          </div>
          {p.exchange_for && <p className="exchange-note">{p.exchange_for}</p>}
          {p.mode === "troca" && (
            <label>
              O que você oferece?
              <textarea
                name="offer"
                required
                minLength={3}
                maxLength={500}
                placeholder="Ex.: 2 kg de feijão da minha colheita"
              />
            </label>
          )}
        </section>
        <section className="form-card">
          <h2>
            <MapPin size={23} /> Combine um encontro
          </h2>
          <label>
            Local público para o encontro
            <input
              name="meeting_place"
              required
              minLength={3}
              maxLength={200}
              defaultValue="Feira da comunidade"
            />
          </label>
          <label>
            Dia e horário (opcional)
            <input name="meeting_at" type="datetime-local" />
          </label>
          {p.mode === "emprestimo" && (
            <label>
              Data combinada para devolução
              <input name="return_date" type="date" required defaultValue={p.return_date || ""} />
            </label>
          )}
          <p className="form-caption">
            Você pode acertar os detalhes na conversa depois de enviar.
          </p>
        </section>
        <section className="delivery-card">
          <h2>Retirada ou entrega</h2>
          <p className="demo-notice">
            Simulação de entrega. Sem consulta a transportadoras ou endereço real.
          </p>
          {[
            ["retirada", "Retirar no local", 0],
            ["local", "Entrega comunitária local", 500],
            ["outra", "Outra região elegível", 1200],
          ].map(([v, label, cost]) => (
            <label key={v} className={delivery === v ? "selected" : ""}>
              <input
                type="radio"
                name="delivery"
                value={v}
                checked={delivery === v}
                onChange={() => setDelivery(String(v))}
              />
              <span>
                <strong>{label}</strong>
                <small>{cost ? money(Number(cost)) : "Grátis"}</small>
              </span>
            </label>
          ))}
          <div className="cep-field">
            <label htmlFor="cep">
              CEP de demonstração{delivery === "retirada" ? " (opcional)" : ""}
            </label>
            <input
              id="cep"
              inputMode="numeric"
              value={cep}
              onChange={(e) => setCep(e.target.value.replace(/\D/g, "").slice(0, 8))}
              required={delivery !== "retirada"}
              pattern="\d{8}"
              placeholder="86000000"
              maxLength={8}
            />
            {cep && !validCep && <p className="error">Digite os 8 números do CEP.</p>}
            {validCep && <p className="success">CEP válido para esta simulação.</p>}
          </div>
        </section>
        {quoteError && <ErrorBox error={quoteError} />}
        <section className="total-card" aria-live="polite">
          <h2>Resumo da proposta</h2>
          <p>
            <span>{p.mode === "venda" ? "Produto" : "Sem cobrança pelo produto"}</span>
            <strong>{p.mode === "venda" ? money(quote?.product_cents || 0) : modes[p.mode]}</strong>
          </p>
          <p>
            <span>Entrega simulada</span>
            <strong>{quote ? money(quote.delivery_cents) : "Informe um CEP válido"}</strong>
          </p>
          <p className="grand-total">
            <span>Total combinado</span>
            <strong>{quote ? money(quote.total_cents) : "—"}</strong>
          </p>
        </section>
        <p className="info-box">
          Enviar uma proposta não conclui a negociação. As duas pessoas precisam confirmar a
          entrega. Nenhum pagamento será feito.
        </p>
        {sendError && <ErrorBox error={sendError} />}
        <button className="primary-button" disabled={busy || !quote}>
          {busy ? "Enviando…" : "Enviar proposta"}
          <ArrowRight size={20} />
        </button>
        <Link className="secondary-button" to={`/produtos/${p.id}`}>
          Voltar ao produto
        </Link>
      </form>
    </main>
  );
}
export function Negotiations() {
  const { data, error, loading, retry } = useLoad<Proposal[]>("/proposals"),
    a = useAuth();
  return (
    <main className="page">
      <Header title="Minhas negociações" />
      <div className="list-heading">
        <p className="form-help">Acompanhe suas propostas e combine com a comunidade.</p>
        <button className="icon-button" aria-label="Atualizar negociações" onClick={retry}>
          <RefreshCw />
        </button>
      </div>
      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorBox error={error} retry={retry} />
      ) : data?.length ? (
        <div className="negotiation-list">
          {data.map((p) => (
            <Link className="negotiation-card" to={`/negociacoes/${p.id}`} key={p.id}>
              <img src={assetUrl(p.product_image)} alt="" />
              <div>
                <span className="eyebrow">
                  {modes[p.mode]} · #{p.id}
                </span>
                <h2>{p.product_title}</h2>
                <p>Com {p.buyer_id === a.user?.id ? p.seller_name : p.buyer_name}</p>
                <strong className={`status-pill ${p.status}`}>
                  {states[p.status] || p.status}
                </strong>
              </div>
              <ArrowRight />
            </Link>
          ))}
        </div>
      ) : (
        <Empty
          title="Suas boas combinações vão aparecer aqui"
          text="Encontre um produto e envie sua primeira proposta."
        >
          <Link to="/catalogo" className="primary-button fit">
            Explorar produtos
          </Link>
        </Empty>
      )}
    </main>
  );
}
function Progress({ p }: { p: Proposal }) {
  const accepted = [
      "aceita",
      "concluida",
      "emprestado",
      "devolucao_solicitada",
      "devolvido",
    ].includes(p.status),
    done = ["concluida", "emprestado", "devolucao_solicitada", "devolvido"].includes(p.status);
  return (
    <ol className="progress-steps" aria-label="Etapas da negociação">
      <li className="done">
        <Check />
        Proposta enviada
      </li>
      <li className={accepted ? "done" : ""}>
        <Handshake />
        Aceite do anunciante
      </li>
      <li className={done ? "done" : ""}>
        <CheckCheck />
        Confirmação das duas partes
      </li>
    </ol>
  );
}
export function NegotiationDetail() {
  const { id } = useParams(),
    a = useAuth(),
    { data: p, error, loading, retry, setData } = useLoad<Proposal>(`/proposals/${id}`),
    [notice, setNotice] = useState(""),
    [actionError, setActionError] = useState(""),
    [busy, setBusy] = useState(false);
  const buyer = p?.buyer_id === a.user?.id;
  const confirmed = buyer ? p?.buyer_confirmed : p?.seller_confirmed,
    returned = buyer ? p?.buyer_returned : p?.seller_returned;
  async function action(action: string) {
    setBusy(true);
    setActionError("");
    setNotice("");
    try {
      const d = await post<Proposal>(`/proposals/${id}/action`, { action });
      setData(d);
      setNotice(
        action === "confirm"
          ? "Sua confirmação foi registrada."
          : action === "confirm_return"
            ? "Sua confirmação de devolução foi registrada."
            : "Negociação atualizada.",
      );
    } catch (e) {
      setActionError((e as Error).message);
      throw e;
    } finally {
      setBusy(false);
    }
  }
  if (loading)
    return (
      <main className="page">
        <Loading />
      </main>
    );
  if (error || !p)
    return (
      <main className="page">
        <Header title="Negociação" />
        <ErrorBox error={error || "Não encontrada"} retry={retry} />
      </main>
    );
  const closed = p.closed_by.includes(a.user!.id),
    terminal = ["recusada", "cancelada", "concluida", "devolvido"].includes(p.status);
  return (
    <main className="page negotiation-page">
      <Header title={`Negociação #${p.id}`} back="/negociacoes" />
      <section className="negotiation-banner">
        <div className="round-illustration">
          <Handshake size={37} />
        </div>
        <p className="eyebrow">
          {modes[p.mode]} COM {buyer ? p.seller_name : p.buyer_name}
        </p>
        <h1>{states[p.status]}</h1>
        <p>
          {p.status === "enviada"
            ? buyer
              ? `Sua proposta foi enviada. Aguarde a resposta de ${p.seller_name}.`
              : "Você recebeu uma proposta. Confira os detalhes antes de aceitar."
            : p.status === "aceita"
              ? "Conversem e façam a entrega. Cada pessoa precisa confirmar que recebeu."
              : p.status === "concluida"
                ? "As duas pessoas confirmaram a entrega. Você já pode avaliar a experiência."
                : p.status === "emprestado"
                  ? "Empréstimo entregue. Acompanhem a data combinada de devolução."
                  : p.status === "devolucao_solicitada"
                    ? "Combinem a devolução e confirmem o recebimento."
                    : p.status === "devolvido"
                      ? "As duas pessoas confirmaram a devolução. Obrigado por compartilhar."
                      : "O histórico da negociação foi mantido."}
        </p>
      </section>
      <Progress p={p} />
      <div className="negotiation-columns">
        <div>
          <section className="summary-card">
            <h2>O que ficou combinado</h2>
            <Link className="summary-product" to={`/produtos/${p.product_id}`}>
              <img src={assetUrl(p.product_image)} alt="" />
              <div>
                <strong>{p.product_title}</strong>
                <span>{modes[p.mode]}</span>
              </div>
            </Link>
            {p.offer && (
              <p className="exchange-note">
                <strong>Oferta:</strong> {p.offer}
              </p>
            )}
            <dl className="agreement-details">
              <div>
                <dt>Local</dt>
                <dd>{p.meeting_place}</dd>
              </div>
              <div>
                <dt>Dia e horário</dt>
                <dd>
                  {p.meeting_at
                    ? new Date(p.meeting_at).toLocaleString("pt-BR")
                    : "A combinar na conversa"}
                </dd>
              </div>
              <div>
                <dt>Recebimento</dt>
                <dd>
                  {p.delivery === "retirada"
                    ? "Retirada no local"
                    : `Entrega simulada · CEP ${p.cep}`}
                </dd>
              </div>
              <div>
                <dt>Produto</dt>
                <dd>{money(p.product_cents)}</dd>
              </div>
              <div>
                <dt>Entrega simulada</dt>
                <dd>{money(p.delivery_cents)}</dd>
              </div>
              <div>
                <dt>Total combinado</dt>
                <dd>{money(p.total_cents)}</dd>
              </div>
              {p.return_date && (
                <div>
                  <dt>Devolver até</dt>
                  <dd>{new Date(`${p.return_date}T12:00:00`).toLocaleDateString("pt-BR")}</dd>
                </div>
              )}
            </dl>
            <p className="safe-note">Acordo entre as partes. Nenhum pagamento pelo aplicativo.</p>
          </section>
          {actionError && <ErrorBox error={actionError} />}
          <p className="success" role="status">
            {notice}
          </p>
          <section className="actions proposal-actions">
            {p.status === "enviada" && !buyer && (
              <>
                <button
                  className="primary-button"
                  disabled={busy}
                  onClick={() => void action("accept").catch(() => {})}
                >
                  Aceitar proposta
                </button>
                <Confirm title="Recusar proposta" onConfirm={() => action("reject")}>
                  A pessoa será informada e o histórico ficará disponível.
                </Confirm>
              </>
            )}
            {p.status === "aceita" && (
              <>
                <div className="info-box">
                  <p>
                    {p.buyer_name}:{" "}
                    {p.buyer_confirmed ? "entrega confirmada" : "aguardando confirmação"}
                  </p>
                  <p>
                    Anunciante:{" "}
                    {p.seller_confirmed ? "entrega confirmada" : "aguardando confirmação"}
                  </p>
                </div>
                <button
                  className="primary-button"
                  disabled={busy || confirmed}
                  onClick={() => void action("confirm").catch(() => {})}
                >
                  {confirmed
                    ? "Você já confirmou · aguardando outra pessoa"
                    : buyer || p.mode === "troca"
                      ? "Confirmar que recebi o produto"
                      : "Confirmar que entreguei o produto"}
                </button>
              </>
            )}
            {["enviada", "aceita"].includes(p.status) &&
              !p.buyer_confirmed &&
              !p.seller_confirmed && (
                <Confirm title="Cancelar negociação" onConfirm={() => action("cancel")}>
                  A proposta será cancelada sem apagar o histórico. Não há cobrança pelo aplicativo.
                </Confirm>
              )}
            {["emprestado"].includes(p.status) && (
              <button
                className="secondary-button"
                disabled={busy}
                onClick={() => void action("request_return").catch(() => {})}
              >
                Solicitar devolução
              </button>
            )}
            {p.status === "devolucao_solicitada" && (
              <button
                className="primary-button"
                disabled={busy || returned}
                onClick={() => void action("confirm_return").catch(() => {})}
              >
                {returned ? "Devolução confirmada por você" : "Confirmar devolução realizada"}
              </button>
            )}
          </section>
          {["concluida", "devolvido"].includes(p.status) && <ReviewForm id={p.id} />}
          <p className="safety-inline">
            <ShieldCheck size={20} /> Prefira encontros em locais públicos. Confira o produto com
            calma.
          </p>
        </div>
        <section className="conversation">
          <div className="conversation-heading">
            <h2>
              <MessageCircle size={24} />
              Conversa
            </h2>
            <button
              className="text-button"
              disabled={busy}
              onClick={() => void action(closed ? "reopen" : "close").catch(() => {})}
            >
              {closed ? "Reabrir conversa" : "Fechar conversa"}
            </button>
          </div>
          <Messages id={p.id} closed={closed} terminal={terminal} />
        </section>
      </div>
    </main>
  );
}
function Messages({ id, closed, terminal }: { id: number; closed: boolean; terminal: boolean }) {
  const { data, error, loading, retry } = useLoad<Message[]>(`/proposals/${id}/messages`),
    a = useAuth(),
    [text, setText] = useState(""),
    [busy, setBusy] = useState(false),
    [sendError, setSendError] = useState("");
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setSendError("");
    try {
      await post(`/proposals/${id}/messages`, { text });
      setText("");
      retry();
    } catch (e) {
      setSendError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <p className="form-caption">Mensagens salvas. Use atualizar para buscar novas respostas.</p>
      <button className="secondary-button" onClick={retry}>
        <RefreshCw size={18} />
        Atualizar mensagens
      </button>
      <div className="messages" aria-label="Histórico da conversa" aria-live="polite">
        {loading ? (
          <Loading />
        ) : error ? (
          <ErrorBox error={error} retry={retry} />
        ) : !data?.length ? (
          <p className="conversation-empty">
            Comece combinando local, horário e os detalhes da entrega.
          </p>
        ) : (
          data.map((m) => (
            <article key={m.id} className={`message ${m.author_id === a.user?.id ? "mine" : ""}`}>
              <strong>{m.author_name}</strong>
              <p>{m.text}</p>
              <time>{new Date(m.created_at).toLocaleString("pt-BR")}</time>
            </article>
          ))
        )}
      </div>
      {closed ? (
        <p className="info-box">Você fechou esta conversa. Reabra para enviar uma mensagem.</p>
      ) : (
        <form className="message-form" onSubmit={send}>
          <label htmlFor="message-text">Escrever mensagem</label>
          <textarea
            id="message-text"
            value={text}
            required
            maxLength={2000}
            onChange={(e) => setText(e.target.value)}
            placeholder="Combine por aqui. Não envie dados pessoais."
          />
          <button className="primary-button" disabled={busy || !text.trim()}>
            <Send size={18} />
            {busy ? "Enviando…" : "Enviar mensagem"}
          </button>
          {terminal && (
            <p className="form-caption">
              Esta negociação terminou. O histórico continua disponível.
            </p>
          )}
          {sendError && <ErrorBox error={sendError} />}
        </form>
      )}
    </>
  );
}
function ReviewForm({ id }: { id: number }) {
  const auth = useAuth();
  const { data, retry, loading, error: loadError } = useLoad<Review[]>(`/proposals/${id}/reviews`),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const f = new FormData(e.currentTarget);
    try {
      await post(`/proposals/${id}/review`, {
        rating: Number(f.get("rating")),
        comment: f.get("comment"),
      });
      setNotice("Avaliação registrada. Obrigado por fortalecer a confiança.");
      retry();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="form-card">
      <h2>Avalie a experiência</h2>
      <p>Seu relato ajuda outras pessoas da comunidade.</p>
      {data?.map((r) => (
        <blockquote key={r.id}>
          <strong>
            {r.rating}/5 · {r.author_name}
          </strong>
          <p>{r.comment}</p>
        </blockquote>
      ))}
      {loading ? (
        <Loading />
      ) : loadError ? (
        <ErrorBox error={loadError} retry={retry} />
      ) : notice || data?.some((r) => r.author_id === auth.user?.id) ? (
        <p className="success" role="status">
          {notice || "Sua avaliação já foi registrada."}
        </p>
      ) : (
        <form onSubmit={submit}>
          <label>
            Como foi?
            <select name="rating" defaultValue="5">
              {[5, 4, 3, 2, 1].map((x) => (
                <option key={x} value={x}>
                  {x} de 5
                </option>
              ))}
            </select>
          </label>
          <label>
            Conte para a comunidade
            <textarea name="comment" required minLength={3} maxLength={1000} />
          </label>
          {error && <ErrorBox error={error} />}
          <button className="primary-button" disabled={busy}>
            Publicar avaliação
          </button>
        </form>
      )}
    </section>
  );
}
