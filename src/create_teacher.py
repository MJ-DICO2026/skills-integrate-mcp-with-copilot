"""Add a teacher account to the local JSON credential file."""

import base64
import getpass
import hashlib
import json
import os
import secrets
from pathlib import Path

TEACHERS_FILE = Path(
    os.environ.get("TEACHERS_FILE", Path(__file__).parent / "teachers.json")
)
PASSWORD_HASH_ITERATIONS = 600_000


def main() -> None:
    username = input("Teacher username: ").strip()
    if not username:
        raise SystemExit("Username cannot be empty.")

    password = getpass.getpass("Teacher password: ")
    if not password:
        raise SystemExit("Password cannot be empty.")
    if password != getpass.getpass("Confirm password: "):
        raise SystemExit("Passwords do not match.")

    if TEACHERS_FILE.exists():
        with TEACHERS_FILE.open(encoding="utf-8") as teachers_file:
            data = json.load(teachers_file)
    else:
        data = {"teachers": []}

    if any(teacher["username"] == username for teacher in data["teachers"]):
        raise SystemExit("That teacher username already exists.")

    salt = secrets.token_bytes(16)
    password_hash = hashlib.pbkdf2_hmac(
        "sha256", password.encode("utf-8"), salt, PASSWORD_HASH_ITERATIONS
    )
    data["teachers"].append(
        {
            "username": username,
            "salt": base64.b64encode(salt).decode("ascii"),
            "password_hash": base64.b64encode(password_hash).decode("ascii"),
        }
    )

    TEACHERS_FILE.parent.mkdir(parents=True, exist_ok=True)
    with TEACHERS_FILE.open("w", encoding="utf-8") as teachers_file:
        json.dump(data, teachers_file, indent=2)
        teachers_file.write("\n")
    TEACHERS_FILE.chmod(0o600)

    print(f"Teacher account added to {TEACHERS_FILE}.")


if __name__ == "__main__":
    main()
