"""Validated hazard requests and public/admin response contracts."""
from datetime import UTC, datetime, timedelta
from typing import Annotated, Literal

from pydantic import BaseModel, Field, StringConstraints, field_validator, model_validator

from app.schemas.resource import CategoryId, Input, Latitude, Longitude

HazardStatus = Literal['pending', 'verified', 'flagged', 'under_review', 'outdated', 'archived', 'removed']
ModerationStatus = Literal['verified', 'flagged', 'under_review', 'outdated', 'archived', 'removed', 'resolved', 'rejected', 'expired']
Description = Annotated[str, StringConstraints(strip_whitespace=True, min_length=20, max_length=1000)]
Reason = Annotated[str, StringConstraints(strip_whitespace=True, max_length=1000)]
VoteType = Literal['confirm', 'flag']
SortBy = Literal['reported_at', 'last_updated_at', 'created_at', 'distance']


class HazardWrite(Input):
    @field_validator('hazard_category_id', 'latitude', 'longitude', mode='before', check_fields=False)
    @classmethod
    def numeric_not_boolean(cls, value):
        if isinstance(value, bool):
            raise ValueError('A numeric value is required')
        return value

    @field_validator('reported_at', mode='before', check_fields=False)
    @classmethod
    def datetime_input(cls, value):
        if value is not None and not isinstance(value, (datetime, str)):
            raise ValueError('Use an ISO 8601 date and time')
        if isinstance(value, str):
            try:
                if 'T' not in value and ' ' not in value:
                    raise ValueError
                value = datetime.fromisoformat(value)
            except ValueError:
                raise ValueError('Use an ISO 8601 date and time') from None
        return value

    @field_validator('reported_at', check_fields=False)
    @classmethod
    def normalize_time(cls, value):
        if value is None:
            return value
        # Legacy naive timestamps mean UTC, not server-local time.
        try:
            result = value.astimezone(UTC).replace(tzinfo=None) if value.tzinfo else value
        except (ValueError, OverflowError):
            raise ValueError('Invalid report timestamp') from None
        if result.year < 1000 or result > datetime.now(UTC).replace(tzinfo=None) + timedelta(minutes=5):
            raise ValueError('Report timestamp is out of range or in the future')
        return result


class HazardCreate(HazardWrite):
    hazard_category_id: CategoryId
    description: Description
    latitude: Latitude
    longitude: Longitude
    reported_at: datetime


class HazardPatch(HazardWrite):
    hazard_category_id: CategoryId | None = None
    description: Description | None = None
    latitude: Latitude | None = None
    longitude: Longitude | None = None
    reported_at: datetime | None = None

    @model_validator(mode='after')
    def fields_present(self):
        if not self.model_fields_set or any(getattr(self, f) is None for f in self.model_fields_set):
            raise ValueError('Provide at least one non-null permitted field')
        if ('latitude' in self.model_fields_set) != ('longitude' in self.model_fields_set):
            raise ValueError('Update latitude and longitude together')
        return self


class StatusChange(Input):
    status: ModerationStatus
    reason: Reason | None = None


class HazardFilters(Input):
    search: str | None = Field(None, max_length=200)
    hazard_category_id: list[CategoryId] = Field(default_factory=list, max_length=5)
    status: list[HazardStatus] = Field(default_factory=list, max_length=7)
    has_flags: bool | None = None
    latitude: Latitude | None = None
    longitude: Longitude | None = None
    radius_km: float | None = Field(None, gt=0, le=20040, allow_inf_nan=False)
    page: int = Field(1, ge=1, le=1000000)
    page_size: int = Field(50, ge=1, le=200)
    sort_by: SortBy = 'reported_at'
    sort_order: Literal['asc', 'desc'] = 'desc'

    @model_validator(mode='after')
    def location(self):
        if (self.latitude is None) != (self.longitude is None):
            raise ValueError('Both latitude and longitude are required')
        if self.latitude is None and (self.radius_km is not None or self.sort_by == 'distance'):
            raise ValueError('Coordinates are required for distance or radius filtering')
        return self


class NearbyHazardFilters(HazardFilters):
    sort_by: SortBy = 'distance'
    sort_order: Literal['asc', 'desc'] = 'asc'


class OutdatedFilters(HazardFilters):
    sort_by: SortBy = 'last_updated_at'
    sort_order: Literal['asc', 'desc'] = 'asc'


class HazardCategoryView(BaseModel):
    hazard_category_id: int
    slug: str
    category_name: str
    marker_icon: str
    created_at: datetime
    updated_at: datetime


class ReporterView(BaseModel):
    user_id: int
    full_name: str
    created_at: datetime


class ImageView(BaseModel):
    image_id: int
    report_id: int
    image_url: str
    mime_type: str
    byte_size: int
    created_at: datetime
    updated_at: datetime


class UpdateView(BaseModel):
    update_id: int
    report_id: int
    user_id: int
    user_name: str
    update_note: str
    created_at: datetime
    updated_at: datetime


class VerificationView(BaseModel):
    verification_id: int
    report_id: int
    user_id: int
    user_name: str
    verification_type: VoteType
    comment: str | None
    verified_at: datetime
    created_at: datetime
    updated_at: datetime


class VoteCounts(BaseModel):
    confirm_count: int
    flag_count: int
    user_vote: VoteType | None = None
    reliability_level: Literal['low', 'medium', 'high']


class HazardView(VoteCounts):
    report_id: int
    user_id: int
    hazard_category_id: int
    category_name: str
    marker_icon: str
    title: str  # Derived presentation value, not a database column.
    description: str
    latitude: float
    longitude: float
    reported_at: datetime
    last_updated_at: datetime
    moderated_at: datetime | None
    status: HazardStatus
    created_at: datetime
    updated_at: datetime
    reporter: ReporterView
    images: list[ImageView]
    updates: list[UpdateView]
    distance_km: float | None = None
    is_potentially_outdated: bool


class AdminHazardView(HazardView):
    verifications: list[VerificationView]


class HazardPage(BaseModel):
    items: list[HazardView]
    total: int
    page: int
    page_size: int
    total_pages: int


class HazardActivityView(BaseModel):
    log_id: int
    admin_id: int
    admin_name: str
    action_type: str
    target_type: str
    target_id: int
    target_name: str
    before_values: dict | None
    after_values: dict | None
    created_at: datetime
    updated_at: datetime
    action_time: datetime


class AdminHazardFilters(HazardFilters):
    date_from: datetime | None = None
    date_to: datetime | None = None

    @field_validator('date_from', 'date_to')
    @classmethod
    def normalize_date(cls, value):
        if value is None:
            return None
        value = value.astimezone(UTC).replace(tzinfo=None) if value.tzinfo else value
        if value.year < 1000:
            raise ValueError('Date is out of range')
        return value

    @model_validator(mode='after')
    def ordered_dates(self):
        if self.date_from and self.date_to and self.date_from > self.date_to:
            raise ValueError('date_from must precede date_to')
        return self


class AdminOutdatedFilters(AdminHazardFilters):
    sort_by: SortBy = 'last_updated_at'
    sort_order: Literal['asc', 'desc'] = 'asc'
