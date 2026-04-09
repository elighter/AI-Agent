from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.meeting import Meeting
from app.schemas.meeting import MeetingCreate, MeetingOut, MeetingUpdate

router = APIRouter()


@router.post("", response_model=MeetingOut)
async def create_meeting(data: MeetingCreate, db: AsyncSession = Depends(get_db)):
    meeting = Meeting(
        user_id=data.user_id,
        title=data.title,
        meeting_type=data.meeting_type,
        agenda=[item.model_dump() for item in data.agenda] if data.agenda else None,
        participants=[p.model_dump() for p in data.participants] if data.participants else None,
        context=data.context,
        scheduled_at=data.scheduled_at,
    )
    db.add(meeting)
    await db.commit()
    await db.refresh(meeting)
    return meeting


@router.get("", response_model=list[MeetingOut])
async def list_meetings(user_id: str | None = None, db: AsyncSession = Depends(get_db)):
    query = select(Meeting)
    if user_id:
        query = query.where(Meeting.user_id == user_id)
    query = query.order_by(Meeting.created_at.desc())
    result = await db.execute(query)
    return result.scalars().all()


@router.get("/{meeting_id}", response_model=MeetingOut)
async def get_meeting(meeting_id: str, db: AsyncSession = Depends(get_db)):
    meeting = await db.get(Meeting, meeting_id)
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")
    return meeting


@router.put("/{meeting_id}", response_model=MeetingOut)
async def update_meeting(meeting_id: str, data: MeetingUpdate, db: AsyncSession = Depends(get_db)):
    meeting = await db.get(Meeting, meeting_id)
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")
    update_data = data.model_dump(exclude_unset=True)
    if "agenda" in update_data and update_data["agenda"] is not None:
        update_data["agenda"] = [item.model_dump() if hasattr(item, "model_dump") else item for item in update_data["agenda"]]
    if "participants" in update_data and update_data["participants"] is not None:
        update_data["participants"] = [p.model_dump() if hasattr(p, "model_dump") else p for p in update_data["participants"]]
    for field, value in update_data.items():
        setattr(meeting, field, value)
    await db.commit()
    await db.refresh(meeting)
    return meeting
