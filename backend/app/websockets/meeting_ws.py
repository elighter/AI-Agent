import asyncio
import json
from datetime import datetime

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from app.database import async_session
from app.models.meeting import MockSession
from app.models.message import Message
from app.models.user import User
from app.services.meeting_engine import meeting_engine
from app.services.mock_engine import mock_engine
from app.services.response_generator import response_generator

router = APIRouter()


async def save_message(session_id: str, sender: str, content: str, message_type: str = "speech", is_question: bool = False, target: str | None = None):
    async with async_session() as db:
        msg = Message(
            session_id=session_id,
            sender=sender,
            content=content,
            message_type=message_type,
            is_question=is_question,
            target=target,
        )
        db.add(msg)
        await db.commit()


@router.websocket("/ws/mock/{session_id}")
async def mock_meeting_websocket(websocket: WebSocket, session_id: str):
    await websocket.accept()

    async with async_session() as db:
        mock_session = await db.get(MockSession, session_id)
        if not mock_session:
            await websocket.send_json({"type": "error", "content": "Session not found"})
            await websocket.close()
            return

        user = await db.get(User, mock_session.user_id)
        if not user:
            await websocket.send_json({"type": "error", "content": "User not found"})
            await websocket.close()
            return

        user_profile = {
            "name": user.name,
            "role": user.role or "IT Manager",
            "english_level": user.english_level,
            "style_preferences": user.style_preferences,
        }

        meeting = None
        agenda = None
        context = None
        if mock_session.meeting_id:
            from app.models.meeting import Meeting
            meeting = await db.get(Meeting, mock_session.meeting_id)
            if meeting:
                agenda = meeting.agenda
                context = meeting.context

        system_prompt = mock_engine.build_system_prompt(
            template_key=mock_session.template or "international_it_group",
            user_profile=user_profile,
            agenda=agenda,
            context=context,
            difficulty=mock_session.difficulty,
            participants=mock_session.ai_participants,
        )

        active_session = meeting_engine.create_session(
            session_id=session_id,
            user_id=mock_session.user_id,
            system_prompt=system_prompt,
            user_profile=user_profile,
            meeting_context=context or "",
        )

        mock_session.status = "active"
        mock_session.started_at = datetime.utcnow()
        await db.commit()

    await websocket.send_json({"type": "meeting_status", "status": "active"})

    try:
        opening = await mock_engine.generate_opening(system_prompt)
        participant_name = opening.get("participant", "Host")
        content = opening.get("content", "Let's begin the meeting.")

        meeting_engine.add_message(session_id, {
            "sender": participant_name,
            "content": content,
            "is_question": opening.get("is_question", False),
            "target": opening.get("target"),
        })

        await save_message(session_id, participant_name, content, is_question=opening.get("is_question", False), target=opening.get("target"))

        await websocket.send_json({
            "type": "participant_message",
            "participant": participant_name,
            "content": content,
            "is_question": opening.get("is_question", False),
            "target": opening.get("target"),
            "timestamp": datetime.utcnow().isoformat(),
        })

        auto_continue_task = None

        async def auto_continue():
            """Generate follow-up AI messages after a delay."""
            await asyncio.sleep(3)
            session = meeting_engine.get_session(session_id)
            if not session or session.status != "active":
                return
            try:
                msg_data = await mock_engine.generate_next_message(
                    system_prompt, session.conversation_history
                )
                p_name = msg_data.get("participant", "Unknown")
                p_content = msg_data.get("content", "")
                is_q = msg_data.get("is_question", False)
                tgt = msg_data.get("target")

                meeting_engine.add_message(session_id, {
                    "sender": p_name, "content": p_content,
                    "is_question": is_q, "target": tgt,
                })
                await save_message(session_id, p_name, p_content, is_question=is_q, target=tgt)

                await websocket.send_json({
                    "type": "participant_message",
                    "participant": p_name,
                    "content": p_content,
                    "is_question": is_q,
                    "target": tgt,
                    "timestamp": datetime.utcnow().isoformat(),
                })

                if is_q and tgt == "user":
                    suggestions = await response_generator.generate_suggestions(
                        question=p_content,
                        meeting_context=active_session.meeting_context,
                        user_profile=active_session.user_profile,
                        conversation_history=active_session.conversation_history,
                    )
                    await websocket.send_json({
                        "type": "response_suggestion",
                        "suggestions": suggestions,
                    })
            except Exception:
                pass

        auto_continue_task = asyncio.create_task(auto_continue())

        while True:
            data = await websocket.receive_json()
            msg_type = data.get("type")

            if msg_type == "user_message":
                user_content = data.get("content", "")
                meeting_engine.add_message(session_id, {
                    "sender": "user",
                    "content": user_content,
                })
                await save_message(session_id, "user", user_content)

                await websocket.send_json({
                    "type": "participant_message",
                    "participant": user_profile["name"],
                    "content": user_content,
                    "is_question": False,
                    "target": None,
                    "timestamp": datetime.utcnow().isoformat(),
                })

                session = meeting_engine.get_session(session_id)
                if session and session.status == "active":
                    ai_msg = await mock_engine.generate_next_message(
                        system_prompt, session.conversation_history
                    )
                    p_name = ai_msg.get("participant", "Unknown")
                    p_content = ai_msg.get("content", "")
                    is_q = ai_msg.get("is_question", False)
                    tgt = ai_msg.get("target")

                    meeting_engine.add_message(session_id, {
                        "sender": p_name, "content": p_content,
                        "is_question": is_q, "target": tgt,
                    })
                    await save_message(session_id, p_name, p_content, is_question=is_q, target=tgt)

                    await websocket.send_json({
                        "type": "participant_message",
                        "participant": p_name,
                        "content": p_content,
                        "is_question": is_q,
                        "target": tgt,
                        "timestamp": datetime.utcnow().isoformat(),
                    })

                    if is_q and tgt == "user":
                        suggestions = await response_generator.generate_suggestions(
                            question=p_content,
                            meeting_context=active_session.meeting_context,
                            user_profile=active_session.user_profile,
                            conversation_history=session.conversation_history,
                        )
                        await websocket.send_json({
                            "type": "response_suggestion",
                            "suggestions": suggestions,
                        })
                    else:
                        auto_continue_task = asyncio.create_task(auto_continue())

            elif msg_type == "request_suggestion":
                ctx = data.get("context", "")
                session = meeting_engine.get_session(session_id)
                suggestions = await response_generator.generate_suggestions(
                    question=ctx or "General discussion point",
                    meeting_context=active_session.meeting_context,
                    user_profile=active_session.user_profile,
                    conversation_history=session.conversation_history if session else [],
                )
                await websocket.send_json({
                    "type": "response_suggestion",
                    "suggestions": suggestions,
                })

            elif msg_type == "control":
                action = data.get("action")
                if action == "pause":
                    session = meeting_engine.get_session(session_id)
                    if session:
                        session.status = "paused"
                    await websocket.send_json({"type": "meeting_status", "status": "paused"})
                elif action == "resume":
                    session = meeting_engine.get_session(session_id)
                    if session:
                        session.status = "active"
                    await websocket.send_json({"type": "meeting_status", "status": "active"})
                    auto_continue_task = asyncio.create_task(auto_continue())
                elif action == "end":
                    meeting_engine.end_session(session_id)
                    async with async_session() as db:
                        ms = await db.get(MockSession, session_id)
                        if ms:
                            ms.status = "completed"
                            ms.ended_at = datetime.utcnow()
                            await db.commit()
                    await websocket.send_json({"type": "meeting_status", "status": "ended"})
                    break
                elif action == "skip":
                    session = meeting_engine.get_session(session_id)
                    if session and session.status == "active":
                        ai_msg = await mock_engine.generate_next_message(
                            system_prompt, session.conversation_history
                        )
                        p_name = ai_msg.get("participant", "Unknown")
                        p_content = ai_msg.get("content", "")
                        is_q = ai_msg.get("is_question", False)
                        tgt = ai_msg.get("target")

                        meeting_engine.add_message(session_id, {
                            "sender": p_name, "content": p_content,
                            "is_question": is_q, "target": tgt,
                        })
                        await save_message(session_id, p_name, p_content, is_question=is_q, target=tgt)

                        await websocket.send_json({
                            "type": "participant_message",
                            "participant": p_name,
                            "content": p_content,
                            "is_question": is_q,
                            "target": tgt,
                            "timestamp": datetime.utcnow().isoformat(),
                        })

                        if is_q and tgt == "user":
                            suggestions = await response_generator.generate_suggestions(
                                question=p_content,
                                meeting_context=active_session.meeting_context,
                                user_profile=active_session.user_profile,
                                conversation_history=session.conversation_history,
                            )
                            await websocket.send_json({
                                "type": "response_suggestion",
                                "suggestions": suggestions,
                            })

    except WebSocketDisconnect:
        meeting_engine.end_session(session_id)
        async with async_session() as db:
            ms = await db.get(MockSession, session_id)
            if ms and ms.status == "active":
                ms.status = "completed"
                ms.ended_at = datetime.utcnow()
                await db.commit()
    except Exception:
        meeting_engine.end_session(session_id)
        try:
            await websocket.close()
        except Exception:
            pass
