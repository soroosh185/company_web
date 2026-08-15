"""Email delivery (SMTP). Falls back to a dev-mode console log + return so
the password-reset token can be surfaced in development.
"""
from __future__ import annotations

import logging
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText

from app.core.config import settings

logger = logging.getLogger("app.mailer")


async def send_email(to: str, subject: str, html: str) -> bool:
    """Send an HTML email. Returns False when mail is disabled/unavailable."""
    if not settings.smtp_host:
        logger.info("[mail disabled] to=%s subject=%r\n%s", to, subject, html)
        return False
    try:
        message = MIMEMultipart("alternative")
        message["Subject"] = subject
        message["From"] = settings.smtp_from
        message["To"] = to
        message.attach(MIMEText(html, "html", "utf-8"))
        with smtplib.SMTP(settings.smtp_host, settings.smtp_port) as server:
            server.starttls()
            if settings.smtp_user:
                server.login(settings.smtp_user, settings.smtp_password)
            server.sendmail(settings.smtp_from, [to], message.as_string())
        logger.info("Email sent to %s", to)
        return True
    except Exception:  # pragma: no cover - guarded externally
        logger.exception("Failed to send email to %s", to)
        return False