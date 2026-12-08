import secrets
from datetime import timezone

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response
from pydantic import ValidationError
from sqlalchemy import delete, or_, select, text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from . import models as m
from . import schemas as s
from .database import get_db
from .photos import photo_path
from .security import (
    COOKIE_NAME,
    COOKIE_SECURE,
    DUMMY_HASH,
    current_user,
    hasher,
    issue_session,
    private_user,
    rate_limit,
    session_for,
    verify_password,
)
from .services import (
    check_content,
    get_product,
    get_proposal,
    normalize,
    product_dict,
    proposal_dict,
    public_user,
    quote,
    review_dict,
    transition,
    write_lock,
)

router = APIRouter(prefix="/api")


@router.get("/health")
def health(db: Session = Depends(get_db)):
    db.execute(text("SELECT 1"))
    return {"status": "ok"}


@router.get("/auth/me")
def me(request: Request, response: Response, db: Session = Depends(get_db)):
    response.headers["Cache-Control"] = "no-store"
    session = session_for(request, db)
    return {
        "user": private_user(db.get(m.User, session.user_id)) if session else None,
        "csrf_token": session.csrf_token if session else secrets.token_urlsafe(32),
    }


@router.post("/auth/register", status_code=201)
def register(body: s.Register, request: Request, response: Response, db: Session = Depends(get_db)):
    rate_limit(request, body.phone)
    check_content(body.name, body.location)
    user = m.User(
        name=body.name, phone=body.phone, password_hash=hasher.hash(body.password), location=body.location
    )
    db.add(user)
    try:
        db.flush()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Telefone já cadastrado") from None
    return issue_session(response, user, db, request)


@router.post("/auth/login")
def login(body: s.Login, request: Request, response: Response, db: Session = Depends(get_db)):
    rate_limit(request, body.phone)
    user = db.scalar(select(m.User).where(m.User.phone == body.phone))
    valid = verify_password(user.password_hash if user else DUMMY_HASH, body.password)
    if not user or not valid:
        raise HTTPException(401, "Telefone ou senha incorretos")
    if hasher.check_needs_rehash(user.password_hash):
        user.password_hash = hasher.hash(body.password)
    return issue_session(response, user, db, request)


@router.post("/auth/logout")
def logout(request: Request, response: Response, user=Depends(current_user), db: Session = Depends(get_db)):
    db.delete(session_for(request, db))
    db.commit()
    response.delete_cookie(COOKIE_NAME, path="/", secure=COOKIE_SECURE, httponly=True, samesite="lax")
    return {"ok": True}


@router.patch("/auth/profile")
def profile(body: s.Profile, user=Depends(current_user), db: Session = Depends(get_db)):
    check_content(body.name, body.location)
    user.name, user.location = body.name, body.location
    db.commit()
    return private_user(user)


@router.post("/auth/password")
def password(body: s.Password, request: Request, user=Depends(current_user), db: Session = Depends(get_db)):
    if not verify_password(user.password_hash, body.current_password):
        raise HTTPException(400, "Senha atual incorreta")
    user.password_hash = hasher.hash(body.new_password)
    session = session_for(request, db)
    db.execute(
        delete(m.Session).where(m.Session.user_id == user.id, m.Session.token_hash != session.token_hash)
    )
    db.commit()
    return {"ok": True}


@router.get("/products")
def products(
    request: Request,
    q: str = Query("", max_length=200),
    category: s.Category | None = None,
    region: str = Query("", max_length=160),
    mode: s.Mode | None = None,
    min_price: int | None = Query(None, ge=0),
    max_price: int | None = Query(None, ge=0),
    max_distance: float | None = Query(None, ge=0),
    sort: str = Query("relevance", pattern="^(relevance|low|high|near|newest)$"),
    mine: bool = False,
    db: Session = Depends(get_db),
):
    if min_price is not None and max_price is not None and min_price > max_price:
        raise HTTPException(422, "Preço mínimo maior que o máximo")
    stmt = select(m.Product)
    if mine:
        user = current_user(request, db)
        stmt = stmt.where(m.Product.owner_id == user.id)
    else:
        stmt = stmt.where(m.Product.status != "arquivado")
    if category:
        stmt = stmt.where(m.Product.category == category)
    if mode:
        stmt = stmt.where(m.Product.mode == mode)
    if min_price is not None:
        stmt = stmt.where(m.Product.mode == "venda", m.Product.price_cents >= min_price)
    if max_price is not None:
        stmt = stmt.where(m.Product.mode == "venda", m.Product.price_cents <= max_price)
    if max_distance is not None:
        stmt = stmt.where(m.Product.distance_km <= max_distance)
    values = list(db.scalars(stmt.order_by(m.Product.id)))
    if region:
        values = [p for p in values if normalize(region) in normalize(p.location)]
    if q:
        words = normalize(q).split()
        values = [
            p
            for p in values
            if all(
                word in normalize(" ".join((p.title, p.description, p.category, p.location)))
                for word in words
            )
        ]
    if sort in ("low", "high"):
        values.sort(
            key=lambda p: (p.price_cents is None, (p.price_cents or 0) * (-1 if sort == "high" else 1))
        )
    elif sort == "newest":
        values.sort(key=lambda p: p.id, reverse=True)
    elif sort == "near":
        values.sort(key=lambda p: p.distance_km)
    return [product_dict(db, p) for p in values]


@router.post("/products", status_code=201)
def create_product(body: s.ProductInput, user=Depends(current_user), db: Session = Depends(get_db)):
    check_content(body.title, body.description, body.exchange_for, body.location)
    if body.status == "reservado":
        raise HTTPException(422, "Reserva é criada ao aceitar uma proposta")
    fields = body.model_dump(mode="json")
    fields["image"] = photo_path(db, user, body.image, body.photo_data)
    product = m.Product(owner_id=user.id, **fields)
    db.add(product)
    db.commit()
    return product_dict(db, product)


@router.get("/products/{product_id}")
def product_detail(product_id: int, db: Session = Depends(get_db)):
    return product_dict(db, get_product(db, product_id))


@router.get("/products/{product_id}/similar")
def similar(product_id: int, db: Session = Depends(get_db)):
    product = get_product(db, product_id)
    values = db.scalars(
        select(m.Product)
        .where(
            m.Product.id != product_id,
            m.Product.status == "disponivel",
            m.Product.category == product.category,
        )
        .limit(6)
    )
    return [product_dict(db, p) for p in values]


def owned_product(db, product_id, user):
    product = get_product(db, product_id)
    if product.owner_id != user.id:
        raise HTTPException(403, "Somente o anunciante pode alterar o anúncio")
    return product


def active_agreement(db, product_id):
    return db.scalar(
        select(m.Proposal.id)
        .where(
            m.Proposal.product_id == product_id,
            m.Proposal.status.in_(["aceita", "emprestado", "devolucao_solicitada"]),
        )
        .limit(1)
    )


@router.patch("/products/{product_id}")
def update_product(
    product_id: int, body: s.ProductPatch, user=Depends(current_user), db: Session = Depends(get_db)
):
    write_lock(db)
    product = owned_product(db, product_id, user)
    if active_agreement(db, product_id):
        raise HTTPException(409, "Finalize ou cancele o acordo ativo antes de editar")
    current = {key: getattr(product, key) for key in s.ProductInput.model_fields if key != "photo_data"}
    try:
        validated = s.ProductInput.model_validate(current | body.model_dump(exclude_unset=True, mode="json"))
    except ValidationError:
        raise HTTPException(422, "Dados do anúncio inválidos") from None
    if validated.status == "reservado":
        raise HTTPException(422, "Reserva é criada ao aceitar uma proposta")
    check_content(validated.title, validated.description, validated.exchange_for, validated.location)
    fields = validated.model_dump(mode="json")
    fields["image"] = photo_path(db, user, validated.image, validated.photo_data)
    for key, value in fields.items():
        setattr(product, key, value)
    db.commit()
    return product_dict(db, product)


@router.delete("/products/{product_id}")
def archive_product(product_id: int, user=Depends(current_user), db: Session = Depends(get_db)):
    write_lock(db)
    product = owned_product(db, product_id, user)
    if active_agreement(db, product_id):
        raise HTTPException(409, "Finalize ou cancele o acordo ativo antes de arquivar")
    product.status = "arquivado"
    db.commit()
    return {"ok": True}


@router.get("/people")
def people(db: Session = Depends(get_db)):
    return [public_user(db, u) for u in db.scalars(select(m.User).order_by(m.User.name))]


@router.get("/people/{user_id}")
def person(user_id: int, db: Session = Depends(get_db)):
    user = db.get(m.User, user_id)
    if not user:
        raise HTTPException(404, "Pessoa não encontrada")
    result = public_user(db, user)
    result["reviews"] = [
        review_dict(db, r)
        for r in db.scalars(
            select(m.Review).where(m.Review.recipient_id == user_id).order_by(m.Review.id.desc())
        )
    ]
    return result


@router.post("/delivery/quote")
def delivery_quote(body: s.Quote, db: Session = Depends(get_db)):
    return quote(get_product(db, body.product_id), body.delivery)


@router.get("/proposals")
def proposals(user=Depends(current_user), db: Session = Depends(get_db)):
    return [
        proposal_dict(db, p)
        for p in db.scalars(
            select(m.Proposal)
            .where(or_(m.Proposal.buyer_id == user.id, m.Proposal.seller_id == user.id))
            .order_by(m.Proposal.id.desc())
        )
    ]


@router.post("/proposals", status_code=201)
def create_proposal(body: s.ProposalInput, user=Depends(current_user), db: Session = Depends(get_db)):
    write_lock(db)
    product = get_product(db, body.product_id)
    if product.owner_id == user.id:
        raise HTTPException(400, "Você não pode propor no próprio anúncio")
    if product.status != "disponivel":
        raise HTTPException(409, "Anúncio indisponível")
    if db.scalar(
        select(m.Proposal.id)
        .where(
            m.Proposal.product_id == product.id,
            m.Proposal.buyer_id == user.id,
            m.Proposal.status.in_(["enviada", "aceita", "emprestado", "devolucao_solicitada"]),
        )
        .limit(1)
    ):
        raise HTTPException(409, "Você já tem uma proposta aberta para este anúncio")
    if product.mode == "troca" and not body.offer:
        raise HTTPException(422, "Descreva o que oferece na troca")
    return_date = body.return_date.isoformat() if body.return_date else product.return_date
    if product.mode == "emprestimo" and not body.return_date:
        raise HTTPException(422, "Informe a data de devolução")
    check_content(body.offer, body.meeting_place)
    amounts = quote(product, body.delivery)
    amounts.pop("simulated")
    proposal = m.Proposal(
        product_id=product.id,
        product_title=product.title,
        product_image=product.image,
        mode=product.mode,
        buyer_id=user.id,
        seller_id=product.owner_id,
        offer=body.offer,
        delivery=body.delivery,
        cep=body.cep,
        meeting_place=body.meeting_place,
        meeting_at=body.meeting_at,
        return_date=return_date,
        **amounts,
    )
    db.add(proposal)
    db.commit()
    return proposal_dict(db, proposal)


@router.get("/proposals/{proposal_id}")
def proposal_detail(proposal_id: int, user=Depends(current_user), db: Session = Depends(get_db)):
    return proposal_dict(db, get_proposal(db, proposal_id, user))


@router.post("/proposals/{proposal_id}/action")
def proposal_action(
    proposal_id: int, body: s.Action, user=Depends(current_user), db: Session = Depends(get_db)
):
    write_lock(db)
    proposal = get_proposal(db, proposal_id, user)
    transition(db, proposal, body.action, user)
    db.commit()
    return proposal_dict(db, proposal)


@router.get("/proposals/{proposal_id}/messages")
def messages(proposal_id: int, user=Depends(current_user), db: Session = Depends(get_db)):
    get_proposal(db, proposal_id, user)
    return [
        message_dict(db, msg)
        for msg in db.scalars(
            select(m.Message).where(m.Message.proposal_id == proposal_id).order_by(m.Message.id)
        )
    ]


def message_dict(db, message):
    return dict(
        id=message.id,
        author_id=message.author_id,
        author_name=db.get(m.User, message.author_id).name,
        text=message.text,
        created_at=message.created_at.replace(tzinfo=timezone.utc).isoformat().replace("+00:00", "Z"),
    )


@router.post("/proposals/{proposal_id}/messages", status_code=201)
def send_message(
    proposal_id: int, body: s.MessageInput, user=Depends(current_user), db: Session = Depends(get_db)
):
    write_lock(db)
    proposal = get_proposal(db, proposal_id, user)
    if proposal.buyer_closed if user.id == proposal.buyer_id else proposal.seller_closed:
        raise HTTPException(409, "Reabra a conversa para enviar mensagens")
    check_content(body.text)
    message = m.Message(proposal_id=proposal_id, author_id=user.id, text=body.text)
    db.add(message)
    db.commit()
    return message_dict(db, message)


@router.get("/proposals/{proposal_id}/reviews")
def proposal_reviews(proposal_id: int, user=Depends(current_user), db: Session = Depends(get_db)):
    get_proposal(db, proposal_id, user)
    return [
        review_dict(db, r) for r in db.scalars(select(m.Review).where(m.Review.proposal_id == proposal_id))
    ]


@router.post("/proposals/{proposal_id}/review", status_code=201)
def create_review(
    proposal_id: int, body: s.ReviewInput, user=Depends(current_user), db: Session = Depends(get_db)
):
    write_lock(db)
    proposal = get_proposal(db, proposal_id, user)
    if proposal.status not in ("concluida", "devolvido"):
        raise HTTPException(409, "Avalie após a conclusão do acordo")
    check_content(body.comment)
    recipient = proposal.seller_id if user.id == proposal.buyer_id else proposal.buyer_id
    review = m.Review(proposal_id=proposal_id, author_id=user.id, recipient_id=recipient, **body.model_dump())
    db.add(review)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Você já avaliou este acordo") from None
    return review_dict(db, review)


@router.post("/products/{product_id}/report", status_code=201)
def report_product(
    product_id: int, body: s.ReportInput, user=Depends(current_user), db: Session = Depends(get_db)
):
    get_product(db, product_id)
    report = m.Report(product_id=product_id, author_id=user.id, reason=body.reason)
    db.add(report)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Você já denunciou este anúncio") from None
    return {"id": report.id, "status": report.status}


@router.get("/photos/{photo_id}")
def get_photo(photo_id: str, db: Session = Depends(get_db)):
    photo = db.get(m.ProductPhoto, photo_id)
    if not photo:
        raise HTTPException(404, "Foto não encontrada")
    return Response(
        photo.content, media_type="image/jpeg", headers={"Cache-Control": "public, max-age=86400"}
    )
