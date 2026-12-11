"""Validated administrator-only API contracts."""
from datetime import UTC, datetime
from typing import Literal

from pydantic import BaseModel, Field, field_validator, model_validator

from app.schemas.auth import Input, UserSummary, UserView


class RoleChange(Input):
    role: Literal['admin', 'user']


class UserFilters(Input):
    search: str | None = Field(None, max_length=200)
    role: Literal['admin', 'user'] | None = None
    account_status: Literal['active', 'suspended'] | None = None
    offset: int = Field(0, ge=0, le=200000000)
    limit: int = Field(100, ge=1, le=200)
    page: int | None = Field(None, ge=1, le=1000000)
    page_size: int | None = Field(None, ge=1, le=200)

    @model_validator(mode='after')
    def pagination(self):
        if (self.page is not None or self.page_size is not None) and (self.offset != 0 or self.limit != 100):
            raise ValueError('Use either page/page_size or offset/limit')
        return self


class PageInfo(BaseModel):
    total: int
    page: int
    page_size: int
    total_pages: int


class UserPage(PageInfo):
    items: list[UserSummary]


class DateRange(Input):
    date_from: datetime | None = None
    date_to: datetime | None = None

    @field_validator('date_from', 'date_to')
    @classmethod
    def normalize(cls, value):
        if value is None:
            return None
        value = value.astimezone(UTC).replace(tzinfo=None) if value.tzinfo else value
        if value.year < 1000:
            raise ValueError('Date is out of range')
        return value

    @model_validator(mode='after')
    def ordered(self):
        if self.date_from and self.date_to and self.date_from > self.date_to:
            raise ValueError('date_from must precede date_to')
        return self


class ActivityFilters(DateRange):
    admin_id: int | None = Field(None, gt=0, le=2147483647)
    admin_name: str | None = Field(None, max_length=100)
    action_type: str | None = Field(None, max_length=64)
    target_type: str | None = Field(None, max_length=32)
    search: str | None = Field(None, max_length=200)
    page: int = Field(1, ge=1, le=1000000)
    page_size: int = Field(50, ge=1, le=200)


class ActivityView(BaseModel):
    log_id: int
    admin_id: int
    admin_name: str
    action_type: str
    target_type: str
    target_id: int
    target_name: str
    action_time: datetime
    before_values: dict[str, str | int | bool | None] | None
    after_values: dict[str, str | int | bool | None] | None


class ActivityPage(PageInfo):
    items: list[ActivityView]


class CategoryCount(BaseModel):
    category_id: int
    category_name: str
    marker_icon: str
    count: int


class RecentHazard(BaseModel):
    report_id: int
    hazard_category_id: int
    category_name: str
    marker_icon: str
    description: str
    status: str
    reported_at: datetime
    user_id: int
    reporter_name: str
    confirm_count: int
    flag_count: int


class DashboardView(BaseModel):
    total_users: int
    active_users: int
    suspended_users: int
    admin_users: int
    active_admins: int
    total_resources: int
    active_resources: int
    available_resources: int
    total_reports: int
    pending_reports: int
    verified_reports: int
    flagged_reports: int
    under_review_reports: int
    resolved_reports: int
    outdated_reports: int
    removed_reports: int
    public_reports: int
    review_queue_count: int
    reports_by_status: dict[str, int]
    resources_by_category: list[CategoryCount]
    hazards_by_category: list[CategoryCount]
    recent_users: list[UserView]
    recent_reports: list[RecentHazard]
    recent_activity: list[ActivityView]
