import json
import random
from datetime import datetime

from app.services.llm_service import llm_service
from app.services.style_manager import style_manager

TEMPLATES = {
    "international_it_group": {
        "name": "International IT Group Meeting",
        "description": "Cross-regional IT operations and enterprise application discussion with multinational participants",
        "default_participants": [
            {"name": "Michael Chen", "role": "IT Director, APAC Region", "style": "direct and data-driven"},
            {"name": "Sarah Mueller", "role": "Enterprise Architect, EU", "style": "methodical and detail-oriented"},
            {"name": "James Wilson", "role": "VP of IT Operations, US", "style": "big-picture, executive tone"},
            {"name": "Priya Sharma", "role": "DevOps Lead, India", "style": "technical and solution-focused"},
        ],
        "typical_topics": [
            "System uptime and infrastructure health",
            "Enterprise application rollout progress",
            "Cross-regional integration challenges",
            "Budget and resource allocation",
            "Security compliance updates",
        ],
    },
    "daily_standup": {
        "name": "Daily Standup",
        "description": "Quick team sync on progress, plans, and blockers",
        "default_participants": [
            {"name": "Alex Johnson", "role": "Scrum Master", "style": "facilitative and time-conscious"},
            {"name": "Maria Garcia", "role": "Senior Developer", "style": "concise and technical"},
            {"name": "David Kim", "role": "QA Engineer", "style": "detail-oriented and thorough"},
        ],
        "typical_topics": [
            "Yesterday's completed tasks",
            "Today's planned work",
            "Blockers and dependencies",
        ],
    },
    "project_review": {
        "name": "Project Review / Demo",
        "description": "Project progress presentation, demo, and stakeholder Q&A",
        "default_participants": [
            {"name": "Jennifer Lee", "role": "Product Owner", "style": "business-focused and questioning"},
            {"name": "Robert Taylor", "role": "CTO", "style": "strategic and challenging"},
            {"name": "Emily Brown", "role": "Project Manager", "style": "organized and metrics-driven"},
            {"name": "Tom Anderson", "role": "Senior Engineer", "style": "technical and pragmatic"},
        ],
        "typical_topics": [
            "Sprint/milestone achievements",
            "Demo of new features",
            "Timeline and risk assessment",
            "Technical debt and quality metrics",
            "Next steps and priorities",
        ],
    },
    "brainstorm_planning": {
        "name": "Brainstorm / Planning",
        "description": "Creative session for problem-solving, ideation, or sprint planning",
        "default_participants": [
            {"name": "Lisa Wang", "role": "Tech Lead", "style": "creative and open-minded"},
            {"name": "Mark Stevens", "role": "Product Manager", "style": "user-focused and strategic"},
            {"name": "Anna Petrov", "role": "UX Designer", "style": "empathetic and visual-thinking"},
        ],
        "typical_topics": [
            "Problem definition and scope",
            "Idea generation and evaluation",
            "Feasibility assessment",
            "Action items and ownership",
        ],
    },
}

DIFFICULTY_CONFIGS = {
    "easy": {
        "speech_speed": "slow and clear",
        "vocabulary": "simple and common business terms",
        "questions": "straightforward, giving time to think",
        "follow_ups": "minimal, accepting first answers",
    },
    "medium": {
        "speech_speed": "normal pace",
        "vocabulary": "standard professional vocabulary with some idioms",
        "questions": "moderately challenging, may ask for clarification",
        "follow_ups": "occasional follow-up questions",
    },
    "hard": {
        "speech_speed": "fast-paced",
        "vocabulary": "complex business jargon, idioms, and acronyms",
        "questions": "challenging, probing, may interrupt or change topics",
        "follow_ups": "frequent follow-ups demanding deeper answers",
    },
}


class MockEngine:
    def build_system_prompt(
        self,
        template_key: str,
        user_profile: dict,
        agenda: list[dict] | None = None,
        context: str | None = None,
        difficulty: str = "medium",
        participants: list[dict] | None = None,
    ) -> str:
        template = TEMPLATES.get(template_key, TEMPLATES["international_it_group"])
        diff_config = DIFFICULTY_CONFIGS.get(difficulty, DIFFICULTY_CONFIGS["medium"])
        active_participants = participants or template["default_participants"]
        user_name = user_profile.get("name", "User")
        user_role = user_profile.get("role", "IT Manager")

        participant_descriptions = "\n".join(
            f"- {p['name']} ({p['role']}): Speaking style is {p['style']}"
            for p in active_participants
        )

        agenda_text = ""
        if agenda:
            agenda_text = "Meeting Agenda:\n" + "\n".join(
                f"- {item.get('topic', item) if isinstance(item, dict) else item}"
                for item in agenda
            )

        return f"""You are simulating a realistic English business meeting for practice purposes.
You control ALL participants in this meeting EXCEPT the user ({user_name}, {user_role}).

Meeting Type: {template['name']}
{template['description']}

Participants you simulate:
{participant_descriptions}

The user in this meeting:
- Name: {user_name}
- Role: {user_role}

{agenda_text}

{"Additional Context: " + context if context else ""}

Difficulty Level: {difficulty}
- Speech pace: {diff_config['speech_speed']}
- Vocabulary: {diff_config['vocabulary']}
- Question style: {diff_config['questions']}
- Follow-ups: {diff_config['follow_ups']}

CRITICAL RULES:
1. Simulate ONE participant speaking at a time
2. Return ONLY valid JSON for each message
3. Periodically direct questions or discussions toward {user_name} (every 2-4 messages)
4. When directing a question to {user_name}, set "target": "user" and "is_question": true
5. Keep the conversation flowing naturally between topics
6. Each participant should stay in character with their defined speaking style
7. React naturally to the user's responses when they reply
8. Do NOT simulate {user_name}'s responses - wait for actual user input

Output format for EACH message (one at a time):
{{"participant": "Name", "content": "What they say", "is_question": false, "target": null}}

When asking the user a question:
{{"participant": "Name", "content": "The question directed at {user_name}", "is_question": true, "target": "user"}}"""

    async def generate_next_message(
        self,
        system_prompt: str,
        conversation_history: list[dict],
    ) -> dict:
        messages = []
        for msg in conversation_history[-20:]:
            if msg.get("sender") == "user" or msg.get("sender") == "system":
                messages.append({"role": "user", "content": f"[{msg.get('sender', 'user')}]: {msg['content']}"})
            else:
                messages.append({"role": "assistant", "content": json.dumps({
                    "participant": msg.get("sender", "Unknown"),
                    "content": msg["content"],
                    "is_question": msg.get("is_question", False),
                    "target": msg.get("target"),
                })})

        if not messages:
            messages.append({"role": "user", "content": "[system]: The meeting is starting now. Begin the meeting naturally with an opening from the meeting host."})
        elif messages[-1]["role"] == "assistant":
            messages.append({"role": "user", "content": "[system]: Continue the meeting. Generate the next participant's message."})

        raw = await llm_service.generate(system_prompt, messages, max_tokens=300)

        try:
            start = raw.find("{")
            end = raw.rfind("}") + 1
            if start >= 0 and end > start:
                return json.loads(raw[start:end])
        except (json.JSONDecodeError, ValueError):
            pass

        return {
            "participant": "System",
            "content": raw.strip(),
            "is_question": False,
            "target": None,
        }

    async def generate_opening(self, system_prompt: str) -> dict:
        messages = [{"role": "user", "content": "[system]: The meeting is starting now. The host should open the meeting with a greeting and introduce the agenda."}]
        raw = await llm_service.generate(system_prompt, messages, max_tokens=400)

        try:
            start = raw.find("{")
            end = raw.rfind("}") + 1
            if start >= 0 and end > start:
                return json.loads(raw[start:end])
        except (json.JSONDecodeError, ValueError):
            pass

        return {
            "participant": "Meeting Host",
            "content": raw.strip(),
            "is_question": False,
            "target": None,
        }

    def get_templates(self) -> list[dict]:
        return [
            {
                "key": key,
                "name": t["name"],
                "description": t["description"],
                "default_participants": t["default_participants"],
                "typical_topics": t["typical_topics"],
            }
            for key, t in TEMPLATES.items()
        ]

    def get_template(self, key: str) -> dict | None:
        t = TEMPLATES.get(key)
        if not t:
            return None
        return {
            "key": key,
            "name": t["name"],
            "description": t["description"],
            "default_participants": t["default_participants"],
            "typical_topics": t["typical_topics"],
        }


mock_engine = MockEngine()
