from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.meeting import Meeting, MockSession
from app.models.message import Message
from app.models.user import User
from app.schemas.meeting import MockSessionCreate, MockSessionOut
from app.schemas.message import MessageOut
from app.services.mock_engine import mock_engine

router = APIRouter()


@router.get("/templates")
async def list_templates():
    return mock_engine.get_templates()


@router.get("/templates/{template_key}")
async def get_template(template_key: str):
    template = mock_engine.get_template(template_key)
    if not template:
        raise HTTPException(status_code=404, detail="Template not found")
    return template


@router.post("/sessions", response_model=MockSessionOut)
async def create_mock_session(data: MockSessionCreate, db: AsyncSession = Depends(get_db)):
    user = await db.get(User, data.user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    meeting_id = data.meeting_id
    if not meeting_id and data.title:
        meeting = Meeting(
            user_id=data.user_id,
            title=data.title,
            meeting_type=data.template,
            agenda=[item.model_dump() for item in data.agenda] if data.agenda else None,
            context=data.context,
        )
        db.add(meeting)
        await db.flush()
        meeting_id = meeting.id

    template_key = data.template or "international_it_group"
    template = mock_engine.get_template(template_key)
    participants = template["default_participants"] if template else []

    session = MockSession(
        meeting_id=meeting_id,
        user_id=data.user_id,
        template=template_key,
        difficulty=data.difficulty,
        status="pending",
        ai_participants=participants,
    )
    db.add(session)
    await db.commit()
    await db.refresh(session)
    return session


@router.get("/sessions", response_model=list[MockSessionOut])
async def list_mock_sessions(user_id: str | None = None, db: AsyncSession = Depends(get_db)):
    query = select(MockSession)
    if user_id:
        query = query.where(MockSession.user_id == user_id)
    query = query.order_by(MockSession.created_at.desc())
    result = await db.execute(query)
    return result.scalars().all()


@router.get("/sessions/{session_id}", response_model=MockSessionOut)
async def get_mock_session(session_id: str, db: AsyncSession = Depends(get_db)):
    session = await db.get(MockSession, session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return session


@router.get("/sessions/{session_id}/messages", response_model=list[MessageOut])
async def get_session_messages(session_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Message).where(Message.session_id == session_id).order_by(Message.timestamp)
    )
    return result.scalars().all()


@router.post("/sessions/{session_id}/end", response_model=MockSessionOut)
async def end_mock_session(session_id: str, db: AsyncSession = Depends(get_db)):
    session = await db.get(MockSession, session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    session.status = "completed"
    session.ended_at = datetime.utcnow()
    await db.commit()
    await db.refresh(session)
    return session
