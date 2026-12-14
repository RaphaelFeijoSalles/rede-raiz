import os
import tempfile
from datetime import date, timedelta

import pytest
from fastapi.testclient import TestClient

_test_directory = tempfile.TemporaryDirectory()
# A separate CI job exercises the same contracts on disposable PostgreSQL.
_test_postgres = os.getenv("RR_TEST_POSTGRES_URL")
if _test_postgres:
    from sqlalchemy.engine import make_url

    _url = make_url(_test_postgres)
    assert _url.host in ("localhost", "127.0.0.1") and _url.database == "rede_raiz_test"
os.environ["DATABASE_URL"] = _test_postgres or "sqlite:///" + _test_directory.name + "/test.db"
from app.database import Base, engine  # noqa: E402 - configure isolated database before importing app
from app.main import app  # noqa: E402


@pytest.fixture(autouse=True)
def clean_database():
    from app.security import _attempts

    _attempts.clear()
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    yield


def account(name, phone):
    c = TestClient(app)
    r = c.post(
        "/api/auth/register",
        json={
            "name": name,
            "phone": phone,
            "password": "StrongPass123!",
            "consent": True,
            "location": "Londrina",
        },
    )
    assert r.status_code == 201, r.text
    c.headers["X-CSRF-Token"] = r.json()["csrf_token"]
    return c


def test_complete_exchange_private_profiles_and_csrf():
    seller = account("João", "43999990101")
    buyer = account("Maria", "43999990102")
    body = dict(
        title="Sementes de milho",
        description="Sementes para cultivo",
        category="Sementes",
        mode="troca",
        image="/products/milho.jpg",
        location="Londrina",
        exchange_for="Feijão",
        payment_methods="",
    )
    r = seller.post("/api/products", json=body)
    assert r.status_code == 201, r.text
    product = r.json()
    assert buyer.get("/api/products?q=sementes").json()[0]["id"] == product["id"]
    assert "phone" not in buyer.get("/api/people").json()[0]
    proposal = buyer.post(
        "/api/proposals", json={"product_id": product["id"], "offer": "Feijão", "delivery": "retirada"}
    ).json()
    pid = proposal["id"]
    assert buyer.post(f"/api/proposals/{pid}/action", json={"action": "accept"}).status_code == 403
    assert seller.post(f"/api/proposals/{pid}/action", json={"action": "accept"}).json()["status"] == "aceita"
    assert buyer.post(f"/api/proposals/{pid}/action", json={"action": "confirm"}).json()["status"] == "aceita"
    assert (
        seller.post(f"/api/proposals/{pid}/action", json={"action": "confirm"}).json()["status"]
        == "concluida"
    )
    assert (
        buyer.post(f"/api/proposals/{pid}/review", json={"rating": 5, "comment": "Ótima troca"}).status_code
        == 201
    )
    assert (
        buyer.post(f"/api/proposals/{pid}/review", json={"rating": 5, "comment": "Outra"}).status_code == 409
    )
    buyer.post(f"/api/proposals/{pid}/messages", json={"text": "Obrigada!"})
    buyer.post(f"/api/proposals/{pid}/action", json={"action": "close"})
    assert buyer.post(f"/api/proposals/{pid}/messages", json={"text": "Mensagem"}).status_code == 409
    assert len(buyer.get(f"/api/proposals/{pid}/messages").json()) == 1
    buyer.post(f"/api/proposals/{pid}/action", json={"action": "reopen"})
    assert buyer.post(f"/api/proposals/{pid}/messages", json={"text": "Reaberta"}).status_code == 201
    seller_id = seller.get("/api/auth/me").json()["user"]["id"]
    public = buyer.get(f"/api/people/{seller_id}").json()
    assert public["rating"] == 5 and public["review_count"] == 1
    assert "phone" not in public
    del buyer.headers["X-CSRF-Token"]
    assert buyer.patch("/api/auth/profile", json={"name": "X", "location": "Y"}).status_code == 403


def test_loans_prices_and_validation():
    seller = account("Ana", "43999990103")
    buyer = account("Bia", "43999990104")
    body = dict(
        title="Enxada",
        description="Ferramenta para empréstimo",
        category="Ferramentas",
        mode="emprestimo",
        image="/products/enxada.jpg",
        location="Londrina",
        return_date=(date.today() + timedelta(days=30)).isoformat(),
    )
    p = seller.post("/api/products", json=body).json()
    assert (
        buyer.post(
            "/api/delivery/quote", json={"product_id": p["id"], "delivery": "local", "cep": "86000-000"}
        ).json()["total_cents"]
        == 500
    )
    pid = buyer.post(
        "/api/proposals",
        json={
            "product_id": p["id"],
            "delivery": "retirada",
            "return_date": (date.today() + timedelta(days=30)).isoformat(),
        },
    ).json()["id"]
    seller.post(f"/api/proposals/{pid}/action", json={"action": "accept"})
    buyer.post(f"/api/proposals/{pid}/action", json={"action": "confirm"})
    assert (
        seller.post(f"/api/proposals/{pid}/action", json={"action": "confirm"}).json()["status"]
        == "emprestado"
    )
    seller.post(f"/api/proposals/{pid}/action", json={"action": "request_return"})
    buyer.post(f"/api/proposals/{pid}/action", json={"action": "confirm_return"})
    assert (
        seller.post(f"/api/proposals/{pid}/action", json={"action": "confirm_return"}).json()["status"]
        == "devolvido"
    )
    assert buyer.get("/api/products?q=emprestimo").status_code == 200
    body["image"] = "https://evil.example/image"
    assert seller.post("/api/products", json=body).status_code == 422


def test_auth_session_rotation_password_and_logout():
    c = account("Clara", "43999990201")
    original_cookie = c.cookies.get("rr_session")
    assert c.get("/api/auth/me").json()["user"]["phone"] == "43999990201"
    from sqlalchemy import select

    from app.database import SessionLocal
    from app.models import Session as LoginSession
    from app.models import User

    with SessionLocal() as db:
        stored = db.scalar(select(LoginSession).where(LoginSession.token_hash == original_cookie))
        assert stored is None
        user = db.scalar(select(User).where(User.phone == "43999990201"))
        assert user.password_hash.startswith("$argon2id$")
    other = TestClient(app)
    r = other.post("/api/auth/login", json={"phone": "(43) 99999-0201", "password": "StrongPass123!"})
    assert r.status_code == 200
    other.headers["X-CSRF-Token"] = r.json()["csrf_token"]
    assert (
        c.post(
            "/api/auth/password", json={"current_password": "wrong", "new_password": "ChangedPass123!"}
        ).status_code
        == 400
    )
    assert (
        c.post(
            "/api/auth/password",
            json={"current_password": "StrongPass123!", "new_password": "ChangedPass123!"},
        ).status_code
        == 200
    )
    assert other.get("/api/auth/me").json()["user"] is None
    assert c.post("/api/auth/logout").json() == {"ok": True}
    assert c.cookies.get("rr_session") is None
    assert c.get("/api/auth/me").json()["user"] is None
    assert (
        TestClient(app)
        .post("/api/auth/login", json={"phone": "43999990201", "password": "StrongPass123!"})
        .status_code
        == 401
    )


def test_filter_accents_price_cents_permissions_reports():
    seller = account("Davi", "43999990202")
    buyer = account("Eva", "43999990203")
    body = dict(
        title="Feijão orgânico",
        description="Feijão selecionado na colheita",
        category="Alimentos",
        mode="venda",
        price_cents=1234,
        image="/products/feijao.jpg",
        location="Cambé",
    )
    p = seller.post("/api/products", json=body).json()
    assert seller.get("/api/products?q=FEIJAO&min_price=1234&max_price=1234").json()[0]["id"] == p["id"]
    assert seller.get("/api/products?q=FEIJAO&min_price=1235").json() == []
    assert seller.get("/api/products?q=CAMBE").json()[0]["id"] == p["id"]
    assert buyer.patch(f"/api/products/{p['id']}", json={"price_cents": 1}).status_code == 403
    assert seller.patch(f"/api/products/{p['id']}", json={"price_cents": 1300}).json()["price_cents"] == 1300
    assert buyer.post(
        "/api/delivery/quote", json={"product_id": p["id"], "delivery": "outra", "cep": "86000-000"}
    ).json() == {"product_cents": 1300, "delivery_cents": 1200, "total_cents": 2500, "simulated": True}
    assert (
        buyer.post(f"/api/products/{p['id']}/report", json={"reason": "Informações incorretas"}).json()[
            "status"
        ]
        == "recebida"
    )
    assert buyer.get(f"/api/products/{p['id']}").json()["status"] == "disponivel"
    assert seller.delete(f"/api/products/{p['id']}").status_code == 200
    assert seller.get("/api/products?q=orgânico").json() == []
    assert seller.get("/api/products?mine=true").json()[-1]["status"] == "arquivado"
    assert TestClient(app).get("/api/products?mine=true").status_code == 401


def test_validation_origin_body_limit_and_cookie_flags():
    c = TestClient(app)
    payload = {
        "name": "Aline",
        "phone": "43999990204",
        "password": "StrongPass123!",
        "consent": True,
        "location": "Londrina",
    }
    assert (
        c.post("/api/auth/register", json=payload, headers={"Origin": "https://evil.example"}).status_code
        == 403
    )
    assert (
        c.post("/api/auth/register", json=payload, headers={"Sec-Fetch-Site": "cross-site"}).status_code
        == 403
    )
    invalid = dict(payload, consent=False)
    assert c.post("/api/auth/register", json=invalid).status_code == 422
    assert (
        c.post(
            "/api/auth/register", content="x" * 32769, headers={"Content-Type": "application/json"}
        ).status_code
        == 413
    )
    result = c.post("/api/auth/register", json=payload)
    assert "HttpOnly" in result.headers["set-cookie"]
    assert "SameSite=lax" in result.headers["set-cookie"]
    assert c.post("/api/products", json={}).status_code == 403
    c.headers["X-CSRF-Token"] = result.json()["csrf_token"]
    assert (
        c.post(
            "/api/products",
            json={
                "title": "Produto",
                "description": "cocaína",
                "category": "Outros",
                "mode": "doacao",
                "location": "Cidade",
            },
        ).status_code
        == 422
    )
    assert c.get("/api/products?sort=invalid").status_code == 422
    assert c.post("/api/auth/register", json=payload).status_code == 409


def test_private_proposals_and_unique_reviews():
    seller = account("Francisca", "43999990205")
    buyer = account("Gabriela", "43999990206")
    outsider = account("Helena", "43999990207")
    product = seller.post(
        "/api/products",
        json={
            "title": "Mandioca",
            "description": "Mandioca fresca",
            "category": "Alimentos",
            "mode": "doacao",
            "location": "Londrina",
        },
    ).json()
    pid = buyer.post("/api/proposals", json={"product_id": product["id"], "delivery": "retirada"}).json()[
        "id"
    ]
    assert outsider.get(f"/api/proposals/{pid}").status_code == 403
    assert outsider.get(f"/api/proposals/{pid}/messages").status_code == 403
    assert outsider.get("/api/proposals").json() == []
    assert buyer.post(f"/api/proposals/{pid}/review", json={"rating": 5}).status_code == 409
    assert buyer.post(f"/api/proposals/{pid}/action", json={"action": "confirm"}).status_code == 409
    seller.post(f"/api/proposals/{pid}/action", json={"action": "accept"})
    assert seller.delete(f"/api/products/{product['id']}").status_code == 409
    buyer.post(f"/api/proposals/{pid}/action", json={"action": "cancel"})
    assert seller.get(f"/api/products/{product['id']}").json()["status"] == "disponivel"
    assert seller.post(f"/api/proposals/{pid}/action", json={"action": "confirm"}).status_code == 409


def test_competing_accepts_and_confirms_are_serialized():
    from concurrent.futures import ThreadPoolExecutor

    seller = account("Iara", "43999990208")
    buyer = account("Julia", "43999990209")
    other = account("Lia", "43999990210")
    product = seller.post(
        "/api/products",
        json={
            "title": "Milho fresco",
            "description": "Espigas recém colhidas",
            "category": "Alimentos",
            "mode": "venda",
            "price_cents": 500,
            "location": "Londrina",
        },
    ).json()
    pids = [
        c.post("/api/proposals", json={"product_id": product["id"], "delivery": "retirada"}).json()["id"]
        for c in (buyer, other)
    ]

    def accept(pid):
        return seller.post(f"/api/proposals/{pid}/action", json={"action": "accept"}).status_code

    with ThreadPoolExecutor(max_workers=2) as pool:
        statuses = list(pool.map(accept, pids))
    assert sorted(statuses) == [200, 409]
    pid = pids[statuses.index(200)]
    winner = (buyer, other)[statuses.index(200)]

    def confirm(c):
        return c.post(f"/api/proposals/{pid}/action", json={"action": "confirm"}).status_code

    with ThreadPoolExecutor(max_workers=2) as pool:
        assert list(pool.map(confirm, (seller, winner))) == [200, 200]
    proposal = winner.get(f"/api/proposals/{pid}").json()
    assert proposal["status"] == "concluida"
    assert proposal["buyer_confirmed"] and proposal["seller_confirmed"]


def test_login_rate_limit():
    from app.security import _attempts

    _attempts.clear()
    c = TestClient(app)
    for _ in range(8):
        assert (
            c.post("/api/auth/login", json={"phone": "43999990999", "password": "wrong"}).status_code == 401
        )
    assert c.post("/api/auth/login", json={"phone": "43999990999", "password": "wrong"}).status_code == 429
    _attempts.clear()


def test_cancellation_blocked_after_first_confirmation():
    seller = account("Márcia", "43999990211")
    buyer = account("Nádia", "43999990212")
    product = seller.post(
        "/api/products",
        json={
            "title": "Mandioca",
            "description": "Mandioca fresca",
            "category": "Alimentos",
            "mode": "doacao",
            "location": "Londrina",
        },
    ).json()
    pid = buyer.post("/api/proposals", json={"product_id": product["id"], "delivery": "retirada"}).json()[
        "id"
    ]
    seller.post(f"/api/proposals/{pid}/action", json={"action": "accept"})
    buyer.post(f"/api/proposals/{pid}/action", json={"action": "confirm"})
    for actor in (seller, buyer):
        assert actor.post(f"/api/proposals/{pid}/action", json={"action": "cancel"}).status_code == 409
    assert seller.get(f"/api/products/{product['id']}").json()["status"] == "reservado"
    assert (
        seller.post(f"/api/proposals/{pid}/action", json={"action": "confirm"}).json()["status"]
        == "concluida"
    )


def test_loan_future_dates_and_positive_sale_price():
    from datetime import date, timedelta

    seller = account("Olívia", "43999990213")
    buyer = account("Paula", "43999990214")
    body = {
        "title": "Enxada",
        "description": "Ferramenta para horta",
        "category": "Ferramentas",
        "mode": "emprestimo",
        "location": "Londrina",
    }
    assert seller.post("/api/products", json=body).status_code == 422
    for invalid in ((date.today() - timedelta(days=1)).isoformat(), date.today().isoformat()):
        assert seller.post("/api/products", json=body | {"return_date": invalid}).status_code == 422
    tomorrow = (date.today() + timedelta(days=1)).isoformat()
    product = seller.post("/api/products", json=body | {"return_date": tomorrow}).json()
    assert seller.patch(f"/api/products/{product['id']}", json={"return_date": None}).status_code == 422
    request = {"product_id": product["id"], "delivery": "retirada"}
    assert buyer.post("/api/proposals", json=request).status_code == 422
    assert (
        buyer.post("/api/proposals", json=request | {"return_date": date.today().isoformat()}).status_code
        == 422
    )
    assert buyer.post("/api/proposals", json=request | {"return_date": tomorrow}).status_code == 201
    assert seller.post("/api/products", json=body | {"mode": "venda", "price_cents": 0}).status_code == 422


def test_delivery_requires_cep_for_local_and_other_only():
    seller = account("Rita", "43999990215")
    product = seller.post(
        "/api/products",
        json={
            "title": "Arroz",
            "description": "Arroz da colheita",
            "category": "Alimentos",
            "mode": "venda",
            "price_cents": 500,
            "location": "Londrina",
        },
    ).json()
    for delivery in ("local", "outra"):
        assert (
            seller.post(
                "/api/delivery/quote", json={"product_id": product["id"], "delivery": delivery}
            ).status_code
            == 422
        )
        assert (
            seller.post(
                "/api/delivery/quote", json={"product_id": product["id"], "delivery": delivery, "cep": "123"}
            ).status_code
            == 422
        )
        assert (
            seller.post(
                "/api/delivery/quote",
                json={"product_id": product["id"], "delivery": delivery, "cep": "86000-000"},
            ).status_code
            == 200
        )
    assert (
        seller.post(
            "/api/delivery/quote", json={"product_id": product["id"], "delivery": "retirada"}
        ).status_code
        == 200
    )


def test_malformed_non_ascii_csrf_returns_forbidden():
    client = account("Carla", "43999990777")
    response = client.post("/api/auth/logout", headers={b"X-CSRF-Token": b"\xe9"})
    assert response.status_code == 403
    assert response.json()["detail"] == "Token de segurança inválido. Atualize a página."


def test_hosted_demo_seed_is_idempotent_and_has_no_known_password(monkeypatch):
    from app.seed import main

    monkeypatch.setenv("RR_ENV", "production")
    monkeypatch.setenv("RR_DEMO_CATALOG", "1")
    main()
    main()
    client = TestClient(app)
    products = client.get("/api/products").json()
    assert len(products) == 7
    assert all("Exemplo fictício" in p["description"] for p in products)
    assert (
        client.post("/api/auth/login", json={"phone": "43999990001", "password": "AnaDemo123!"}).status_code
        == 401
    )


def test_real_photo_upload_and_ownership():
    import base64
    import io

    from PIL import Image

    seller = account("Anunciante", "43999991101")
    buyer = account("Vizinho", "43999991102")
    image = io.BytesIO()
    Image.new("RGB", (64, 64), "green").save(image, "PNG")
    payload = dict(
        title="Milho da horta",
        description="Colhido nesta semana",
        category="Alimentos",
        mode="venda",
        price_cents=600,
        location="Londrina",
        photo_data=base64.b64encode(image.getvalue()).decode(),
    )
    result = seller.post("/api/products", json=payload)
    assert result.status_code == 201, result.text
    product = result.json()
    assert "photo_data" not in product
    assert seller.get("/api/products?region=londrina&sort=newest").json()[0]["id"] == product["id"]
    assert seller.get("/api/products?region=curitiba").json() == []
    image_url = product["image"]
    response = TestClient(app).get(image_url)
    assert response.status_code == 200
    assert response.headers["content-type"] == "image/jpeg"
    assert Image.open(io.BytesIO(response.content)).format == "JPEG"
    assert (
        buyer.post(
            "/api/products",
            json={k: v for k, v in payload.items() if k != "photo_data"} | {"image": image_url},
        ).status_code
        == 403
    )
    assert seller.patch(f"/api/products/{product['id']}", json={"photo_data": "invalid!"}).status_code == 422
    assert (
        seller.patch(f"/api/products/{product['id']}", json={"title": "Milho novo"}).json()["image"]
        == image_url
    )
    offer = buyer.post("/api/proposals", json={"product_id": product["id"]})
    assert offer.status_code == 201
    assert offer.json()["product_image"] == image_url
    assert buyer.post("/api/proposals", json={"product_id": product["id"]}).status_code == 409


def test_extended_hosted_demo_is_idempotent(monkeypatch):
    from sqlalchemy import func, select

    from app.database import SessionLocal
    from app.models import Message, Product, Proposal, Review, User
    from app.seed import main

    monkeypatch.setenv("RR_ENV", "production")
    monkeypatch.setenv("RR_DEMO_CATALOG", "1")
    monkeypatch.setenv("RR_DEMO_SCENARIO", "1")
    monkeypatch.setenv("RR_DEMO_ANA_PASSWORD", "OnlyForFixture123!")
    main()
    main()
    with SessionLocal() as db:
        for model, count in [(User, 6), (Product, 19), (Proposal, 5), (Message, 9), (Review, 2)]:
            assert db.scalar(select(func.count()).select_from(model)) == count
        assert set(db.scalars(select(Proposal.status))) == {
            "enviada",
            "aceita",
            "concluida",
            "emprestado",
            "recusada",
        }
        assert (
            db.scalar(select(func.count()).select_from(Product).where(Product.status == "disponivel")) == 16
        )

    client = TestClient(app, base_url="https://testserver")
    response = client.post("/api/auth/login", json={"phone": "43999990001", "password": "OnlyForFixture123!"})
    assert response.status_code == 200
    assert len(client.get("/api/proposals").json()) == 3
