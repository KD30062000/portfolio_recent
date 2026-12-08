import re
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from .evidence import Evidence, search_evidence
from .generation import GenerationError, get_generator

# Remove common conversational phrasing to keep Phase 1 keyword matching useful.
QUESTION_WORDS = frozenset("""
a about an and are at can could das did do does for has have he his how i in is it
karbon koushik me of on or please portfolio tell that the their this to was were
what when where which who why will with would you your
build built contribute contributed help helped improve improved lead led
own owned ownership work worked
""".split())


class AskRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    question: str = Field(min_length=1, max_length=300)


class AskResult(BaseModel):
    status: Literal["answered", "no_evidence", "evidence_only"]
    answer: str | None = None
    sources: list[Evidence] = Field(default_factory=list)


def answer_question(question: str) -> AskResult:
    words = re.findall(r"[a-z0-9]+", question.casefold())
    terms = " ".join(dict.fromkeys(word for word in words if word not in QUESTION_WORDS))
    evidence = search_evidence(terms, 5) if terms else []
    # A broad employer question can still retrieve the career summary.
    if not terms and "karbon" in words:
        evidence = search_evidence("Karbon roles", 5)
    if not evidence:
        return AskResult(status="no_evidence")

    try:
        reply = get_generator()(question, evidence)
    except GenerationError:
        return AskResult(status="evidence_only", sources=evidence)

    if not reply.answer and not reply.source_ids:
        return AskResult(status="no_evidence")

    sources_by_id = {item.id: item for item in evidence}
    source_ids = list(dict.fromkeys(reply.source_ids))
    if not reply.answer or not source_ids or any(item not in sources_by_id for item in source_ids):
        return AskResult(status="evidence_only", sources=evidence)

    return AskResult(
        status="answered",
        answer=reply.answer,
        sources=[sources_by_id[item] for item in source_ids],
    )
