"""
AI Call Pattern — follow this for every AI integration in UniPulse.

Example usage:
    from services.ai.base_ai_service import call_ai, load_prompt
    from services.ai.ai_config import MODELS

    result = call_ai(
        system_prompt=load_prompt("summariser_system.txt"),
        user_prompt=f"Summarise this:\\n\\n{extracted_text}",
        response_schema=SummarySchema,
        model=MODELS["fast"],
        max_tokens_key="summary",
    )

Rules:
- Always load system prompts from prompts/ directory using load_prompt()
- Always validate AI output against a Pydantic schema
- Never call the OpenAI client directly — always go through call_ai()
- Use MODELS["fast"] for summaries and questions, MODELS["standard"] for feedback
"""