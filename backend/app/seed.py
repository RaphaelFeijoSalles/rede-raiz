"""Explicit demo fixture: RR_DEMO=1 python -m app.seed (after alembic upgrade head)."""

import os
import secrets
from datetime import date, timedelta

from sqlalchemy import select

from .database import SessionLocal
from .models import Product, User
from .security import hasher


def main():
    hosted = os.getenv("RR_DEMO_CATALOG") == "1"
    if not hosted and (os.getenv("RR_DEMO") != "1" or os.getenv("RR_ENV") == "production"):
        raise SystemExit("Seed disponível somente com RR_DEMO=1 e fora de produção.")
    scenario = hosted and os.getenv("RR_DEMO_SCENARIO") == "1"
    ana_password = os.getenv("RR_DEMO_ANA_PASSWORD") if scenario else None
    maria_password = os.getenv("RR_DEMO_MARIA_PASSWORD") if scenario else None
    if any(value and not 12 <= len(value) <= 128 for value in (ana_password, maria_password)):
        raise SystemExit("Senhas de demonstração devem ter entre 12 e 128 caracteres.")
    with SessionLocal() as db:
        if db.scalar(select(User.id).limit(1)):
            if hosted:
                print("Banco já contém usuários; catálogo de demonstração não alterado.")
                return
            raise SystemExit("Banco não está vazio; seed não altera dados existentes.")
        ana = User(
            name="Dona Ana (demo)" if hosted else "Dona Ana",
            phone="43999990001",
            password_hash=hasher.hash(
                (ana_password or secrets.token_urlsafe(32)) if hosted else "AnaDemo123!"
            ),
            location="Londrina, PR",
        )
        maria = User(
            name="Maria (demo)" if hosted else "Maria",
            phone="43999990002",
            password_hash=hasher.hash(
                (maria_password or secrets.token_urlsafe(32)) if hosted else "MariaDemo123!"
            ),
            location="Cambé, PR",
        )
        db.add_all([ana, maria])
        db.flush()
        samples = [
            (
                ana,
                "Sementes de milho crioulo",
                "Sementes selecionadas para plantio, colheita da família.",
                "Sementes",
                "troca",
                None,
                "milho",
                3,
                "Feijão ou sementes de hortaliças",
                None,
            ),
            (
                maria,
                "Feijão da colheita",
                "Feijão fresco, pacote de um quilo.",
                "Alimentos",
                "venda",
                1200,
                "feijao",
                8,
                "",
                None,
            ),
            (
                ana,
                "Arroz do sítio",
                "Arroz para o almoço da família, pacote de um quilo.",
                "Alimentos",
                "venda",
                800,
                "arroz",
                3,
                "",
                None,
            ),
            (
                ana,
                "Enxada para emprestar",
                "Ferramenta para pequenos cuidados na horta.",
                "Ferramentas",
                "emprestimo",
                None,
                "enxada",
                3,
                "",
                (date.today() + timedelta(days=45)).isoformat(),
            ),
            (
                ana,
                "Mandioca para compartilhar",
                "Mandioca fresca disponível para doação.",
                "Alimentos",
                "doacao",
                None,
                "mandioca",
                3,
                "",
                None,
            ),
            (
                ana,
                "Milho verde",
                "Espigas frescas da produção familiar.",
                "Alimentos",
                "venda",
                600,
                "milho",
                3,
                "",
                None,
            ),
            (
                maria,
                "Sementes de feijão",
                "Sementes crioulas para trocar com a comunidade.",
                "Sementes",
                "troca",
                None,
                "feijao",
                8,
                "Sementes de milho",
                None,
            ),
        ]
        for (
            user,
            title,
            description,
            category,
            mode,
            price,
            image,
            distance,
            exchange_for,
            return_date,
        ) in samples:
            db.add(
                Product(
                    owner_id=user.id,
                    title=title,
                    description=("Exemplo fictício para demonstração. " + description)
                    if hosted
                    else description,
                    category=category,
                    mode=mode,
                    price_cents=price,
                    image=f"/products/{image}.jpg",
                    location=user.location,
                    distance_km=distance,
                    exchange_for=exchange_for,
                    return_date=return_date,
                    payment_methods="Pix ou dinheiro" if mode == "venda" else "",
                )
            )
        if scenario:
            from .seed_scenario import populate_scenario

            populate_scenario(db, ana, maria)
        db.commit()
    print("Cenário fictício criado." if scenario else "Demonstração criada: 2 pessoas e 7 anúncios.")


if __name__ == "__main__":
    main()
