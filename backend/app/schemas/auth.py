from datetime import datetime
from typing import Annotated, Literal
from pydantic import BaseModel, ConfigDict, EmailStr, Field, StringConstraints

Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=100)]
Password = Annotated[str, Field(min_length=8, max_length=256)]
Email = Annotated[EmailStr, Field(max_length=255)]


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Register(Input):
    full_name: Name
    email: Email
    password: Password


class Login(Input):
    email: Email
    password: Annotated[str, Field(min_length=1, max_length=256)]


class Profile(Input):
    full_name: Name


class PasswordChange(Input):
    current_password: Annotated[str, Field(min_length=1, max_length=256)]
    new_password: Password


class Status(Input):
    account_status: Literal["active", "suspended"]


class UserView(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_id: int
    full_name: str
    email: str
    role: str
    account_status: str
    created_at: datetime


class Tokens(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserView


class UserSummary(UserView):
    report_count: int


class UserDetail(UserSummary):
    reports: list[dict]
    activity_logs: list[dict]
