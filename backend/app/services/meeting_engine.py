from dataclasses import dataclass, field


@dataclass
class ActiveSession:
    session_id: str
    user_id: str
    system_prompt: str
    conversation_history: list[dict] = field(default_factory=list)
    status: str = "active"
    user_profile: dict = field(default_factory=dict)
    meeting_context: str = ""


class MeetingEngine:
    """Manages active meeting sessions in memory."""

    def __init__(self):
        self._sessions: dict[str, ActiveSession] = {}

    def create_session(
        self,
        session_id: str,
        user_id: str,
        system_prompt: str,
        user_profile: dict,
        meeting_context: str = "",
    ) -> ActiveSession:
        session = ActiveSession(
            session_id=session_id,
            user_id=user_id,
            system_prompt=system_prompt,
            user_profile=user_profile,
            meeting_context=meeting_context,
        )
        self._sessions[session_id] = session
        return session

    def get_session(self, session_id: str) -> ActiveSession | None:
        return self._sessions.get(session_id)

    def add_message(self, session_id: str, message: dict):
        session = self._sessions.get(session_id)
        if session:
            session.conversation_history.append(message)

    def end_session(self, session_id: str):
        session = self._sessions.get(session_id)
        if session:
            session.status = "ended"

    def remove_session(self, session_id: str):
        self._sessions.pop(session_id, None)


meeting_engine = MeetingEngine()
