import re
import unicodedata

from fastapi import HTTPException
from sqlalchemy import func, select, text

from . import models as m


def normalize(value):
    return "".join(c for c in unicodedata.normalize("NFKD", value.casefold()) if not unicodedata.combining(c))


def check_content(*values):
    combined = normalize(" ".join(v for v in values if isinstance(v, str)))
    if any(
        re.search(pattern, combined)
        for pattern in (
            r"\b(?:cocaina|crack|heroina)\b",
            r"\b(?:pornografia|arma de fogo|municao)\b",
            r"<\s*script\b",
        )
    ):
        raise HTTPException(422, "Conteúdo não permitido. Revise o texto informado.")


def write_lock(db):
    # SQLite BEGIN IMMEDIATE serializes competing state transitions before their reads.
    if db.bind.dialect.name == "sqlite":
        db.execute(text("BEGIN IMMEDIATE"))
    elif db.bind.dialect.name == "postgresql":
        # Transaction-scoped shared lock preserves the same atomic state transitions.
        db.execute(text("SELECT pg_advisory_xact_lock(72419061)"))


def get_product(db, product_id):
    product = db.get(m.Product, product_id)
    if not product:
        raise HTTPException(404, "Anúncio não encontrado")
    return product


def get_proposal(db, proposal_id, user):
    proposal = db.get(m.Proposal, proposal_id)
    if not proposal:
        raise HTTPException(404, "Proposta não encontrada")
    if user.id not in (proposal.buyer_id, proposal.seller_id):
        raise HTTPException(403, "Somente participantes podem acessar esta conversa")
    return proposal


def product_dict(db, product):
    result = {column.name: getattr(product, column.name) for column in m.Product.__table__.columns}
    result["owner_name"] = db.get(m.User, product.owner_id).name
    return result


def proposal_dict(db, proposal):
    result = {
        column.name: getattr(proposal, column.name)
        for column in m.Proposal.__table__.columns
        if column.name not in ("buyer_closed", "seller_closed")
    }
    result["buyer_name"] = db.get(m.User, proposal.buyer_id).name
    result["seller_name"] = db.get(m.User, proposal.seller_id).name
    result["closed_by"] = [
        uid
        for uid, closed in (
            (proposal.buyer_id, proposal.buyer_closed),
            (proposal.seller_id, proposal.seller_closed),
        )
        if closed
    ]
    return result


def review_dict(db, review):
    result = {column.name: getattr(review, column.name) for column in m.Review.__table__.columns}
    result["author_name"] = db.get(m.User, review.author_id).name
    return result


def public_user(db, user):
    rating, count = db.execute(
        select(func.avg(m.Review.rating), func.count(m.Review.id)).where(m.Review.recipient_id == user.id)
    ).one()
    return dict(
        id=user.id,
        name=user.name,
        location=user.location,
        rating=round(rating, 2) if rating is not None else None,
        review_count=count,
    )


def quote(product, delivery):
    price = (product.price_cents or 0) if product.mode == "venda" else 0
    shipping = {"retirada": 0, "local": 500, "outra": 1200}[delivery]
    return dict(product_cents=price, delivery_cents=shipping, total_cents=price + shipping, simulated=True)


def transition(db, p, action, user):
    is_buyer = user.id == p.buyer_id
    role = "buyer" if is_buyer else "seller"
    product = get_product(db, p.product_id)
    if action in ("close", "reopen"):
        setattr(p, f"{role}_closed", action == "close")
        return
    if action in ("accept", "reject"):
        if is_buyer:
            raise HTTPException(403, "Somente o anunciante pode aceitar ou recusar")
        if p.status != "enviada":
            raise HTTPException(409, "A proposta já foi respondida")
        if action == "accept":
            if product.status != "disponivel":
                raise HTTPException(409, "Anúncio indisponível ou reservado para outra proposta")
            product.status, p.status = "reservado", "aceita"
            # Outstanding offers remain visible, but cannot be accepted while reserved.
        else:
            p.status = "recusada"
    elif action == "cancel":
        if p.status not in ("enviada", "aceita"):
            raise HTTPException(409, "Esta proposta não pode mais ser cancelada")
        if p.buyer_confirmed or p.seller_confirmed:
            raise HTTPException(409, "Um participante já confirmou o acordo; cancelamento indisponível")
        if p.status == "aceita" and product.status == "reservado":
            product.status = "disponivel"
        p.status = "cancelada"
    elif action == "confirm":
        if p.status != "aceita":
            raise HTTPException(409, "A proposta precisa estar aceita")
        setattr(p, f"{role}_confirmed", True)
        if p.buyer_confirmed and p.seller_confirmed:
            p.status = "emprestado" if p.mode == "emprestimo" else "concluida"
            product.status = "indisponivel"
    elif action == "request_return":
        if p.mode != "emprestimo" or p.status != "emprestado":
            raise HTTPException(409, "Não há empréstimo ativo para devolver")
        p.status = "devolucao_solicitada"
    elif action == "confirm_return":
        if p.mode != "emprestimo" or p.status != "devolucao_solicitada":
            raise HTTPException(409, "Solicite a devolução primeiro")
        setattr(p, f"{role}_returned", True)
        if p.buyer_returned and p.seller_returned:
            p.status, product.status = "devolvido", "disponivel"
