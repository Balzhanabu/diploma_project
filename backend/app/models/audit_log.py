from sqlalchemy import Column, Integer, String, Text, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base


class AuditLog(Base):
    __tablename__ = "audit_log"

    log_id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("user.user_id"), nullable=True)
    action = Column(String(100), nullable=False)      # CREATE, UPDATE, DELETE, LOGIN, etc.
    entity_type = Column(String(50), nullable=True)   # project, task, material, user, ...
    entity_id = Column(Integer, nullable=True)
    details = Column(Text, nullable=True)             # JSON-строка с деталями
    ip_address = Column(String(50), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", backref="audit_logs")
