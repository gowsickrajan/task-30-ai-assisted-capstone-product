"""AI Brief Analysis Orchestrator with external LLM adapters and deterministic Smart Heuristic fallback."""

import json
import re
from dataclasses import dataclass
from typing import Any, Dict, List, Optional, Tuple

import httpx

from ..config import Settings, get_settings
from .calculator import compute_estimation_summary


@dataclass
class AnalysisOutput:
    summary: str
    architecture: Dict[str, str]
    requirements: List[Dict[str, Any]]
    risks: List[Dict[str, Any]]
    clarifications: List[Dict[str, Any]]
    engine_used: str
    fallback_notice: Optional[str] = None


CAPABILITY_RULES = [
    {
        "keywords": ["auth", "login", "signup", "register", "role", "rbac", "permission", "sso", "oauth", "user account", "admin", "patient", "vendor", "doctor"],
        "code_prefix": "SEC",
        "title": "Role-Based Authentication & Access Control",
        "description": "Implement secure user registration, login, session/JWT handling, password hashing, and role-based permissions across user personas.",
        "category": "security",
        "priority": "must_have",
        "acceptance_criteria": "Users can sign up, sign in, reset passwords, and access only endpoints permitted for their role.",
        "hours": 18.0,
    },
    {
        "keywords": ["payment", "stripe", "checkout", "billing", "invoice", "subscription", "payout", "escrow", "refund", "wallet", "pricing"],
        "code_prefix": "INT",
        "title": "Payment Processing, Billing & Webhook Reconciliation",
        "description": "Integrate payment gateway checkout, subscription/invoice state sync, idempotent webhook handling, and automated receipt generation.",
        "category": "integration",
        "priority": "must_have",
        "acceptance_criteria": "Successful and failed payment webhooks update order/subscription state atomically with audit logs.",
        "hours": 28.0,
        "risk": {
            "title": "Payment Compliance & Webhook Edge Cases",
            "description": "Handling failed charges, partial refunds, chargebacks, and PCI-DSS scope increases integration complexity.",
            "category": "security_compliance",
            "severity": "high",
            "likelihood": "medium",
            "mitigation": "Use hosted payment elements (e.g., Stripe Checkout/Elements) so raw card data never touches application servers, and enforce webhook signature verification.",
        },
        "question": {
            "question": "Which payment provider(s), currencies, and payout/refund policies need to be supported at launch?",
            "category": "integrations",
            "priority": "high",
        },
    },
    {
        "keywords": ["ai", "llm", "gpt", "gemini", "chatbot", "summarize", "recommend", "nlp", "ml", "predict", "classify", "rag", "copilot", "smart"],
        "code_prefix": "FR",
        "title": "AI Inference Pipeline & Deterministic Fallback",
        "description": "Build server-side AI prompt orchestration with structured output validation, timeout controls, usage logging, and safe fallback behavior.",
        "category": "integration",
        "priority": "must_have",
        "acceptance_criteria": "AI features return validated structured responses within timeout or gracefully degrade without crashing user workflows.",
        "hours": 26.0,
        "risk": {
            "title": "LLM Latency, Cost Variance & Hallucination Risk",
            "description": "External AI endpoints can introduce non-deterministic output, rate limits, and unpredictable token spend.",
            "category": "technical_complexity",
            "severity": "high",
            "likelihood": "high",
            "mitigation": "Enforce strict JSON schema validation, rate limiting, response caching, and deterministic heuristic fallbacks.",
        },
        "question": {
            "question": "What monthly AI API budget, latency ceiling, and human-in-the-loop review requirements apply to AI-generated outputs?",
            "category": "architecture",
            "priority": "high",
        },
    },
    {
        "keywords": ["book", "booking", "schedule", "appointment", "calendar", "slot", "availability", "reservation", "reminder"],
        "code_prefix": "FR",
        "title": "Scheduling, Availability & Conflict Prevention",
        "description": "Provide timezone-aware availability slots, booking creation/rescheduling, cancellation rules, and double-booking prevention.",
        "category": "functional",
        "priority": "must_have",
        "acceptance_criteria": "Concurrent booking attempts for the same slot are serialized safely and display timezone-accurate times.",
        "hours": 24.0,
        "question": {
            "question": "Do bookings require two-way Google/Outlook calendar sync and automated cancellation/rescheduling windows?",
            "category": "functional",
            "priority": "medium",
        },
    },
    {
        "keywords": ["chat", "message", "messaging", "real-time", "realtime", "websocket", "live", "video", "call", "telehealth", "stream"],
        "code_prefix": "FR",
        "title": "Real-Time Messaging & Live Session Communication",
        "description": "Deliver low-latency communication channels with persistent message history, read receipts, and reconnection handling.",
        "category": "functional",
        "priority": "should_have",
        "acceptance_criteria": "Messages deliver under 500ms over active connections and persist reliably on reconnect.",
        "hours": 26.0,
        "risk": {
            "title": "Real-Time Infrastructure & Connection Resilience",
            "description": "Stateful WebSockets or WebRTC video sessions require sticky routing, TURN relays, and connection recovery.",
            "category": "technical_complexity",
            "severity": "medium",
            "likelihood": "medium",
            "mitigation": "Use a managed real-time/video SDK or Redis pub/sub backed WebSockets with automatic polling fallback.",
        },
    },
    {
        "keywords": ["dashboard", "analytics", "report", "reporting", "metric", "kpi", "chart", "export", "csv", "pdf"],
        "code_prefix": "FR",
        "title": "Analytics Dashboard & Exportable Reporting",
        "description": "Aggregate operational metrics into interactive KPI summaries, filterable charts, and downloadable CSV/PDF/Markdown reports.",
        "category": "functional",
        "priority": "must_have",
        "acceptance_criteria": "Dashboard aggregates accurate real-time database metrics and exports clean reports without UI blocking.",
        "hours": 18.0,
    },
    {
        "keywords": ["notify", "notification", "email", "sms", "alert", "push", "whatsapp", "slack"],
        "code_prefix": "INT",
        "title": "Multi-Channel Notification Engine",
        "description": "Dispatch transactional email, in-app, or SMS notifications triggered by lifecycle events with template management and delivery logs.",
        "category": "integration",
        "priority": "should_have",
        "acceptance_criteria": "Critical lifecycle events enqueue notifications asynchronously and log delivery status.",
        "hours": 14.0,
    },
    {
        "keywords": ["search", "filter", "catalog", "marketplace", "listing", "inventory", "product", "discover", "map", "location"],
        "code_prefix": "FR",
        "title": "Search, Multi-Facet Filtering & Catalog Management",
        "description": "Enable fast keyword search, multi-criteria filtering, sorting, pagination, and full CRUD management of catalog/marketplace items.",
        "category": "functional",
        "priority": "must_have",
        "acceptance_criteria": "Search and filter queries return paginated results in under 250ms with empty-state guidance.",
        "hours": 16.0,
    },
    {
        "keywords": ["upload", "file", "document", "image", "attachment", "storage", "s3", "media", "ocr", "scan"],
        "code_prefix": "FR",
        "title": "Secure File Upload & Media Storage Pipeline",
        "description": "Support validated file uploads with MIME/size checks, secure object storage, and preview/download access controls.",
        "category": "functional",
        "priority": "should_have",
        "acceptance_criteria": "Disallowed file types and oversized payloads are rejected cleanly; stored files use signed or authorized access.",
        "hours": 14.0,
    },
    {
        "keywords": ["hipaa", "gdpr", "compliance", "audit", "encrypt", "phi", "pii", "soc2", "regulatory", "medical", "health", "finance", "bank"],
        "code_prefix": "SEC",
        "title": "Regulatory Compliance, Encryption & Audit Trail",
        "description": "Enforce encryption at rest/in transit, immutable audit logs for sensitive data access, data retention controls, and consent tracking.",
        "category": "security",
        "priority": "must_have",
        "acceptance_criteria": "All sensitive record reads/mutations produce tamper-evident audit entries with actor, timestamp, and action.",
        "hours": 24.0,
        "risk": {
            "title": "Regulatory & Data Privacy Compliance Exposure",
            "description": "Domain indicators suggest sensitive PII, financial, or health records requiring strict legal and security safeguards.",
            "category": "security_compliance",
            "severity": "critical",
            "likelihood": "high",
            "mitigation": "Confirm required compliance standards (HIPAA/GDPR/PCI) upfront, sign BAAs with cloud vendors, and isolate sensitive fields.",
        },
        "question": {
            "question": "Which formal compliance certifications or regional data residency rules (e.g., HIPAA, GDPR, SOC2, PCI-DSS) are mandatory for v1?",
            "category": "compliance",
            "priority": "high",
        },
    },
    {
        "keywords": ["mobile", "ios", "android", "responsive", "tablet", "pwa", "app"],
        "code_prefix": "NFR",
        "title": "Cross-Device Responsive UX & Accessibility",
        "description": "Ensure fluid responsive layouts across desktop, tablet, and mobile viewports with keyboard navigation and clear feedback states.",
        "category": "non_functional",
        "priority": "must_have",
        "acceptance_criteria": "All core workflows pass responsive layout checks at 375px, 768px, and 1280px widths with zero horizontal overflow.",
        "hours": 14.0,
    },
    {
        "keywords": ["api", "webhook", "erp", "crm", "quickbooks", "salesforce", "hubspot", "zapier", "sync", "import", "integration"],
        "code_prefix": "INT",
        "title": "External API & Webhook Synchronization",
        "description": "Implement resilient third-party API connectors with retry backoff, rate-limit handling, and sync status visibility.",
        "category": "integration",
        "priority": "should_have",
        "acceptance_criteria": "Transient third-party outages trigger bounded retries and surface actionable sync errors to administrators.",
        "hours": 20.0,
        "risk": {
            "title": "Third-Party API Dependency & Rate Limits",
            "description": "External vendor API changes, sandbox discrepancies, or rate limits can delay integration milestones.",
            "category": "third_party_dependency",
            "severity": "medium",
            "likelihood": "medium",
            "mitigation": "Request sandbox credentials during Week 1 and isolate vendor calls behind an internal adapter interface.",
        },
    },
]


DOMAIN_STACKS = {
    "SaaS": {
        "frontend": "React + TypeScript + Tailwind CSS (Vite)",
        "backend": "FastAPI (Python) or Node.js (NestJS) REST API",
        "database": "PostgreSQL with SQLAlchemy / Prisma ORM + Redis cache",
        "auth": "JWT + OAuth2 / Clerk or Auth0 for multi-tenant RBAC",
        "infrastructure": "Docker containers on Render / Fly.io + GitHub Actions CI/CD",
    },
    "FinTech": {
        "frontend": "React + TypeScript + Strict CSP & Form Validation",
        "backend": "FastAPI (Python) with idempotent ledger services",
        "database": "Managed PostgreSQL with encrypted columns & audit tables",
        "auth": "OAuth2 + MFA/TOTP + Role-Based Access Control",
        "infrastructure": "AWS ECS / VPC private subnets with KMS key management",
    },
    "HealthTech": {
        "frontend": "React + TypeScript + WCAG 2.1 AA Accessible UI",
        "backend": "FastAPI (Python) with strict PHI data isolation",
        "database": "HIPAA-eligible PostgreSQL (AWS RDS with BAA & KMS)",
        "auth": "OIDC + MFA + Short-lived session tokens + Audit Logging",
        "infrastructure": "BAA-covered Cloud VPC + Encrypted object storage",
    },
    "E-Commerce": {
        "frontend": "React / Next.js + Tailwind CSS (SEO & fast catalog UX)",
        "backend": "FastAPI or Node.js API + Stripe Checkout/Connect",
        "database": "PostgreSQL (orders/inventory) + Redis (cart/session cache)",
        "auth": "JWT + Social OAuth + Guest Checkout Flow",
        "infrastructure": "Cloudflare CDN + Managed Containers + S3 media storage",
    },
    "EdTech": {
        "frontend": "React + Vite + Interactive Media & Progress Components",
        "backend": "FastAPI (Python) + Async worker queue for grading/AI",
        "database": "PostgreSQL + S3-compatible storage for course assets",
        "auth": "OAuth2 + Student/Instructor/Admin RBAC",
        "infrastructure": "Containerized API + CDN for static & video content",
    },
}


def _clean_json_text(raw_text: str) -> str:
    """Strip markdown code fences if an LLM wraps JSON in ```json ... ```."""
    cleaned = raw_text.strip()
    fence_match = re.search(r"```(?:json)?\s*([\s\S]*?)```", cleaned, re.IGNORECASE)
    if fence_match:
        cleaned = fence_match.group(1).strip()
    return cleaned


def _normalize_llm_payload(
    payload: Dict[str, Any],
    domain: str,
    target_timeline_weeks: int,
    team_size: int,
) -> AnalysisOutput:
    """Validate and sanitize LLM JSON output into strict internal structures."""
    summary = str(payload.get("summary") or "").strip()
    if not summary:
        summary = f"Structured technical scope generated for a {domain} solution."

    raw_arch = payload.get("architecture") if isinstance(payload.get("architecture"), dict) else {}
    default_stack = DOMAIN_STACKS.get(domain, DOMAIN_STACKS["SaaS"])
    architecture = {
        "frontend": str(raw_arch.get("frontend") or default_stack["frontend"]),
        "backend": str(raw_arch.get("backend") or default_stack["backend"]),
        "database": str(raw_arch.get("database") or default_stack["database"]),
        "auth": str(raw_arch.get("auth") or default_stack["auth"]),
        "infrastructure": str(raw_arch.get("infrastructure") or default_stack["infrastructure"]),
    }

    valid_categories = {"functional", "non_functional", "security", "integration"}
    valid_priorities = {"must_have", "should_have", "nice_to_have"}
    requirements: List[Dict[str, Any]] = []
    for idx, item in enumerate(payload.get("requirements") or [], start=1):
        if not isinstance(item, dict) or not item.get("title"):
            continue
        cat = str(item.get("category") or "functional").lower()
        if cat not in valid_categories:
            cat = "functional"
        prio = str(item.get("priority") or "must_have").lower()
        if prio not in valid_priorities:
            prio = "must_have"
        try:
            hours = max(2.0, min(240.0, float(item.get("estimated_hours") or 12.0)))
        except (TypeError, ValueError):
            hours = 12.0
        requirements.append(
            {
                "code": str(item.get("code") or f"REQ-{idx:02d}")[:20],
                "title": str(item.get("title"))[:200],
                "description": str(item.get("description") or item.get("title"))[:2000],
                "category": cat,
                "priority": prio,
                "acceptance_criteria": str(item.get("acceptance_criteria") or "Verified via automated and manual acceptance checks.")[:2000],
                "estimated_hours": round(hours, 1),
                "is_approved": False,
            }
        )

    valid_sev = {"low", "medium", "high", "critical"}
    valid_like = {"low", "medium", "high"}
    risks: List[Dict[str, Any]] = []
    for item in payload.get("risks") or []:
        if not isinstance(item, dict) or not item.get("title"):
            continue
        sev = str(item.get("severity") or "medium").lower()
        like = str(item.get("likelihood") or "medium").lower()
        risks.append(
            {
                "title": str(item.get("title"))[:200],
                "description": str(item.get("description") or item.get("title"))[:2000],
                "category": str(item.get("category") or "scope_ambiguity")[:50],
                "severity": sev if sev in valid_sev else "medium",
                "likelihood": like if like in valid_like else "medium",
                "mitigation": str(item.get("mitigation") or "Clarify acceptance boundaries prior to sprint kickoff.")[:2000],
                "status": "open",
            }
        )

    valid_q_prio = {"low", "medium", "high"}
    clarifications: List[Dict[str, Any]] = []
    for item in payload.get("clarifications") or []:
        if not isinstance(item, dict) or not item.get("question"):
            continue
        q_prio = str(item.get("priority") or "high").lower()
        clarifications.append(
            {
                "question": str(item.get("question"))[:1500],
                "category": str(item.get("category") or "functional")[:50],
                "priority": q_prio if q_prio in valid_q_prio else "high",
                "is_answered": False,
                "answer": "",
            }
        )

    if not requirements:
        raise ValueError("LLM returned zero usable requirements")

    # Add schedule check if LLM missed obvious timeline pressure
    total_hours = sum(r["estimated_hours"] for r in requirements)
    est = compute_estimation_summary(total_hours, 95.0, 15.0, team_size, target_timeline_weeks)
    if not est.is_timeline_feasible and not any("timeline" in r["title"].lower() for r in risks):
        risks.append(
            {
                "title": "Aggressive Target Timeline vs. Estimated Capacity",
                "description": f"Estimated {est.total_hours:.0f}h requires ~{est.projected_weeks:.1f} weeks with {team_size} engineer(s), exceeding the {target_timeline_weeks}-week target.",
                "category": "timeline",
                "severity": "high",
                "likelihood": "high",
                "mitigation": f"Defer nice-to-have items to Phase 2 or increase team capacity to {est.recommended_team_size} engineers.",
                "status": "open",
            }
        )

    return AnalysisOutput(
        summary=summary,
        architecture=architecture,
        requirements=requirements,
        risks=risks,
        clarifications=clarifications,
        engine_used="llm",
    )


def _build_llm_prompt(title: str, client_name: str, domain: str, raw_brief: str, timeline_weeks: int, team_size: int) -> str:
    return (
        "You are a Principal Software Architect and Technical PM. Analyze the client project brief below and return ONLY valid JSON "
        "matching this exact top-level schema:\n"
        "{\n"
        '  "summary": "2-3 sentence executive summary",\n'
        '  "architecture": {"frontend": "...", "backend": "...", "database": "...", "auth": "...", "infrastructure": "..."},\n'
        '  "requirements": [{"code": "FR-01", "title": "...", "description": "...", "category": "functional|non_functional|security|integration", "priority": "must_have|should_have|nice_to_have", "acceptance_criteria": "...", "estimated_hours": 16}],\n'
        '  "risks": [{"title": "...", "description": "...", "category": "scope_ambiguity|timeline|security_compliance|technical_complexity|third_party_dependency", "severity": "low|medium|high|critical", "likelihood": "low|medium|high", "mitigation": "..."}],\n'
        '  "clarifications": [{"question": "...", "category": "functional|architecture|compliance|timeline|integrations", "priority": "low|medium|high"}]\n'
        "}\n\n"
        f"Project Title: {title}\n"
        f"Client: {client_name}\n"
        f"Domain: {domain}\n"
        f"Target Timeline: {timeline_weeks} weeks | Team Size: {team_size}\n"
        f"Client Brief:\n{raw_brief}\n"
    )


def _call_gemini(prompt: str, settings: Settings) -> Dict[str, Any]:
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{settings.gemini_model}:generateContent"
    headers = {"x-goog-api-key": settings.gemini_api_key.strip(), "Content-Type": "application/json"}
    body = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {"temperature": 0.2, "responseMimeType": "application/json"},
    }
    with httpx.Client(timeout=settings.ai_timeout_seconds) as client:
        resp = client.post(url, headers=headers, json=body)
        resp.raise_for_status()
        data = resp.json()
    text = data["candidates"][0]["content"]["parts"][0]["text"]
    return json.loads(_clean_json_text(text))


def _call_openai(prompt: str, settings: Settings) -> Dict[str, Any]:
    url = "https://api.openai.com/v1/chat/completions"
    headers = {"Authorization": f"Bearer {settings.openai_api_key.strip()}", "Content-Type": "application/json"}
    body = {
        "model": settings.openai_model,
        "temperature": 0.2,
        "response_format": {"type": "json_object"},
        "messages": [
            {"role": "system", "content": "You output strict JSON technical scoping specifications."},
            {"role": "user", "content": prompt},
        ],
    }
    with httpx.Client(timeout=settings.ai_timeout_seconds) as client:
        resp = client.post(url, headers=headers, json=body)
        resp.raise_for_status()
        data = resp.json()
    text = data["choices"][0]["message"]["content"]
    return json.loads(_clean_json_text(text))


def _run_smart_heuristic_engine(
    title: str,
    client_name: str,
    domain: str,
    raw_brief: str,
    target_timeline_weeks: int,
    team_size: int,
    hourly_rate: float,
    contingency_pct: float,
) -> AnalysisOutput:
    """Deterministic NLP & domain-rule scoping engine used directly or as a resilient fallback."""
    brief_lower = raw_brief.lower()
    words = raw_brief.split()

    requirements: List[Dict[str, Any]] = []
    risks: List[Dict[str, Any]] = []
    clarifications: List[Dict[str, Any]] = []
    counters = {"FR": 1, "NFR": 1, "SEC": 1, "INT": 1}

    # Always include Core Architecture & Data Persistence foundation
    requirements.append(
        {
            "code": "FR-01",
            "title": f"Core {domain} Workspace, Data Model & CRUD APIs",
            "description": f"Design relational schema, input validation, and RESTful API endpoints supporting the primary workflows described for {title}.",
            "category": "functional",
            "priority": "must_have",
            "acceptance_criteria": "All primary domain entities persist reliably with schema validation, clean error responses, and automated tests.",
            "estimated_hours": 24.0,
            "is_approved": False,
        }
    )
    counters["FR"] += 1

    detected_capabilities: List[str] = []

    for rule in CAPABILITY_RULES:
        if any(kw in brief_lower for kw in rule["keywords"]):
            prefix = rule["code_prefix"]
            code = f"{prefix}-{counters[prefix]:02d}"
            counters[prefix] += 1
            detected_capabilities.append(rule["title"])
            requirements.append(
                {
                    "code": code,
                    "title": rule["title"],
                    "description": rule["description"],
                    "category": rule["category"],
                    "priority": rule["priority"],
                    "acceptance_criteria": rule["acceptance_criteria"],
                    "estimated_hours": rule["hours"],
                    "is_approved": False,
                }
            )
            if "risk" in rule:
                risks.append({**rule["risk"], "status": "open"})
            if "question" in rule:
                clarifications.append({**rule["question"], "is_answered": False, "answer": ""})

    # If the brief is short or only triggered the core requirement, extract sentence-level deliverables
    if len(requirements) < 4:
        requirements.extend(
            [
                {
                    "code": f"FR-{counters['FR']:02d}",
                    "title": "Primary User Workflow & Status Management UI",
                    "description": "Deliver an intuitive dashboard and interactive workspace covering end-to-end user tasks with loading, empty, and error states.",
                    "category": "functional",
                    "priority": "must_have",
                    "acceptance_criteria": "Users complete core tasks without console errors and receive clear status notifications.",
                    "estimated_hours": 20.0,
                    "is_approved": False,
                },
                {
                    "code": f"SEC-{counters['SEC']:02d}",
                    "title": "Input Sanitization, Secret Management & Error Handling",
                    "description": "Protect API endpoints with strict schema validation, environment-based secret loading, and structured error handling.",
                    "category": "security",
                    "priority": "must_have",
                    "acceptance_criteria": "Invalid payloads return HTTP 422 with clear field messages and no secrets appear in logs or client bundles.",
                    "estimated_hours": 10.0,
                    "is_approved": False,
                },
            ]
        )
        counters["FR"] += 1
        counters["SEC"] += 1

    # Always include QA & Deployment baseline NFR
    requirements.append(
        {
            "code": f"NFR-{counters['NFR']:02d}",
            "title": "Automated Test Suite, Observability & Production Deployment",
            "description": "Implement unit/integration/API tests, health checks, environment configuration, and production container deployment.",
            "category": "non_functional",
            "priority": "must_have",
            "acceptance_criteria": "Automated tests pass in CI/local runs and /api/health verifies application and database readiness.",
            "estimated_hours": 16.0,
            "is_approved": False,
        }
    )

    # Brief clarity & ambiguity assessment
    if len(words) < 45:
        risks.append(
            {
                "title": "Under-Specified Brief & High Scope Ambiguity",
                "description": f"The submitted brief contains only {len(words)} words, leaving user personas, edge cases, and acceptance thresholds undefined.",
                "category": "scope_ambiguity",
                "severity": "high",
                "likelihood": "high",
                "mitigation": "Conduct a 60-minute discovery workshop and lock down answers to all open clarification questions before fixed-price sign-off.",
                "status": "open",
            }
        )

    # Check vague buzzwords without metrics
    vague_terms = [t for t in ["like uber", "scalable", "fast", "seamless", "world-class", "asap", "soon", "everything"] if t in brief_lower]
    if vague_terms:
        risks.append(
            {
                "title": "Subjective Non-Functional Expectations",
                "description": f"Brief uses subjective terms ({', '.join(vague_terms)}) without measurable SLAs or concurrency targets.",
                "category": "scope_ambiguity",
                "severity": "medium",
                "likelihood": "high",
                "mitigation": "Define explicit SLA targets (concurrent users, p95 response latency, uptime) in the Statement of Work.",
                "status": "open",
            }
        )

    # Timeline feasibility check
    base_hours = sum(r["estimated_hours"] for r in requirements)
    est = compute_estimation_summary(base_hours, hourly_rate, contingency_pct, team_size, target_timeline_weeks)
    if not est.is_timeline_feasible:
        severity = "critical" if est.schedule_variance_weeks > 4 else "high"
        risks.append(
            {
                "title": "Schedule Compression / Unrealistic Deadline Risk",
                "description": (
                    f"Buffered effort is {est.total_hours:.0f}h (~{est.projected_weeks:.1f} weeks for {team_size} engineer(s)), "
                    f"exceeding the client's {target_timeline_weeks}-week target by {est.schedule_variance_weeks:.1f} weeks."
                ),
                "category": "timeline",
                "severity": severity,
                "likelihood": "high",
                "mitigation": (
                    f"Either split delivery into MVP + Phase 2, extend timeline to {est.projected_weeks:.0f} weeks, "
                    f"or staff {est.recommended_team_size} engineers."
                ),
                "status": "open",
            }
        )

    # Baseline clarification questions
    clarifications.extend(
        [
            {
                "question": f"Who are the primary user roles for {title}, and what is the expected active user count during the first 3 months?",
                "category": "functional",
                "priority": "high",
                "is_answered": False,
                "answer": "",
            },
            {
                "question": "Are there existing branding guidelines, Figma designs, or legacy data migrations required prior to launch?",
                "category": "architecture",
                "priority": "medium",
                "is_answered": False,
                "answer": "",
            },
            {
                "question": "Which features are strictly mandatory for the initial MVP milestone versus Phase 2 post-launch?",
                "category": "timeline",
                "priority": "high",
                "is_answered": False,
                "answer": "",
            },
        ]
    )

    # Deduplicate clarifications by question text
    seen_q = set()
    unique_clarifications = []
    for q in clarifications:
        key = q["question"].lower()
        if key not in seen_q:
            seen_q.add(key)
            unique_clarifications.append(q)

    architecture = DOMAIN_STACKS.get(domain, DOMAIN_STACKS["SaaS"]).copy()
    cap_preview = ", ".join(detected_capabilities[:4]) if detected_capabilities else "core workflow CRUD, validation, and responsive UI"
    summary = (
        f"{title} ({domain}) for {client_name} centers on {cap_preview}. "
        f"Analysis identified {len(requirements)} scoped requirements totaling {base_hours:.0f} base engineering hours "
        f"({est.total_hours:.0f}h with {contingency_pct:.0f}% contingency) and {len(risks)} delivery risks."
    )

    return AnalysisOutput(
        summary=summary,
        architecture=architecture,
        requirements=requirements,
        risks=risks,
        clarifications=unique_clarifications,
        engine_used="heuristic",
    )


def analyze_project_brief(
    title: str,
    client_name: str,
    domain: str,
    raw_brief: str,
    target_timeline_weeks: int,
    team_size: int,
    hourly_rate: float,
    contingency_pct: float,
    preferred_mode: Optional[str] = None,
    settings: Optional[Settings] = None,
) -> AnalysisOutput:
    """Orchestrate AI brief analysis with secure provider selection and automatic fallback."""
    cfg = settings or get_settings()
    mode = (preferred_mode or cfg.ai_provider or "auto").lower()

    prompt = _build_llm_prompt(title, client_name, domain, raw_brief, target_timeline_weeks, team_size)

    chosen_provider: Optional[str] = None
    if mode == "gemini":
        chosen_provider = "gemini"
    elif mode == "openai":
        chosen_provider = "openai"
    elif mode == "auto":
        if cfg.has_gemini_key:
            chosen_provider = "gemini"
        elif cfg.has_openai_key:
            chosen_provider = "openai"

    if chosen_provider == "gemini":
        if not cfg.has_gemini_key:
            fallback = _run_smart_heuristic_engine(
                title, client_name, domain, raw_brief, target_timeline_weeks, team_size, hourly_rate, contingency_pct
            )
            fallback.engine_used = "heuristic_fallback"
            fallback.fallback_notice = "GEMINI_API_KEY is not configured on the server; used Smart Heuristic Engine."
            return fallback
        try:
            raw_json = _call_gemini(prompt, cfg)
            result = _normalize_llm_payload(raw_json, domain, target_timeline_weeks, team_size)
            result.engine_used = "gemini"
            return result
        except Exception as exc:
            fallback = _run_smart_heuristic_engine(
                title, client_name, domain, raw_brief, target_timeline_weeks, team_size, hourly_rate, contingency_pct
            )
            fallback.engine_used = "heuristic_fallback"
            fallback.fallback_notice = f"Gemini API request failed ({type(exc).__name__}); safely fell back to Smart Heuristic Engine."
            return fallback

    if chosen_provider == "openai":
        if not cfg.has_openai_key:
            fallback = _run_smart_heuristic_engine(
                title, client_name, domain, raw_brief, target_timeline_weeks, team_size, hourly_rate, contingency_pct
            )
            fallback.engine_used = "heuristic_fallback"
            fallback.fallback_notice = "OPENAI_API_KEY is not configured on the server; used Smart Heuristic Engine."
            return fallback
        try:
            raw_json = _call_openai(prompt, cfg)
            result = _normalize_llm_payload(raw_json, domain, target_timeline_weeks, team_size)
            result.engine_used = "openai"
            return result
        except Exception as exc:
            fallback = _run_smart_heuristic_engine(
                title, client_name, domain, raw_brief, target_timeline_weeks, team_size, hourly_rate, contingency_pct
            )
            fallback.engine_used = "heuristic_fallback"
            fallback.fallback_notice = f"OpenAI API request failed ({type(exc).__name__}); safely fell back to Smart Heuristic Engine."
            return fallback

    return _run_smart_heuristic_engine(
        title, client_name, domain, raw_brief, target_timeline_weeks, team_size, hourly_rate, contingency_pct
    )
