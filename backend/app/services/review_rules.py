"""Batch 5.1. Conservative checks for English ownership and client promises."""
import re

EXTRA_RULES = """
Before returning JSON, check every sentence for client promises, exclusions and
direct requests. Keep them ahead of optional follow-ups within the 20-item limit.
For each first-person commitment, create its own confirmed client action. Quote
the full promise, set owner=client, assignment=explicit, deliverable=false.
Example: "We'll supply the text." confirms who supplies text even if timing is
unknown. Never convert a conditional offer into a commitment.
A confirmed feature and its owner are separate decisions. Mark assignment explicit
only if the quote tells who will act or directly asks someone to act. Quote that
language. Shared ownership needs explicit joint action. Otherwise use suggested.
Separate requested functionality from vague modifiers. Preserve exclusions with
their negations. Separate a request for an estimate from a deadline or budget cap.
Prioritize unresolved issues affecting cost, behaviour or acceptance. Combine
related follow-ups, skip speculative extras and never ask for information already given.
"""

# Spot common commitments for manual review. Never create a requirement from a regex.
PROMISE = re.compile(
    r"\b(?:I|we)(?:['’]ll|\s+will)\s+(?:provide|send|supply|share|deliver|upload|write)\b",
    re.I,
)
ACTOR = {
    "client": re.compile(r"\b(?:(?:I|we)(?:['’]ll|\s+will)|(?:the )?client (?:will|must))\b", re.I),
    "freelancer": re.compile(r"\b(?:please|(?:can|could|would) you|you (?:will|must|should)|(?:the )?(?:freelancer|developer) (?:will|must))\b", re.I),
    "shared": re.compile(r"\b(?:together|jointly|both parties|you and I|we both)\b", re.I),
}


def checked_assignment(role, assignment, evidence):
    """Require an actor cue in a matched quote before retaining an explicit label."""
    cue = ACTOR.get(role)
    if assignment == "explicit" and cue and any(cue.search(e.quote) for e in evidence):
        return "explicit"
    return "suggested"


def commitment_warnings(message, requirements):
    warnings = []
    for match in PROMISE.finditer(message):
        covered = any(
            r.owner.role == "client" and r.status == "confirmed"
            and any(e.verified and e.start is not None and e.end is not None
                    and e.start <= match.start() and e.end >= match.end()
                    for e in r.evidence)
            for r in requirements
        )
        if not covered:
            warnings.append(
                f'Check a possible missing client commitment at character {match.start()} '
                f'("{match.group()}…").'
            )
    return warnings
