import os
import secrets
from datetime import datetime, timezone

import stripe
from fastapi import APIRouter, Depends, Header, HTTPException, Request
from pydantic import BaseModel
from sqlmodel import select

from auth import get_current_user
from db import User, get_session

APP_SHARED_SECRET = os.environ["APP_SHARED_SECRET"]
STRIPE_SECRET_KEY = os.environ["STRIPE_SECRET_KEY"]
STRIPE_PRICE_ID = os.environ["STRIPE_PRICE_ID"]
STRIPE_WEBHOOK_SECRET = os.environ["STRIPE_WEBHOOK_SECRET"]

stripe.api_key = STRIPE_SECRET_KEY

router = APIRouter(prefix="/billing", tags=["billing"])

# Stripe redirects the in-app browser back into the app via this custom
# scheme once checkout finishes; the app itself refreshes subscription
# state from GET /me rather than trusting anything in the redirect.
CHECKOUT_SUCCESS_URL = "spmgrader://billing-return?status=success"
CHECKOUT_CANCEL_URL = "spmgrader://billing-return?status=cancel"


def _check_auth(x_app_key: str | None) -> None:
    if x_app_key is None or not secrets.compare_digest(x_app_key, APP_SHARED_SECRET):
        raise HTTPException(status_code=401, detail="Invalid or missing X-App-Key")


def _get_or_create_stripe_customer(user: User) -> str:
    with get_session() as session:
        db_user = session.get(User, user.id)
        if db_user is None:
            raise HTTPException(status_code=401, detail="User not found")

        if db_user.stripe_customer_id:
            return db_user.stripe_customer_id

        customer = stripe.Customer.create(
            email=db_user.email,
            metadata={"firebase_uid": db_user.firebase_uid},
        )
        db_user.stripe_customer_id = customer.id
        session.add(db_user)
        session.commit()
        return customer.id


class CheckoutSessionResponse(BaseModel):
    url: str


@router.post("/create-checkout-session")
def create_checkout_session(
    x_app_key: str | None = Header(default=None, alias="X-App-Key"),
    user: User = Depends(get_current_user),
) -> CheckoutSessionResponse:
    _check_auth(x_app_key)

    customer_id = _get_or_create_stripe_customer(user)
    checkout_session = stripe.checkout.Session.create(
        customer=customer_id,
        mode="subscription",
        line_items=[{"price": STRIPE_PRICE_ID, "quantity": 1}],
        success_url=CHECKOUT_SUCCESS_URL,
        cancel_url=CHECKOUT_CANCEL_URL,
    )
    return CheckoutSessionResponse(url=checkout_session.url)


class PortalSessionResponse(BaseModel):
    url: str


@router.post("/create-portal-session")
def create_portal_session(
    x_app_key: str | None = Header(default=None, alias="X-App-Key"),
    user: User = Depends(get_current_user),
) -> PortalSessionResponse:
    """Stripe's hosted billing portal -- lets an existing subscriber cancel,
    change plan, or update their payment method without any of that UI
    needing to be built and kept in sync here. Requires a Stripe customer,
    which only exists once the user has been through checkout at least
    once (_get_or_create_stripe_customer would otherwise silently create
    a customer with no subscription -- reject explicitly instead)."""
    _check_auth(x_app_key)

    with get_session() as session:
        db_user = session.get(User, user.id)
        if db_user is None:
            raise HTTPException(status_code=401, detail="User not found")
        customer_id = db_user.stripe_customer_id

    if not customer_id:
        raise HTTPException(status_code=400, detail="No subscription to manage yet")

    portal_session = stripe.billing_portal.Session.create(
        customer=customer_id,
        return_url=CHECKOUT_SUCCESS_URL,
    )
    return PortalSessionResponse(url=portal_session.url)


def _apply_subscription_update(session, customer_id: str, subscription: dict) -> None:
    db_user = session.exec(select(User).where(User.stripe_customer_id == customer_id)).first()
    if db_user is None:
        return

    status = subscription["status"]  # active | past_due | canceled | trialing | ...
    db_user.subscription_status = status if status in ("active", "past_due", "canceled") else "free"

    period_end = subscription.get("current_period_end")
    if period_end:
        db_user.subscription_period_end = datetime.fromtimestamp(period_end, tz=timezone.utc).replace(tzinfo=None)

    session.add(db_user)
    session.commit()


@router.post("/webhook")
async def stripe_webhook(request: Request) -> dict[str, str]:
    payload = await request.body()
    sig_header = request.headers.get("stripe-signature")

    try:
        event = stripe.Webhook.construct_event(payload, sig_header, STRIPE_WEBHOOK_SECRET)
    except (ValueError, stripe.error.SignatureVerificationError) as e:
        raise HTTPException(status_code=400, detail="Invalid webhook signature") from e

    data = event["data"]["object"]

    with get_session() as session:
        if event["type"] == "checkout.session.completed":
            subscription = stripe.Subscription.retrieve(data["subscription"])
            _apply_subscription_update(session, data["customer"], subscription)
        elif event["type"] in ("customer.subscription.updated", "customer.subscription.deleted"):
            _apply_subscription_update(session, data["customer"], data)

    return {"status": "ok"}
