"""
Throwaway script — validates OpenAI API key, latency, and output format.
Run from backend/:  python scripts/test_openai.py
"""
import os
import sys
import time
import json

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'app'))

from dotenv import load_dotenv
load_dotenv(os.path.join(os.path.dirname(__file__), '../../.env'))
from openai import OpenAI

SAMPLE_TEXT = """
Binary search divides the search interval in half with each step.
Given a sorted array, it compares the target value to the middle element.
If the target is smaller, it searches the left half. If larger, the right half.
Time complexity: O(log n). Space complexity: O(1).
"""

def test_model(model_name: str):
    print(f"\n── Testing {model_name} ──")
    client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))

    start = time.time()
    response = client.chat.completions.create(
        model=model_name,
        response_format={"type": "json_object"},
        messages=[
            {
                "role": "system",
                "content": (
                    "You are a study assistant. Summarise the given text. "
                    'Respond ONLY with JSON: {"summary": "...", "key_concepts": ["...", "..."]}'
                ),
            },
            {"role": "user", "content": f"Summarise this:\n\n{SAMPLE_TEXT}"},
        ],
        max_tokens=300,
    )
    elapsed = time.time() - start

    content = response.choices[0].message.content
    parsed = json.loads(content)

    assert "summary" in parsed, "Missing 'summary'"
    assert "key_concepts" in parsed, "Missing 'key_concepts'"

    print(f"✅ {model_name} — {elapsed:.2f}s — {response.usage.total_tokens} tokens")
    print(f"   Summary: {parsed['summary'][:100]}...")
    print(f"   Concepts: {parsed['key_concepts']}")


if __name__ == "__main__":
    api_key = os.getenv("OPENAI_API_KEY")
    if not api_key:
        print("❌ OPENAI_API_KEY not set")
        sys.exit(1)
    print(f"✅ API key found: {api_key[:8]}...")

    try:
        test_model("gpt-4o-mini")
        test_model("gpt-4o")
        print("\n✅ All tests passed")
    except Exception as e:
        print(f"\n❌ Failed: {e}")
        sys.exit(1)