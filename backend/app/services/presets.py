"""Realistic sample client briefs for quick onboarding and evaluation."""

from typing import List
from ..schemas.schemas import BriefPreset


SAMPLE_PRESETS: List[BriefPreset] = [
    BriefPreset(
        id="telehealth-portal",
        title="MedPulse Telehealth Booking & Video Clinic",
        client_name="MedPulse Care Group",
        domain="HealthTech",
        target_timeline_weeks=8,
        team_size=3,
        raw_brief=(
            "We need a HIPAA-compliant telehealth web application where patients can create accounts, "
            "search doctors by specialty and availability, book 30-minute video consultation slots, "
            "and pay consultation fees via Stripe. Doctors need a dashboard to manage their weekly schedule, "
            "conduct live video calls, upload visit summaries/prescriptions, and send automated email and SMS "
            "reminders 24 hours before appointments. Mobile responsive UX is mandatory because 65% of patients "
            "book from smartphones."
        ),
    ),
    BriefPreset(
        id="b2b-invoice-copilot",
        title="LedgerFlow AI Invoice & Cashflow Copilot",
        client_name="LedgerFlow Financial",
        domain="FinTech",
        target_timeline_weeks=6,
        team_size=2,
        raw_brief=(
            "Build a B2B SaaS platform for small accounting firms that ingests uploaded PDF invoices, "
            "uses AI OCR/LLM extraction to classify line items, syncs approved entries with QuickBooks via API/webhooks, "
            "and displays a real-time cashflow forecast dashboard. Needs role-based access control for firm admins "
            "and junior bookkeepers, subscription billing, audit logs, and CSV/PDF exportable client reports."
        ),
    ),
    BriefPreset(
        id="artisan-marketplace",
        title="CraftLoft Multi-Vendor Artisan Marketplace",
        client_name="CraftLoft Collective",
        domain="E-Commerce",
        target_timeline_weeks=10,
        team_size=3,
        raw_brief=(
            "We want a multi-vendor marketplace connecting independent furniture makers with buyers. "
            "Vendors need onboarding, catalog inventory management, high-res image uploads, and automated Stripe Connect payouts. "
            "Buyers need faceted search and filtering by material/price/location, real-time chat with sellers for custom orders, "
            "order tracking notifications, and an admin moderation dashboard."
        ),
    ),
]
