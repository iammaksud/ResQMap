from getpass import getpass
from fastapi import HTTPException
from pydantic import ValidationError

from app.database.session import SessionLocal
from app.schemas.auth import Register
from app.services.auth_service import register


def main():
    name = input("Administrator name: ")
    email = input("Administrator email: ")
    password = getpass("Password: ")
    if password != getpass("Confirm password: "):
        raise SystemExit("Passwords differ")
    try:
        data = Register(full_name=name, email=email, password=password)
    except ValidationError:
        raise SystemExit("Invalid name, email, or password") from None
    with SessionLocal() as db:
        try:
            user = register(db, data, role="admin")
        except HTTPException as error:
            raise SystemExit(error.detail) from None
        print(f"Created administrator {user.user_id}")


if __name__ == "__main__":
    main()
