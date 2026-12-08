export type User = { id: number; name: string; phone: string; location: string };
export type Mode = "venda" | "troca" | "emprestimo" | "doacao";
export type Product = {
  id: number;
  owner_id: number;
  owner_name: string;
  title: string;
  description: string;
  category: string;
  mode: Mode;
  price_cents: number | null;
  image: string;
  location: string;
  distance_km: number;
  status: string;
  exchange_for: string;
  return_date: string | null;
  payment_methods: string;
};
export type Proposal = {
  id: number;
  product_id: number;
  product_title: string;
  product_image: string;
  mode: Mode;
  buyer_id: number;
  buyer_name: string;
  seller_id: number;
  seller_name: string;
  offer: string;
  status: string;
  delivery: string;
  cep: string;
  product_cents: number;
  delivery_cents: number;
  total_cents: number;
  meeting_place: string;
  meeting_at: string;
  return_date: string | null;
  buyer_confirmed: boolean;
  seller_confirmed: boolean;
  buyer_returned: boolean;
  seller_returned: boolean;
  closed_by: number[];
};
export type Message = {
  id: number;
  author_id: number;
  author_name: string;
  text: string;
  created_at: string;
};
export type Review = {
  author_id: number;
  id: number;
  author_name: string;
  rating: number;
  comment: string;
};
export type Person = {
  id: number;
  name: string;
  location: string;
  rating: number | null;
  review_count: number;
  reviews?: Review[];
};
export type Quote = {
  product_cents: number;
  delivery_cents: number;
  total_cents: number;
  simulated: true;
};
let csrf = "";
export function setCsrf(value: string) {
  csrf = value;
}
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}
export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${import.meta.env.VITE_API_URL || "/api"}${path}`, {
      ...options,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...(csrf ? { "X-CSRF-Token": csrf } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new ApiError("Não foi possível conectar. Confira sua conexão e tente novamente.", 0);
  }
  const data = await response.json().catch(() => null);
  if (data === null) {
    throw new ApiError(
      "O serviço está iniciando ou indisponível. Tente novamente em instantes.",
      response.ok ? 503 : response.status,
    );
  }
  if (!response.ok) {
    const detail =
      typeof data.detail === "string"
        ? data.detail
        : Array.isArray(data.detail)
          ? data.detail.map((x: { msg: string }) => x.msg).join(". ")
          : "Não foi possível concluir. Tente novamente.";
    if (response.status === 401) window.dispatchEvent(new Event("rr-session-ended"));
    throw new ApiError(detail, response.status);
  }
  return data as T;
}
export const post = <T>(path: string, data: unknown = {}) =>
  api<T>(path, { method: "POST", body: JSON.stringify(data) });
export const money = (cents: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(cents / 100);
export const modes: Record<Mode, string> = {
  venda: "Venda",
  troca: "Troca",
  emprestimo: "Empréstimo",
  doacao: "Doação",
};
export const priceLabel = (p: Product) =>
  p.mode === "venda" && p.price_cents !== null
    ? money(p.price_cents)
    : p.mode === "troca"
      ? "Vamos trocar"
      : p.mode === "emprestimo"
        ? "Para emprestar"
        : "Doação gratuita";
export const states: Record<string, string> = {
  enviada: "Aguardando resposta",
  aceita: "Aceita · combinar entrega",
  recusada: "Proposta recusada",
  cancelada: "Cancelada",
  concluida: "Concluída pelas duas partes",
  emprestado: "Empréstimo em andamento",
  devolucao_solicitada: "Devolução solicitada",
  devolvido: "Devolução confirmada",
};

export const assetUrl = (path: string) =>
  path.startsWith("/api/photos/")
    ? `${(import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "")}${path.slice(4)}`
    : `${import.meta.env.BASE_URL}${path.replace(/^\//, "")}`;
