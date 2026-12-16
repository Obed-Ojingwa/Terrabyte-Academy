import logging
import smtplib
from email.message import EmailMessage
from email.utils import formataddr
from html import escape

from app.config import settings

logger = logging.getLogger(__name__)


def _send_email(recipient: str, subject: str, text_body: str, html_body: str) -> None:
    if not settings.SMTP_USER or not settings.SMTP_PASSWORD:
        logger.error("Confirmation email not sent: configure SMTP_USER and SMTP_PASSWORD")
        return

    sender = settings.FROM_EMAIL.strip() or settings.SMTP_USER
    message = EmailMessage()
    message["Subject"] = subject
    message["From"] = formataddr((settings.APP_NAME, sender))
    message["To"] = recipient
    message.set_content(text_body)
    message.add_alternative(html_body, subtype="html")

    try:
        if settings.SMTP_PORT == 465:
            with smtplib.SMTP_SSL(
                settings.SMTP_HOST,
                settings.SMTP_PORT,
                timeout=15,
            ) as smtp:
                smtp.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
                smtp.send_message(message)
            return

        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=15) as smtp:
            smtp.ehlo()
            smtp.starttls()
            smtp.ehlo()
            smtp.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
            smtp.send_message(message)
    except (OSError, smtplib.SMTPException):
        logger.exception("Unable to send a Terrabyte Academy confirmation email")


def send_registration_confirmation_email(email: str, first_name: str) -> None:
    name = escape(first_name.strip() or "Learner")
    login_url = escape(f"{settings.FRONTEND_BASE_URL.rstrip('/')}/auth/login", quote=True)
    subject = "Your Terrabyte Academy account is ready"
    text_body = (
        f"Hello {first_name.strip() or 'Learner'},\n\n"
        "Your Terrabyte Academy account has been created successfully. "
        "You can now sign in and continue your learning journey.\n\n"
        f"Sign in: {settings.FRONTEND_BASE_URL.rstrip('/')}/auth/login\n\n"
        "If you did not create this account, please contact our support team."
    )
    html_body = f"""
    <div style="margin:0;background:#f4f7fb;padding:32px 16px;font-family:Arial,sans-serif;color:#14213d">
      <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:32px">
        <p style="margin:0 0 20px;color:#2563eb;font-size:12px;font-weight:bold;letter-spacing:1px;text-transform:uppercase">Terrabyte Academy</p>
        <h1 style="margin:0 0 16px;font-size:24px">Welcome, {name}!</h1>
        <p style="font-size:15px;line-height:1.6;color:#475569">Your account has been created successfully. You can now sign in and continue your learning journey.</p>
        <p style="margin:28px 0"><a href="{login_url}" style="display:inline-block;background:#1d4ed8;color:#ffffff;text-decoration:none;padding:13px 22px;border-radius:9px;font-weight:bold">Sign in to your account</a></p>
        <p style="margin:0;color:#64748b;font-size:12px;line-height:1.6">If you did not create this account, please contact our support team.</p>
      </div>
    </div>
    """
    _send_email(email, subject, text_body, html_body)


def send_course_application_confirmation_email(
    email: str,
    first_name: str,
    course_title: str,
    course_mode: str,
) -> None:
    name = escape(first_name.strip() or "Learner")
    safe_course_title = escape(course_title)
    safe_course_mode = escape(course_mode)
    dashboard_url = escape(
        f"{settings.FRONTEND_BASE_URL.rstrip('/')}/dashboard/student",
        quote=True,
    )
    subject_course_title = " ".join(course_title.splitlines()).strip()
    subject = f"We received your application for {subject_course_title}"
    text_body = (
        f"Hello {first_name.strip() or 'Learner'},\n\n"
        f"We received your application for {course_title} ({course_mode}). "
        "Our team will review it and update you when a decision is made. "
        "Your application is not yet approved.\n\n"
        f"View your dashboard: {settings.FRONTEND_BASE_URL.rstrip('/')}/dashboard/student\n\n"
        "Terrabyte Academy"
    )
    html_body = f"""
    <div style="margin:0;background:#f4f7fb;padding:32px 16px;font-family:Arial,sans-serif;color:#14213d">
      <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:32px">
        <p style="margin:0 0 20px;color:#2563eb;font-size:12px;font-weight:bold;letter-spacing:1px;text-transform:uppercase">Terrabyte Academy</p>
        <h1 style="margin:0 0 16px;font-size:24px">Application received, {name}</h1>
        <p style="font-size:15px;line-height:1.6;color:#475569">We received your application for <strong>{safe_course_title}</strong>.</p>
        <p style="font-size:14px;line-height:1.6;color:#475569">Learning mode: {safe_course_mode}<br/>Status: Awaiting review by our team</p>
        <p style="font-size:13px;line-height:1.6;color:#64748b">Your application is not yet approved. We&apos;ll update you after the team reviews it.</p>
        <p style="margin:28px 0"><a href="{dashboard_url}" style="display:inline-block;background:#1d4ed8;color:#ffffff;text-decoration:none;padding:13px 22px;border-radius:9px;font-weight:bold">View your dashboard</a></p>
      </div>
    </div>
    """
    _send_email(email, subject, text_body, html_body)
