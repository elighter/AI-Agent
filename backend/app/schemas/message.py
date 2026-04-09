from datetime import datetime

from pydantic import BaseModel


class MessageOut(BaseModel):
    id: str
    session_id: str
    sender: str
    content: str
    message_type: str
    is_question: bool
    target: str | None
    timestamp: datetime

    model_config = {"from_attributes": True}


class ResponseGenerateRequest(BaseModel):
    session_id: str
    context: str
    user_id: str


class ResponseSuggestion(BaseModel):
    text: str
    style: str
    confidence: float = 0.0
