"""
Test question generation with real extracted slide content.
Run from backend/: python scripts/test_question_gen.py
"""
import os
import sys
import json

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'app'))
from dotenv import load_dotenv
load_dotenv(os.path.join(os.path.dirname(__file__), '../../.env'))

from services.ai.question_generator import generate_questions

# Real content — paste your actual extracted PDF text here
SAMPLE_CONTENT = """
Binary search is a search algorithm that finds the position of a target value
within a sorted array. It works by repeatedly dividing the search interval in half.

Algorithm steps:
1. Compare the target value to the middle element of the array
2. If the target equals the middle element, return its position
3. If the target is less than the middle element, search the left half
4. If the target is greater than the middle element, search the right half
5. Repeat until the target is found or the interval is empty

Time complexity: O(log n)
Space complexity: O(1) iterative, O(log n) recursive

Binary search requires the array to be sorted. If the array is unsorted,
linear search must be used instead, which has O(n) time complexity.

Comparison with linear search:
- Linear search: O(n) time, works on unsorted arrays
- Binary search: O(log n) time, requires sorted array
- For n=1,000,000: linear needs up to 1M comparisons, binary needs only 20
"""

if __name__ == "__main__":
    print("── Generating questions ──\n")

    for difficulty in ["easy", "medium", "hard"]:
        print(f"\n── {difficulty.upper()} ──")
        questions = generate_questions(
            content=SAMPLE_CONTENT,
            count=2,
            difficulty=difficulty,
        )
        for i, q in enumerate(questions, 1):
            print(f"\nQ{i} [{q.question_type}]: {q.question_text}")
            if q.options:
                for opt in q.options:
                    print(f"   {opt}")
            print(f"   ✅ Answer: {q.correct_answer}")
            print(f"   📝 Why: {q.explanation[:100]}...")

    print("\n✅ Question generation test complete")