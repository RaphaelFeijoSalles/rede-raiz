import { assetUrl } from "../api";
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Flag,
  HeartHandshake,
  MapPin,
  Plus,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  Users,
} from "lucide-react";
import { api, post, type Person, type Product, type Mode, modes, priceLabel } from "../api";
import { Confirm, Empty, ErrorBox, Header, Loading, Speak, useAuth, useLoad } from "../shared";

export function ProductCard({ product: p }: { product: Product }) {
  return (
    <article className="product-card">
      <Link
        className="product-photo"
        to={`/produtos/${p.id}`}
        aria-label={`Ver ${p.title} · ${modes[p.mode]}${p.status !== "disponivel" ? " · " + (p.status === "reservado" ? "Reservado" : p.status === "arquivado" ? "Arquivado" : "Indisponível") : ""}`}
      >
        <img src={assetUrl(p.image)} alt={p.title} loading="lazy" />
        <span>
          {modes[p.mode]}
          {p.status !== "disponivel"
            ? " · " +
              (p.status === "reservado"
                ? "Reservado"
                : p.status === "arquivado"
                  ? "Arquivado"
                  : "Indisponível")
            : ""}
        </span>
      </Link>
      <div className="product-info">
        <div>
          <p className="card-category">{p.category}</p>
          <h3>
            <Link to={`/produtos/${p.id}`}>{p.title}</Link>
          </h3>
          <p className="seller">{p.owner_name}</p>
        </div>
        <strong className="price">{priceLabel(p)}</strong>
        <p className="card-location">
          <MapPin size={14} />
          {p.location}
        </p>
        <Link className="card-link" to={`/produtos/${p.id}`}>
          Ver produto <ArrowUpRight size={18} />
        </Link>
      </div>
    </article>
  );
}
export function Catalog() {
  const { user } = useAuth(),
    [params, setParams] = useSearchParams(),
    [search, setSearch] = useState(params.get("q") || "");
  const query = params.toString();
  const { data, error, loading, retry } = useLoad<Product[]>(`/products?${query}`);
  const urlSearch = params.get("q") || "";
  useLayoutEffect(() => setSearch(urlSearch), [urlSearch]);
  const latestParams = useRef(params);
  useLayoutEffect(() => {
    latestParams.current = params;
  }, [params]);
  function update(key: string, value: string) {
    // A próxima ação deve partir da última alteração, mesmo antes de a
    // transição de navegação confirmar seus parâmetros na tela.
    const next = new URLSearchParams(latestParams.current);
    if (value) next.set(key, value);
    else next.delete(key);
    latestParams.current = next;
    setParams(next, { replace: true });
  }
  function clearFilters() {
    latestParams.current = new URLSearchParams();
    setSearch("");
    setParams(latestParams.current);
  }
  return (
    <main className="page catalog-page">
      <section className="catalog-intro">
        <div>
          <p className="eyebrow">GENTE PRÓXIMA. POSSIBILIDADES NOVAS.</p>
          <h1>
            {user ? `Olá, ${user.name.split(" ")[0]}.` : "Da terra para a comunidade."}
            <br />
            <span>O que você precisa hoje?</span>
          </h1>
          <p>Um pouco do que você tem. Muito do que podemos fazer juntos.</p>
        </div>
        <div className="intro-seal">
          <HeartHandshake size={35} />
          <span>
            Compartilhar
            <br />
            <strong>faz bem.</strong>
          </span>
        </div>
      </section>
      <form
        className="search-box"
        onSubmit={(e) => {
          e.preventDefault();
          update("q", search);
        }}
      >
        <Search />
        <label className="sr-only" htmlFor="catalog-search">
          Buscar produto ou categoria
        </label>
        <input
          id="catalog-search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="O que está procurando? Milho, feijão, ferramentas…"
        />
        <button type="submit" className="search-submit">
          Buscar <ArrowRight size={18} />
        </button>
      </form>
      <div className="catalog-toolbar">
        <div className="categories" aria-label="Categorias">
          {["Todos", "Sementes", "Alimentos", "Ferramentas", "Outros"].map((c) => (
            <button
              key={c}
              aria-pressed={(params.get("category") || "Todos") === c}
              className={(params.get("category") || "Todos") === c ? "active" : ""}
              onClick={() => update("category", c === "Todos" ? "" : c)}
            >
              {c}
            </button>
          ))}
        </div>
        <Link className="people-link" to="/comunidade">
          <Users size={19} />
          Pessoas da comunidade
        </Link>
      </div>
      <div className="catalog-layout">
        <aside className="filter-panel">
          <h2>
            <SlidersHorizontal size={19} /> Filtrar produtos
          </h2>
          <label>
            Quero encontrar
            <select
              value={params.get("mode") || ""}
              onChange={(e) => update("mode", e.target.value)}
            >
              <option value="">Todas as modalidades</option>
              {Object.entries(modes).map(([v, l]) => (
                <option value={v} key={v}>
                  {l}
                </option>
              ))}
            </select>
          </label>
          <fieldset>
            <legend>Preço de venda em R$</legend>
            <div className="price-range">
              <label>
                Mínimo
                <input
                  aria-label="Preço mínimo em reais"
                  type="number"
                  min="0"
                  step="0.01"
                  value={params.get("min_price") ? Number(params.get("min_price")) / 100 : ""}
                  onChange={(e) =>
                    update(
                      "min_price",
                      e.target.value ? String(Math.round(Number(e.target.value) * 100)) : "",
                    )
                  }
                />
              </label>
              <label>
                Máximo
                <input
                  aria-label="Preço máximo em reais"
                  type="number"
                  min="0"
                  step="0.01"
                  value={params.get("max_price") ? Number(params.get("max_price")) / 100 : ""}
                  onChange={(e) =>
                    update(
                      "max_price",
                      e.target.value ? String(Math.round(Number(e.target.value) * 100)) : "",
                    )
                  }
                />
              </label>
            </div>
          </fieldset>
          <label>
            Cidade ou comunidade
            <input
              placeholder="Ex.: Londrina"
              value={params.get("region") || ""}
              onChange={(e) => update("region", e.target.value)}
            />
          </label>
          <label>
            Proximidade aproximada
            <select
              value={params.get("max_distance") || ""}
              onChange={(e) => update("max_distance", e.target.value)}
            >
              <option value="">Todas as regiões</option>
              <option value="5">Até 5 km</option>
              <option value="10">Até 10 km</option>
              <option value="30">Até 30 km</option>
            </select>
          </label>
          <p className="form-caption">Distâncias de demonstração, sem localização por GPS.</p>
          <button className="text-button" onClick={clearFilters}>
            Limpar filtros
          </button>
          <div className="filter-note">
            <ShieldCheck />
            <strong>Boas combinações começam com cuidado.</strong>
            <p>Conheça o anunciante. Prefira encontros em locais públicos.</p>
          </div>
        </aside>
        <section aria-label="Produtos disponíveis" aria-busy={loading}>
          <div className="list-heading">
            <div>
              <p className="eyebrow">NOSSA FEIRA</p>
              <h2>{params.size ? "Resultados para você" : "Encontre por aqui"}</h2>
              <span role="status">
                {loading ? "Buscando produtos…" : `${data?.length || 0} produtos no catálogo`}
              </span>
            </div>
            <label>
              <span className="sr-only">Ordenar produtos</span>
              <select
                value={params.get("sort") || "relevance"}
                onChange={(e) => update("sort", e.target.value)}
              >
                <option value="relevance">Mais relevantes</option>
                <option value="newest">Mais recentes</option>
                <option value="low">Menor preço</option>
                <option value="high">Maior preço</option>
                <option value="near">Mais próximos</option>
              </select>
            </label>
          </div>
          {error ? (
            <ErrorBox error={error} retry={retry} />
          ) : loading ? (
            <Loading />
          ) : data?.length ? (
            <div className="product-list">
              {data.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          ) : (
            <Empty
              title="Não encontramos esse produto"
              text="Tente outro nome ou diminua os filtros."
            >
              <button className="secondary-button" onClick={clearFilters}>
                Limpar busca e filtros
              </button>
            </Empty>
          )}
        </section>
      </div>
    </main>
  );
}
export function ProductDetail() {
  const { id } = useParams(),
    a = useAuth(),
    { data: p, error, loading, retry } = useLoad<Product>(`/products/${id}`),
    similar = useLoad<Product[]>(`/products/${id}/similar`),
    [report, setReport] = useState(""),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false);
  if (loading)
    return (
      <main className="page">
        <Loading />
      </main>
    );
  if (error || !p)
    return (
      <main className="page">
        <Header title="Produto" />
        <ErrorBox error={error || "Produto indisponível"} retry={retry} />
      </main>
    );
  return (
    <main className="page detail-page">
      <Header title="Conheça o produto" />
      <div className="detail-layout">
        <div>
          <div className="detail-photo">
            <img src={assetUrl(p.image)} alt={p.title} />
            <span>{p.category}</span>
          </div>
          <Speak
            text={`${p.title}. ${modes[p.mode]}. ${priceLabel(p)}. Oferecido por ${p.owner_name}. ${p.description}. ${p.exchange_for}`}
          />
        </div>
        <section className="item-info">
          <p className="available">
            {p.status === "disponivel"
              ? "Disponível"
              : p.status === "reservado"
                ? "Reservado"
                : "Indisponível"}{" "}
            · {modes[p.mode]}
          </p>
          <h1>{p.title}</h1>
          <strong className="detail-price">{priceLabel(p)}</strong>
          <Link className="seller-line" to={`/comunidade/${p.owner_id}`}>
            <span className="mini-avatar">{p.owner_name[0]}</span>
            <span>
              Oferecido por <strong>{p.owner_name}</strong>
            </span>
            <ArrowUpRight size={18} />
          </Link>
          <p className="card-location">
            <MapPin size={18} />
            {p.location} · região aproximada
          </p>
          <p className="description">{p.description}</p>
          {p.exchange_for && <p className="exchange-note">{p.exchange_for}</p>}
          {p.mode === "venda" && (
            <p className="description">
              Pagamento combinado: {p.payment_methods || "Diretamente entre as partes"}. Nenhum
              pagamento pelo aplicativo.
            </p>
          )}
          {p.return_date && (
            <p>Devolver até {new Date(`${p.return_date}T12:00:00`).toLocaleDateString("pt-BR")}.</p>
          )}
          <div className="actions">
            {a.user?.id === p.owner_id ? (
              <Link className="primary-button" to={`/anuncios/${p.id}/editar`}>
                Editar meu anúncio
              </Link>
            ) : p.status === "disponivel" ? (
              <Link className="primary-button" to={`/produtos/${p.id}/propor`}>
                {p.mode === "troca"
                  ? "Propor troca"
                  : p.mode === "venda"
                    ? "Solicitar compra"
                    : p.mode === "emprestimo"
                      ? "Pedir emprestado"
                      : "Solicitar doação"}
                <ArrowRight size={20} />
              </Link>
            ) : (
              <p className="info-box">Este produto não está disponível para novas propostas.</p>
            )}
            <p className="safe-note">
              <ShieldCheck size={18} />
              Combine em local público e confira o produto.
            </p>
          </div>
        </section>
      </div>
      <section className="similar-section">
        <h2>Outras boas possibilidades</h2>
        <p>Produtos relacionados da comunidade.</p>
        {similar.loading ? (
          <Loading />
        ) : similar.error ? (
          <ErrorBox error={similar.error} retry={similar.retry} />
        ) : (
          <div className="product-list">
            {similar.data?.map((x) => (
              <ProductCard key={x.id} product={x} />
            ))}
          </div>
        )}
      </section>
      <details className="report-box">
        <summary>
          <Flag size={17} /> Denunciar este anúncio
        </summary>
        {a.user ? (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              setNotice("");
              try {
                await post(`/products/${p.id}/report`, { reason: report });
                setNotice("Denúncia registrada para análise. Obrigado por avisar.");
                setReport("");
              } catch (e) {
                setNotice((e as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            <label>
              O que aconteceu?
              <textarea
                value={report}
                onChange={(e) => setReport(e.target.value)}
                required
                minLength={5}
                maxLength={500}
              />
            </label>
            <button className="secondary-button" disabled={busy}>
              Enviar denúncia
            </button>
            <p role="status">{notice}</p>
          </form>
        ) : (
          <p>
            <Link to="/entrar">Entre na sua conta</Link> para registrar uma denúncia.
          </p>
        )}
      </details>
    </main>
  );
}
export function MyProducts() {
  const { data, error, loading, retry } = useLoad<Product[]>("/products?mine=true");
  return (
    <main className="page">
      <Header title="Meus anúncios" />
      <Link className="primary-button fit" to="/anunciar">
        <Plus />
        Anunciar um produto
      </Link>
      {error ? (
        <ErrorBox error={error} retry={retry} />
      ) : loading ? (
        <Loading />
      ) : !data?.length ? (
        <Empty
          title="Seu primeiro anúncio começa aqui"
          text="Alimentos, sementes ou ferramentas. O que você quer compartilhar?"
        />
      ) : (
        <div className="product-list spaced">
          {data.map((p) => (
            <div key={p.id}>
              <ProductCard product={p} />
              <p className="announcement-status">Estado: {p.status}</p>
              <Link className="secondary-button" to={`/anuncios/${p.id}/editar`}>
                Editar anúncio
              </Link>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
const images = ["milho", "feijao", "arroz", "enxada", "mandioca", "comunidade"];
export function ProductForm() {
  const { id } = useParams(),
    n = useNavigate(),
    [mode, setMode] = useState<Mode>("troca"),
    [image, setImage] = useState("/products/milho.jpg"),
    [photo, setPhoto] = useState(""),
    [photoBusy, setPhotoBusy] = useState(false),
    [data, setData] = useState<Product | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [loading, setLoading] = useState(!!id);
  useEffect(() => {
    if (id)
      api<Product>(`/products/${id}`)
        .then((p) => {
          setData(p);
          setMode(p.mode);
          setImage(p.image);
        })
        .catch((e) => setError(e.message))
        .finally(() => setLoading(false));
  }, [id]);
  async function choosePhoto(file: File | undefined) {
    if (!file) return;
    setError("");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 12_000_000) {
      setError("Escolha uma foto JPG, PNG ou WebP de até 12 MB.");
      return;
    }
    setPhotoBusy(true);
    try {
      const bitmap = await createImageBitmap(file);
      try {
        const scale = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(bitmap.width * scale));
        canvas.height = Math.max(1, Math.round(bitmap.height * scale));
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Não foi possível abrir a foto.");
        context.fillStyle = "#fff";
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        setPhoto(canvas.toDataURL("image/jpeg", 0.8));
      } finally {
        bitmap.close();
      }
    } catch {
      setError("Não foi possível abrir a foto. Escolha outra imagem.");
    } finally {
      setPhotoBusy(false);
    }
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const f = new FormData(e.currentTarget);
    const payload = {
      title: f.get("title"),
      description: f.get("description"),
      category: f.get("category"),
      mode,
      price_cents: mode === "venda" ? Math.round(Number(f.get("price")) * 100) : null,
      image,
      ...(photo ? { photo_data: photo.split(",")[1] } : {}),
      location: f.get("location"),
      status: f.get("status") || "disponivel",
      exchange_for: f.get("exchange_for") || "",
      return_date: mode === "emprestimo" ? f.get("return_date") || null : null,
      payment_methods: mode === "venda" ? f.get("payment_methods") || "" : "",
    };
    try {
      const p = await api<Product>(id ? `/products/${id}` : "/products", {
        method: id ? "PATCH" : "POST",
        body: JSON.stringify(payload),
      });
      n(`/produtos/${p.id}`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="page narrow">
      <Header title={id ? "Editar meu anúncio" : "Compartilhe o que você tem"} />
      {loading ? (
        <Loading />
      ) : id && !data ? (
        <ErrorBox error={error || "Anúncio não encontrado"} />
      ) : (
        <form className="form-card" onSubmit={submit}>
          <label>
            Nome do produto
            <input
              name="title"
              defaultValue={data?.title}
              required
              minLength={3}
              maxLength={120}
              placeholder="Ex.: Sementes de milho"
            />
          </label>
          <label>
            Descrição
            <textarea
              name="description"
              defaultValue={data?.description}
              required
              minLength={10}
              maxLength={2000}
              placeholder="Conte a quantidade, o estado e os cuidados com o produto."
            />
          </label>
          <div className="form-grid">
            <label>
              Categoria
              <select name="category" defaultValue={data?.category || "Sementes"}>
                {["Sementes", "Alimentos", "Ferramentas", "Outros"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label>
              Como quer compartilhar?
              <select value={mode} onChange={(e) => setMode(e.target.value as Mode)}>
                {Object.entries(modes).map(([v, l]) => (
                  <option value={v} key={v}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {mode === "venda" && (
            <>
              <label>
                Preço em reais
                <input
                  name="price"
                  type="number"
                  required
                  min="0.01"
                  max="100000"
                  step="0.01"
                  defaultValue={data?.price_cents ? data.price_cents / 100 : ""}
                />
              </label>
              <label>
                Meios de pagamento combinados
                <input
                  name="payment_methods"
                  maxLength={200}
                  defaultValue={data?.payment_methods || "A combinar pessoalmente"}
                />
              </label>
            </>
          )}
          {mode === "troca" && (
            <label>
              O que gostaria de receber?
              <input
                name="exchange_for"
                required
                maxLength={300}
                defaultValue={data?.exchange_for}
                placeholder="Ex.: Troco por 2 kg de feijão"
              />
            </label>
          )}
          {mode === "emprestimo" && (
            <label>
              Data de devolução
              <input
                name="return_date"
                type="date"
                required
                min={new Date().toLocaleDateString("en-CA")}
                defaultValue={data?.return_date || ""}
              />
            </label>
          )}
          <fieldset className="image-picker">
            <legend>Foto do produto</legend>
            <p>
              Use uma foto própria ou escolha uma ilustração. Evite rostos, documentos e endereços.
            </p>
            <label>
              Enviar foto
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={busy || photoBusy}
                onChange={(event) => {
                  void choosePhoto(event.target.files?.[0]);
                  event.target.value = "";
                }}
              />
            </label>
            {photoBusy && <p role="status">Preparando foto…</p>}
            {(photo || image.startsWith("/api/photos/")) && (
              <img
                src={photo || assetUrl(image)}
                alt="Prévia da foto do anúncio"
                style={{ maxWidth: "100%", maxHeight: 240, objectFit: "contain" }}
              />
            )}
            <div>
              {images.map((x) => (
                <label key={x} className={!photo && image === `/products/${x}.jpg` ? "chosen" : ""}>
                  <input
                    type="radio"
                    name="image"
                    value={x}
                    checked={!photo && image === `/products/${x}.jpg`}
                    onChange={() => {
                      setPhoto("");
                      setImage(`/products/${x}.jpg`);
                    }}
                  />
                  <img src={assetUrl(`/products/${x}.jpg`)} alt={`Foto de ${x}`} />
                </label>
              ))}
            </div>
          </fieldset>
          <label>
            Comunidade ou região aproximada
            <input
              name="location"
              required
              maxLength={100}
              defaultValue={data?.location || "Região de Londrina"}
            />
          </label>
          {id && (
            <label>
              Disponibilidade
              <select name="status" defaultValue={data?.status}>
                <option value="disponivel">Disponível</option>
                <option value="indisponivel">Indisponível</option>
                <option value="arquivado">Arquivado</option>
                {data?.status === "reservado" && (
                  <option value="reservado">Reservado em negociação</option>
                )}
              </select>
            </label>
          )}
          {error && <ErrorBox error={error} />}
          <button className="primary-button" disabled={busy || photoBusy}>
            {busy ? "Salvando…" : id ? "Salvar alterações" : "Publicar anúncio"}
          </button>
          <Link className="secondary-button" to={id ? `/produtos/${id}` : "/meus-anuncios"}>
            Voltar sem salvar
          </Link>
          {id && (
            <Confirm
              title="Arquivar anúncio"
              onConfirm={async () => {
                await api(`/products/${id}`, { method: "DELETE" });
                n("/meus-anuncios");
              }}
            >
              O produto sairá do catálogo. O histórico das negociações será mantido.
            </Confirm>
          )}
        </form>
      )}
    </main>
  );
}
export function Community() {
  const { id } = useParams(),
    { data, error, loading, retry } = useLoad<Person[] | Person>(id ? `/people/${id}` : "/people");
  return (
    <main className="page">
      <Header title={id ? "Pessoa da comunidade" : "Nossa comunidade"} />
      <p className="form-help">
        Gente que compartilha recursos por aqui. Localização aproximada; telefone sempre privado.
      </p>
      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorBox error={error} retry={retry} />
      ) : Array.isArray(data) ? (
        <div className="people-grid">
          {data.map((p) => (
            <Link className="person-card" key={p.id} to={`/comunidade/${p.id}`}>
              <span className="mini-avatar">{p.name[0]}</span>
              <h2>{p.name}</h2>
              <p>{p.location}</p>
              <p>
                <Star size={17} />
                {p.rating === null
                  ? "Ainda sem avaliações"
                  : `${p.rating.toFixed(1)} · ${p.review_count} avaliações`}
              </p>
              <span className="card-link">
                Conhecer perfil <ArrowUpRight size={18} />
              </span>
            </Link>
          ))}
        </div>
      ) : (
        data && (
          <section className="profile-card">
            <h2>{data.name}</h2>
            <p>{data.location}</p>
            <p>
              {data.rating === null
                ? "Ainda sem avaliações"
                : `${data.rating.toFixed(1)} de 5 · ${data.review_count} avaliações`}
            </p>
            {data.reviews?.map((r) => (
              <blockquote key={r.id}>
                <strong>
                  {r.rating}/5 · {r.author_name}
                </strong>
                <p>{r.comment}</p>
              </blockquote>
            ))}
          </section>
        )
      )}
    </main>
  );
}
