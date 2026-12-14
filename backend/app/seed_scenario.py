"""Extra fictional marketplace activity for an explicitly enabled hosted demo."""

import secrets
from datetime import date, timedelta

from .models import Message, Product, Proposal, Review, User, now
from .security import hasher
from .services import quote, transition


def populate_scenario(db, ana, maria):
    people = [ana, maria]
    for index, name, location in [
        (3, "João da Horta", "Londrina, PR"),
        (4, "Clara", "Ibiporã, PR"),
        (5, "Pedro", "Rolândia, PR"),
        (6, "Lúcia", "Cambé, PR"),
    ]:
        user = User(
            name=f"{name} (demo)",
            phone=f"439999900{index:02d}",
            location=location,
            password_hash=hasher.hash(secrets.token_urlsafe(32)),
        )
        db.add(user)
        people.append(user)
    db.flush()

    # Owner, title, category, modality, price in cents, gallery image, exchange.
    samples = [
        (2, "Cesta de verduras da horta", "Alimentos", "venda", 1800, "comunidade", ""),
        (3, "Mudas de temperos", "Sementes", "troca", None, "comunidade", "Mudas de alface"),
        (4, "Saco de milho para galinhas", "Alimentos", "venda", 2200, "milho", ""),
        (5, "Mandioca da colheita de hoje", "Alimentos", "doacao", None, "mandioca", ""),
        (0, "Feijão preto selecionado", "Alimentos", "venda", 1400, "feijao", ""),
        (1, "Enxada para a horta comunitária", "Ferramentas", "emprestimo", None, "enxada", ""),
        (2, "Sementes para o próximo plantio", "Sementes", "troca", None, "milho", "Feijão crioulo"),
        (3, "Arroz em pacote de 2 kg", "Alimentos", "venda", 1600, "arroz", ""),
        (4, "Vasos e recipientes para mudas", "Outros", "doacao", None, "comunidade", ""),
        (5, "Espigas de milho verde", "Alimentos", "venda", 900, "milho", ""),
        (0, "Sementes de feijão para troca", "Sementes", "troca", None, "feijao", "Sementes de milho"),
        (1, "Mandioca descascada", "Alimentos", "venda", 1000, "mandioca", ""),
    ]
    products = []
    for owner, title, category, mode, price, image, exchange in samples:
        user = people[owner]
        product = Product(
            owner_id=user.id,
            title=title,
            description=f"Exemplo fictício para demonstração. {title}. Combine a retirada pelo chat.",
            category=category,
            mode=mode,
            price_cents=price,
            image=f"/products/{image}.jpg",
            location=user.location,
            distance_km=3 + owner * 2,
            exchange_for=exchange,
            return_date=(date.today() + timedelta(days=30)).isoformat()
            if mode == "emprestimo"
            else None,
            payment_methods="Pix ou dinheiro" if mode == "venda" else "",
        )
        db.add(product)
        products.append(product)
    db.flush()

    def agreement(index, buyer_index, actions, offer, messages):
        product = products[index]
        buyer = people[buyer_index]
        seller = db.get(User, product.owner_id)
        amounts = quote(product, "retirada")
        amounts.pop("simulated")
        proposal = Proposal(
            product_id=product.id,
            product_title=product.title,
            product_image=product.image,
            mode=product.mode,
            buyer_id=buyer.id,
            seller_id=seller.id,
            offer=offer,
            delivery="retirada",
            meeting_place="Retirada a combinar na comunidade (simulação)",
            return_date=product.return_date,
            **amounts,
        )
        db.add(proposal)
        db.flush()
        for action, role in actions:
            transition(db, proposal, action, buyer if role == "buyer" else seller)
        for offset, (role, message) in enumerate(messages):
            db.add(
                Message(
                    proposal_id=proposal.id,
                    author_id=buyer.id if role == "buyer" else seller.id,
                    text=message,
                    created_at=now() - timedelta(minutes=60 - offset * 5),
                )
            )
        return proposal, buyer, seller

    agreement(
        1,
        0,
        [],
        "Posso oferecer mudas de alface.",
        [("buyer", "Olá! Ainda tem mudas de temperos?")],
    )
    agreement(
        0,
        1,
        [("accept", "seller")],
        "",
        [
            ("buyer", "Gostaria de reservar uma cesta."),
            ("seller", "Combinado! Podemos marcar a retirada."),
        ],
    )
    completed, buyer, seller = agreement(
        4,
        1,
        [("accept", "seller"), ("confirm", "buyer"), ("confirm", "seller")],
        "",
        [
            ("buyer", "Posso retirar amanhã?"),
            ("seller", "Sim, o feijão está separado."),
            ("buyer", "Recebi tudo certinho. Obrigada!"),
        ],
    )
    db.add_all(
        [
            Review(
                proposal_id=completed.id,
                author_id=buyer.id,
                recipient_id=seller.id,
                rating=5,
                comment="Produto bem separado e ótima comunicação.",
            ),
            Review(
                proposal_id=completed.id,
                author_id=seller.id,
                recipient_id=buyer.id,
                rating=5,
                comment="Retirada combinada e pontual.",
            ),
        ]
    )
    agreement(
        5,
        0,
        [("accept", "seller"), ("confirm", "buyer"), ("confirm", "seller")],
        "",
        [
            ("buyer", "Preciso da enxada para preparar a horta."),
            ("seller", "Tudo certo. Combine a devolução até a data indicada."),
        ],
    )
    agreement(
        3,
        2,
        [("reject", "seller")],
        "",
        [("seller", "Não consigo separar neste horário. Podemos combinar outra vez.")],
    )
