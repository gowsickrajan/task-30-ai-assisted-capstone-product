"""Relational ORM models for ScopeGuard AI."""

from datetime import datetime, timezone
from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from ..database import Base


def utcnow():
    return datetime.now(timezone.utc)


class Project(Base):
    __tablename__ = "projects"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(180), nullable=False)
    client_name = Column(String(120), nullable=False, default="Prospective Client")
    domain = Column(String(60), nullable=False, default="SaaS")
    raw_brief = Column(Text, nullable=False)
    summary = Column(Text, nullable=False, default="")
    status = Column(String(30), nullable=False, default="draft", index=True)
    target_timeline_weeks = Column(Integer, nullable=False, default=8)
    team_size = Column(Integer, nullable=False, default=3)
    hourly_rate = Column(Float, nullable=False, default=95.0)
    contingency_pct = Column(Float, nullable=False, default=15.0)
    readiness_score = Column(Integer, nullable=False, default=0)
    total_estimated_hours = Column(Float, nullable=False, default=0.0)
    analysis_engine = Column(String(40), nullable=False, default="pending")
    fallback_notice = Column(Text, nullable=True)
    architecture_json = Column(Text, nullable=False, default="{}")
    phase_breakdown_json = Column(Text, nullable=False, default="[]")
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)

    requirements = relationship(
        "Requirement",
        back_populates="project",
        cascade="all, delete-orphan",
        order_by="Requirement.id",
    )
    risks = relationship(
        "RiskItem",
        back_populates="project",
        cascade="all, delete-orphan",
        order_by="RiskItem.id",
    )
    clarifications = relationship(
        "ClarificationQuestion",
        back_populates="project",
        cascade="all, delete-orphan",
        order_by="ClarificationQuestion.id",
    )


class Requirement(Base):
    __tablename__ = "requirements"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True)
    code = Column(String(20), nullable=False)
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=False)
    category = Column(String(40), nullable=False, default="functional")
    priority = Column(String(20), nullable=False, default="must_have")
    acceptance_criteria = Column(Text, nullable=False, default="")
    estimated_hours = Column(Float, nullable=False, default=8.0)
    is_approved = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)

    project = relationship("Project", back_populates="requirements")


class RiskItem(Base):
    __tablename__ = "risk_items"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=False)
    category = Column(String(50), nullable=False, default="scope_ambiguity")
    severity = Column(String(20), nullable=False, default="medium")
    likelihood = Column(String(20), nullable=False, default="medium")
    mitigation = Column(Text, nullable=False)
    status = Column(String(20), nullable=False, default="open")
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)

    project = relationship("Project", back_populates="risks")


class ClarificationQuestion(Base):
    __tablename__ = "clarification_questions"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True)
    question = Column(Text, nullable=False)
    category = Column(String(50), nullable=False, default="functional")
    priority = Column(String(20), nullable=False, default="high")
    is_answered = Column(Boolean, nullable=False, default=False)
    answer = Column(Text, nullable=False, default="")
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)

    project = relationship("Project", back_populates="clarifications")


class WorkspaceSetting(Base):
    __tablename__ = "workspace_settings"

    id = Column(Integer, primary_key=True, index=True)
    default_hourly_rate = Column(Float, nullable=False, default=95.0)
    default_contingency_pct = Column(Float, nullable=False, default=15.0)
    default_team_size = Column(Integer, nullable=False, default=3)
    default_timeline_weeks = Column(Integer, nullable=False, default=8)
    preferred_ai_mode = Column(String(30), nullable=False, default="auto")
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)
