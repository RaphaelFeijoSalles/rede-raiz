import re
from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, StrictBool, field_validator, model_validator

Category = Literal["Sementes", "Alimentos", "Ferramentas", "Outros"]
Mode = Literal["venda", "troca", "emprestimo", "doacao"]
Delivery = Literal["retirada", "local", "outra"]
Status = Literal["disponivel", "reservado", "indisponivel", "arquivado"]


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class Register(Input):
    name: str = Field(min_length=2, max_length=100)
    phone: str = Field(min_length=10, max_length=20)
    password: str = Field(min_length=8, max_length=128)
    consent: StrictBool
    location: str = Field(min_length=2, max_length=160)

    @field_validator("phone")
    @classmethod
    def phone_valid(cls, v):
        if not re.fullmatch(r"[+()\d\s-]+", v):
            raise ValueError("Telefone inválido")
        digits = re.sub(r"\D", "", v)
        if not 10 <= len(digits) <= 15:
            raise ValueError("Telefone inválido")
        return digits

    @field_validator("consent")
    @classmethod
    def consent_valid(cls, v):
        if not v:
            raise ValueError("Consentimento obrigatório")
        return v


class Login(Input):
    phone: str = Field(min_length=1, max_length=20)
    password: str = Field(min_length=1, max_length=128)

    @field_validator("phone")
    @classmethod
    def normalize(cls, v):
        return re.sub(r"\D", "", v)


class Profile(Input):
    name: str = Field(min_length=2, max_length=100)
    location: str = Field(min_length=2, max_length=160)


class Password(Input):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=8, max_length=128)


class ProductInput(Input):
    title: str = Field(min_length=2, max_length=120)
    description: str = Field(min_length=2, max_length=3000)
    category: Category
    mode: Mode
    price_cents: int | None = Field(default=None, ge=1, le=100000000, strict=True)
    image: str = "/products/comunidade.jpg"
    photo_data: str | None = Field(default=None, max_length=2800000, exclude=True)
    location: str = Field(min_length=2, max_length=160)
    status: Status = "disponivel"
    exchange_for: str = Field(default="", max_length=500)
    return_date: date | None = None
    payment_methods: str = Field(default="", max_length=160)

    @field_validator("image")
    @classmethod
    def image_valid(cls, v):
        if re.fullmatch(r"/api/photos/[0-9a-f]{32}", v):
            return v
        if v not in {
            f"/products/{name}.jpg"
            for name in ("milho", "feijao", "arroz", "enxada", "mandioca", "comunidade")
        }:
            raise ValueError("Escolha uma imagem da galeria")
        return v

    @model_validator(mode="after")
    def price_valid(self):
        if self.mode == "venda" and self.price_cents is None:
            raise ValueError("Informe o preço em centavos")
        if self.mode != "venda":
            self.price_cents = None
        if self.mode == "emprestimo" and (not self.return_date or self.return_date <= date.today()):
            raise ValueError("Empréstimos exigem uma data futura de devolução")
        return self


class ProductPatch(Input):
    title: str | None = Field(default=None, min_length=2, max_length=120)
    description: str | None = Field(default=None, min_length=2, max_length=3000)
    category: Category | None = None
    mode: Mode | None = None
    price_cents: int | None = Field(default=None, ge=1, le=100000000, strict=True)
    image: str | None = None
    photo_data: str | None = Field(default=None, max_length=2800000)
    location: str | None = Field(default=None, min_length=2, max_length=160)
    status: Status | None = None
    exchange_for: str | None = Field(default=None, max_length=500)
    return_date: date | None = None
    payment_methods: str | None = Field(default=None, max_length=160)


class Quote(Input):
    product_id: int = Field(gt=0)
    delivery: Delivery = "retirada"
    cep: str = Field(default="", max_length=9)

    @model_validator(mode="after")
    def cep_valid(self):
        if self.cep and not re.fullmatch(r"\d{5}-?\d{3}", self.cep):
            raise ValueError("CEP inválido")
        if self.delivery in ("local", "outra") and not self.cep:
            raise ValueError("Informe o CEP para entrega")
        return self


class ProposalInput(Quote):
    offer: str = Field(default="", max_length=2000)
    meeting_place: str = Field(default="", max_length=300)
    meeting_at: str = Field(default="", max_length=40)
    return_date: date | None = None

    @field_validator("return_date")
    @classmethod
    def future_return_date(cls, v):
        if v is not None and v <= date.today():
            raise ValueError("Informe uma data futura de devolução")
        return v

    @field_validator("meeting_at")
    @classmethod
    def meeting_valid(cls, v):
        if v:
            datetime.fromisoformat(v)
        return v


class Action(Input):
    action: Literal[
        "accept", "reject", "cancel", "confirm", "request_return", "confirm_return", "close", "reopen"
    ]


class MessageInput(Input):
    text: str = Field(min_length=1, max_length=2000)


class ReviewInput(Input):
    rating: int = Field(ge=1, le=5, strict=True)
    comment: str = Field(default="", max_length=1000)


class ReportInput(Input):
    reason: str = Field(min_length=5, max_length=1000)
