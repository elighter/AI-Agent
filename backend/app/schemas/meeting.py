from datetime import datetime

from pydantic import BaseModel


class AgendaItem(BaseModel):
    topic: str
    duration: int | None = None
    notes: str | None = None


class ParticipantInfo(BaseModel):
    name: str
    role: str | None = None


class MeetingCreate(BaseModel):
    user_id: str
    title: str
    meeting_type: str | None = None
    agenda: list[AgendaItem] | None = None
    participants: list[ParticipantInfo] | None = None
    context: str | None = None
    scheduled_at: datetime | None = None


class MeetingUpdate(BaseModel):
    title: str | None = None
    meeting_type: str | None = None
    agenda: list[AgendaItem] | None = None
    participants: list[ParticipantInfo] | None = None
    context: str | None = None
    scheduled_at: datetime | None = None


class MeetingOut(BaseModel):
    id: str
    user_id: str
    title: str
    meeting_type: str | None
    agenda: list | None
    participants: list | None
    context: str | None
    scheduled_at: datetime | None
    created_at: datetime

    model_config = {"from_attributes": True}


class MockSessionCreate(BaseModel):
    user_id: str
    meeting_id: str | None = None
    template: str | None = None
    difficulty: str = "medium"
    title: str | None = None
    agenda: list[AgendaItem] | None = None
    context: str | None = None


class MockSessionOut(BaseModel):
    id: str
    meeting_id: str | None
    user_id: str
    template: str | None
    difficulty: str
    status: str
    ai_participants: list | None
    started_at: datetime | None
    ended_at: datetime | None
    created_at: datetime

    model_config = {"from_attributes": True}
