from datetime import datetime

from pydantic import BaseModel


class StylePreferences(BaseModel):
    formality: str = "semi-formal"
    vocabulary_level: str = "professional"
    preferred_phrases: list[str] = []
    domain_keywords: list[str] = []
    response_length: str = "medium"


class UserCreate(BaseModel):
    name: str
    native_language: str = "tr"
    english_level: str = "intermediate"
    role: str | None = None
    company: str | None = None
    style_preferences: StylePreferences | None = None


class UserUpdate(BaseModel):
    name: str | None = None
    native_language: str | None = None
    english_level: str | None = None
    role: str | None = None
    company: str | None = None


class StyleUpdate(BaseModel):
    style_preferences: StylePreferences


class UserOut(BaseModel):
    id: str
    name: str
    native_language: str
    english_level: str
    role: str | None
    company: str | None
    style_preferences: dict | None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
