class StyleManager:
    def build_style_prompt(self, user_profile: dict) -> str:
        style = user_profile.get("style_preferences") or {}
        role = user_profile.get("role", "professional")
        level = user_profile.get("english_level", "intermediate")

        formality = style.get("formality", "semi-formal")
        vocab_level = style.get("vocabulary_level", "professional")
        preferred_phrases = style.get("preferred_phrases", [])
        domain_keywords = style.get("domain_keywords", [])
        response_length = style.get("response_length", "medium")

        length_guide = {
            "short": "Keep responses concise, 1-2 sentences maximum.",
            "medium": "Provide moderate-length responses, 2-4 sentences.",
            "long": "Give detailed responses with explanations when appropriate.",
        }

        prompt = f"""User Communication Style Profile:
- Role: {role}
- English Proficiency: {level}
- Formality Level: {formality}
- Vocabulary Level: {vocab_level}
- Response Length Preference: {length_guide.get(response_length, length_guide["medium"])}"""

        if preferred_phrases:
            prompt += f"\n- Preferred Phrases: {', '.join(preferred_phrases)}"
        if domain_keywords:
            prompt += f"\n- Domain Keywords to use naturally: {', '.join(domain_keywords)}"

        if level == "beginner":
            prompt += "\n- Use simple, clear English. Avoid complex idioms or jargon."
        elif level == "intermediate":
            prompt += "\n- Use professional English with some common business idioms. Keep sentences clear."
        else:
            prompt += "\n- Use sophisticated professional English with appropriate business terminology."

        return prompt


style_manager = StyleManager()
