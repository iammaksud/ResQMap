from typing import Annotated

from pydantic import StringConstraints

from app.schemas.resource import Input


class ReportUpdateCreate(Input):
    update_note: Annotated[str, StringConstraints(strip_whitespace=True, min_length=10, max_length=1000)]
