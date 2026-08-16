import logging
import os

from dotenv import load_dotenv
from telegram import Update
from telegram.ext import Application, CommandHandler, ContextTypes, MessageHandler, filters

load_dotenv()

logging.basicConfig(
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
    level=logging.INFO,
)
logger = logging.getLogger(__name__)

BOT_TOKEN = os.environ["TELEGRAM_BOT_TOKEN"]

DEFAULT_TARGETS = {
    name.strip().lstrip("@").lower()
    for name in os.environ["TARGET_USERNAME"].split(",")
    if name.strip()
}

# Per-chat target usernames, keyed by chat_id. Lazily seeded from DEFAULT_TARGETS.
# Lives in memory only - resets to the .env defaults on every restart.
chat_targets: dict[int, set[str]] = {}

# Per-chat active/paused state, keyed by chat_id. Defaults to active (True).
chat_active: dict[int, bool] = {}


def get_targets(chat_id: int) -> set[str]:
    return chat_targets.setdefault(chat_id, set(DEFAULT_TARGETS))


def is_active(chat_id: int) -> bool:
    return chat_active.get(chat_id, True)


async def is_chat_admin(update: Update, context: ContextTypes.DEFAULT_TYPE) -> bool:
    member = await context.bot.get_chat_member(update.effective_chat.id, update.effective_user.id)
    return member.status in ("administrator", "creator")


async def cmd_target(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    if not context.args:
        await update.message.reply_text("Usage: /target <username> [username2 ...]")
        return

    if not await is_chat_admin(update, context):
        await update.message.reply_text("Only chat admins can change targets.")
        return

    targets = get_targets(update.effective_chat.id)
    added = {arg.lstrip("@").lower() for arg in context.args}
    targets.update(added)

    await update.message.reply_text(f"Now watching: {', '.join(sorted(targets))}")


async def cmd_untarget(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    if not context.args:
        await update.message.reply_text("Usage: /untarget <username> [username2 ...]")
        return

    if not await is_chat_admin(update, context):
        await update.message.reply_text("Only chat admins can change targets.")
        return

    targets = get_targets(update.effective_chat.id)
    removed = {arg.lstrip("@").lower() for arg in context.args}
    targets.difference_update(removed)

    remaining = ", ".join(sorted(targets)) if targets else "(none)"
    await update.message.reply_text(f"Stopped watching: {', '.join(sorted(removed))}\nNow watching: {remaining}")


async def cmd_targets(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    targets = get_targets(update.effective_chat.id)
    text = ", ".join(sorted(targets)) if targets else "(none)"
    await update.message.reply_text(f"Current targets: {text}")


async def cmd_start(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    chat_active[update.effective_chat.id] = True
    await update.message.reply_text("Bot resumed in this chat.")


async def cmd_stop(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    chat_active[update.effective_chat.id] = False
    await update.message.reply_text("Bot paused in this chat. Use /start to resume.")


HELP_TEXT = (
    "I watch this chat and reply \"bro on sum <message>\" when a target user posts.\n\n"
    "/targets - list who's currently being watched in this chat\n"
    "/target <username> [username2 ...] - add target(s) (admins only)\n"
    "/untarget <username> [username2 ...] - remove target(s) (admins only)\n"
    "/start - resume replying in this chat\n"
    "/stop - pause replying in this chat\n"
    "/help - show this message"
)


async def cmd_help(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    await update.message.reply_text(HELP_TEXT)


async def handle_message(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    message = update.effective_message
    user = update.effective_user

    if user is None or message is None:
        return

    if not is_active(message.chat_id):
        return

    sender = (user.username or "").lower()
    targets = get_targets(message.chat_id)

    logger.info(
        "Saw message from %r in chat %s: %r (targets %r, match=%s)",
        sender, message.chat_id, message.text, sorted(targets), sender in targets,
    )

    if sender not in targets:
        return

    text = message.text or message.caption
    if not text:
        return

    logger.info("Match! Sending reply to chat %s", message.chat_id)
    await context.bot.send_message(chat_id=message.chat_id, text=f"bro on sum {text}")


def main() -> None:
    app = Application.builder().token(BOT_TOKEN).build()

    app.add_handler(CommandHandler("target", cmd_target))
    app.add_handler(CommandHandler("untarget", cmd_untarget))
    app.add_handler(CommandHandler("targets", cmd_targets))
    app.add_handler(CommandHandler("start", cmd_start))
    app.add_handler(CommandHandler("stop", cmd_stop))
    app.add_handler(CommandHandler("help", cmd_help))
    app.add_handler(
        MessageHandler(filters.ChatType.GROUPS & (filters.TEXT | filters.CAPTION), handle_message)
    )

    logger.info("Bot starting, default targets: %s", ", ".join(sorted(DEFAULT_TARGETS)))
    app.run_polling(allowed_updates=Update.ALL_TYPES)


if __name__ == "__main__":
    main()
