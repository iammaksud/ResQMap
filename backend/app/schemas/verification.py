from typing import Annotated

from pydantic import StringConstraints

from app.schemas.hazard import VoteType, VoteCounts, VerificationView
from app.schemas.resource import Input


class VerificationCreate(Input):
    verification_type: VoteType
    comment: Annotated[str, StringConstraints(strip_whitespace=True, max_length=255)] | None = None


class ConfirmCreate(Input):
    pass


class FlagCreate(Input):
    comment: Annotated[str, StringConstraints(strip_whitespace=True, max_length=255)] | None = None


class VerificationResult(VoteCounts):
    verification: VerificationView
