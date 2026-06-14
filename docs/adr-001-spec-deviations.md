# ADR-001: Intentional deviations from the capstone spec

**Status:** Accepted
**Context:** Final architecture-conformance sweep against
`data/UniPulse - AI-Powered University Study Assistant.pdf`.

The implementation tracks the spec closely. A small number of points differ from
the spec's literal wording. Each is a deliberate, functionally-equivalent choice
— recorded here so reviewers don't read them as oversights. None affect behaviour
or the spec's acceptance criteria.

## 1. Question-type enum casing

- **Spec (3.3):** `question_type: MC | SHORT_ANSWER | ESSAY`
- **Code:** `QuestionType.MULTIPLE_CHOICE = "multiple_choice"`,
  `SHORT_ANSWER = "short_answer"`, `ESSAY = "essay"`
  (`models/question.py`).
- **Why:** snake_case string values match the project's other enums
  (`MaterialType`, `ProcessingStatus`, `FeedbackCriterion`) and serialise
  cleanly to the frontend. The exam-section enum
  (`ExamSectionQuestionType`) does use the spec's `MC`/`SHORT_ANSWER`/`ESSAY`
  values. Renaming the question enum now would require a data migration for
  zero functional gain.

## 2. `ExtractedContent` modelled as `Chunk` + `StudyNote`

- **Spec (3.3):** `CourseMaterial → ExtractedContent (one-to-one, structured text)`
- **Code:** structured extracted text is stored as `CourseMaterial.extracted_text`
  plus a one-to-many `Chunk` (semantic sections for question generation) and a
  one-to-one `StudyNote` (`models/content.py`).
- **Why:** the pipeline needs *multiple* semantic chunks per material for
  question/exam generation, which a single one-to-one `ExtractedContent` row
  cannot represent. This is a superset of the spec's intent.

## 3. Single processing worker file

- **Spec (3.2):** `workers/transcription_worker.py` + `workers/generation_worker.py`
- **Code:** one `workers/processing_worker.py` enqueuing a single
  `orchestrator.process_material` job.
- **Why:** the orchestrator already sequences extraction → transcription →
  chunking → topics → summary for a material. Splitting the worker entry points
  would add coordination overhead without changing the async (Redis + RQ)
  execution model the spec asks for.

## 4. OpenAI-only, no multi-provider fallback

- **Spec (3.5):** OpenAI primary; `FALLBACK_ORDER = ["openai", "gemini", "anthropic"]`
  listed as a **stretch goal**.
- **Code:** `services/ai/ai_config.py` configures OpenAI only.
- **Why:** explicitly a stretch goal in the spec, not a core requirement. The AI
  layer is centralised in `base_ai_service.call_ai`, so a fallback can be added
  there later without touching call sites.
