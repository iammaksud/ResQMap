from datetime import datetime
from typing import Annotated, Literal
from pydantic import BaseModel, ConfigDict, Field, StringConstraints, field_validator, model_validator

Status = Literal["available", "unavailable"]
Latitude = Annotated[float, Field(ge=-90, le=90, allow_inf_nan=False)]
Longitude = Annotated[float, Field(ge=-180, le=180, allow_inf_nan=False)]
Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=150)]
Address = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=255)]
Contact = Annotated[str, StringConstraints(strip_whitespace=True, max_length=150)]
Description = Annotated[str, StringConstraints(strip_whitespace=True, max_length=1000)]
CategoryId = Annotated[int, Field(gt=0, le=2147483647)]


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid")


class ResourceWrite(Input):
    @field_validator("latitude", "longitude", "category_id", mode="before", check_fields=False)
    @classmethod
    def reject_boolean_numbers(cls, value):
        if isinstance(value, bool):
            raise ValueError("A numeric value is required")
        return value


class ResourceCreate(ResourceWrite):
    category_id: CategoryId
    name: Name
    address: Address
    latitude: Latitude
    longitude: Longitude
    contact_info: Contact | None = None
    description: Description | None = None
    status: Status = "available"
    is_active: bool = True


class ResourceUpdate(ResourceWrite):
    category_id: CategoryId | None = None
    name: Name | None = None
    address: Address | None = None
    latitude: Latitude | None = None
    longitude: Longitude | None = None
    contact_info: Contact | None = None
    description: Description | None = None
    status: Status | None = None
    is_active: bool | None = None

    @model_validator(mode="after")
    def validate_patch(self):
        if not self.model_fields_set:
            raise ValueError("At least one field is required")
        for field in self.model_fields_set - {"contact_info", "description"}:
            if getattr(self, field) is None:
                raise ValueError(f"{field} cannot be null")
        return self


class Availability(Input):
    status: Status


class Activation(Input):
    is_active: bool


class ResourceView(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    resource_id: int
    category_id: int
    category_name: str
    marker_icon: str
    name: str
    address: str
    latitude: float
    longitude: float
    contact_info: str | None
    description: str | None
    status: Status
    is_active: bool
    created_by: int
    updated_by: int
    created_at: datetime
    updated_at: datetime
    distance_km: float | None = None


class ResourcePage(BaseModel):
    items: list[ResourceView]
    total: int
    page: int
    page_size: int
    total_pages: int


class ResourceFilters(Input):
    search: str | None = Field(None, max_length=200)
    name: str | None = Field(None, max_length=150)
    location: str | None = Field(None, max_length=255)
    category_id: list[CategoryId] = Field(default_factory=list, max_length=6)
    status: Status | None = None
    is_active: bool | None = None
    latitude: Latitude | None = None
    longitude: Longitude | None = None
    radius_km: float | None = Field(None, gt=0, le=20040, allow_inf_nan=False)
    page: int = Field(1, ge=1, le=1000000)
    page_size: int = Field(50, ge=1, le=200)
    sort_by: Literal["name", "created_at", "distance"] = "name"
    sort_order: Literal["asc", "desc"] = "asc"

    @model_validator(mode="after")
    def validate_location(self):
        if (self.latitude is None) != (self.longitude is None):
            raise ValueError("Both latitude and longitude are required")
        if self.latitude is None and (self.radius_km is not None or self.sort_by == "distance"):
            raise ValueError("Coordinates are required for radius or distance sorting")
        return self


class NearbyFilters(ResourceFilters):
    sort_by: Literal["name", "created_at", "distance"] = "distance"
