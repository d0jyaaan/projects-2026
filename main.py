import logging
import os

from dotenv import load_dotenv
from telegram import Update
from telegram.ext import Application, ContextTypes, MessageHandler, filters

load_dotenv()

logging.basicConfig(
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
    level=logging.INFO,
)
logger = logging.getLogger(__name__)

BOT_TOKEN = os.environ["TELEGRAM_BOT_TOKEN"]
TARGET_USERNAME = os.environ["TARGET_USERNAME"].lstrip("@").lower()


async def handle_message(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    message = update.effective_message
    user = update.effective_user

    if user is None or message is None:
        return

    logger.info("Saw message from @%s in chat %s: %r", user.username, message.chat_id, message.text)

    if (user.username or "").lower() != TARGET_USERNAME:
        return

    text = message.text or message.caption
    if not text:
        return

    await context.bot.send_message(chat_id=message.chat_id, text=f"bro on sum {text}")


def main() -> None:
    app = Application.builder().token(BOT_TOKEN).build()

    app.add_handler(
        MessageHandler(filters.ChatType.GROUPS & (filters.TEXT | filters.CAPTION), handle_message)
    )

    logger.info("Bot starting, watching for @%s in groups...", TARGET_USERNAME)
    app.run_polling(allowed_updates=Update.ALL_TYPES)


if __name__ == "__main__":
    main()
