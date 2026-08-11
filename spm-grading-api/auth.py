import json
import os
from datetime import datetime, timezone

import firebase_admin
from fastapi import Header, HTTPException
from firebase_admin import auth as firebase_auth, credentials
from sqlmodel import select

from db import User, _next_period_reset, get_session

_service_account_info = json.loads(os.environ["FIREBASE_SERVICE_ACCOUNT_JSON"])
_firebase_app = firebase_admin.initialize_app(credentials.Certificate(_service_account_info))


def verify_firebase_token(id_token: str) -> dict:
    try:
        return firebase_auth.verify_id_token(id_token, app=_firebase_app)
    except Exception as e:
        raise HTTPException(status_code=401, detail="Invalid or expired sign-in token") from e


def get_current_user(
    authorization: str | None = Header(default=None, alias="Authorization"),
) -> User:
    if authorization is None or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or malformed Authorization header")

    id_token = authorization[len("Bearer "):]
    decoded = verify_firebase_token(id_token)
    firebase_uid = decoded["uid"]
    email = decoded.get("email", "")

    with get_session() as session:
        user = session.exec(select(User).where(User.firebase_uid == firebase_uid)).first()
        if user is None:
            user = User(
                firebase_uid=firebase_uid,
                email=email,
                display_name=decoded.get("name"),
                period_reset_at=_next_period_reset(datetime.now(timezone.utc)),
            )
            session.add(user)
            session.commit()
            session.refresh(user)
        return user
