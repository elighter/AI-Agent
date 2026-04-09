import json

from app.services.llm_service import llm_service
from app.services.style_manager import style_manager


class ResponseGenerator:
    async def generate_suggestions(
        self,
        question: str,
        meeting_context: str,
        user_profile: dict,
        conversation_history: list[dict] | None = None,
    ) -> list[dict]:
        style_prompt = style_manager.build_style_prompt(user_profile)

        system_prompt = f"""You are a meeting response assistant helping a non-native English speaker.
Generate 3 response suggestions for the user to use in their meeting.

{style_prompt}

Meeting Context:
{meeting_context}

Rules:
1. Generate exactly 3 responses in different styles: "formal", "balanced", "concise"
2. Each response should be natural and appropriate for a business meeting
3. Match the user's English proficiency level
4. Include relevant domain terminology when appropriate
5. Return ONLY valid JSON array, no other text

Output format:
[
  {{"text": "response text", "style": "formal"}},
  {{"text": "response text", "style": "balanced"}},
  {{"text": "response text", "style": "concise"}}
]"""

        messages = []
        if conversation_history:
            history_text = "\n".join(
                f"{m['sender']}: {m['content']}" for m in conversation_history[-10:]
            )
            messages.append({"role": "user", "content": f"Recent conversation:\n{history_text}\n\nQuestion directed at the user: {question}\n\nGenerate 3 response suggestions."})
        else:
            messages.append({"role": "user", "content": f"Question directed at the user: {question}\n\nGenerate 3 response suggestions."})

        raw = await llm_service.generate(system_prompt, messages, max_tokens=800)

        try:
            start = raw.find("[")
            end = raw.rfind("]") + 1
            if start >= 0 and end > start:
                suggestions = json.loads(raw[start:end])
                return suggestions
        except (json.JSONDecodeError, ValueError):
            pass

        return [
            {"text": raw.strip(), "style": "balanced"},
            {"text": "I'll look into that and get back to you.", "style": "concise"},
            {"text": "That's a great point. Let me share my perspective on this.", "style": "formal"},
        ]


response_generator = ResponseGenerator()
