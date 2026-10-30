import uuid
from datetime import datetime, timezone
from sqlalchemy import (
    Column, String, Text, Boolean, Float, BigInteger, Integer, 
    ForeignKey, DateTime, Enum as SAEnum
)
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import relationship
from app.db.base import Base

def utcnow():
    return datetime.now(timezone.utc)

class User(Base):
    __tablename__ = "users"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email = Column(String(255), unique=True, nullable=False)
    name = Column(String(255), nullable=False)
    hashed_password = Column(String(255), nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    projects = relationship("Project", back_populates="owner")

class Project(Base):
    __tablename__ = "projects"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    owner_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)
    
    owner = relationship("User", back_populates="projects")
    servers = relationship("MCPServer", back_populates="project")
    scenarios = relationship("TestScenario", back_populates="project")
    experiments = relationship("Experiment", back_populates="project")
    invariants = relationship("Invariant", back_populates="project")
    edges = relationship("InteractionEdge", back_populates="project")

class MCPServer(Base):
    __tablename__ = "mcp_servers"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    project_id = Column(UUID(as_uuid=True), ForeignKey("projects.id"), nullable=False)
    name = Column(String(255), nullable=False)
    transport = Column(String(50), nullable=False, default="http")
    command_or_url = Column(Text, nullable=False)
    status = Column(String(50), default="connected", nullable=False)
    sandbox_profile = Column(String(100), default="docker-local", nullable=True)
    config_json = Column(JSONB, default=dict, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    project = relationship("Project", back_populates="servers")
    tools = relationship("Tool", back_populates="server")

class Tool(Base):
    __tablename__ = "tools"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    server_id = Column(UUID(as_uuid=True), ForeignKey("mcp_servers.id"), nullable=False)
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    input_schema = Column(JSONB, default=dict, nullable=False)
    output_schema = Column(JSONB, default=dict, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    server = relationship("MCPServer", back_populates="tools")
    contracts = relationship("ToolContract", back_populates="tool")

class ToolContract(Base):
    __tablename__ = "tool_contracts"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    tool_id = Column(UUID(as_uuid=True), ForeignKey("tools.id"), nullable=False)
    reads = Column(JSONB, default=list, nullable=False)
    writes = Column(JSONB, default=list, nullable=False)
    preconditions = Column(JSONB, default=list, nullable=False)
    postconditions = Column(JSONB, default=list, nullable=False)
    source = Column(String(50), default="llm", nullable=False) # 'llm', 'developer', 'instrumented'
    confidence = Column(Float, default=0.5, nullable=False)
    review_status = Column(String(50), default="pending", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    tool = relationship("Tool", back_populates="contracts")

class TestScenario(Base):
    __tablename__ = "test_scenarios"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    project_id = Column(UUID(as_uuid=True), ForeignKey("projects.id"), nullable=False)
    name = Column(String(255), nullable=False)
    scenario_type = Column(String(50), nullable=False)
    schedule = Column(JSONB, default=list, nullable=False)
    seed = Column(BigInteger, default=42, nullable=False)
    fault_schedule = Column(JSONB, default=list, nullable=False)
    generator = Column(String(100), default="hypothesis", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    project = relationship("Project", back_populates="scenarios")
    experiments = relationship("Experiment", back_populates="scenario")

class Experiment(Base):
    __tablename__ = "experiments"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    scenario_id = Column(UUID(as_uuid=True), ForeignKey("test_scenarios.id"), nullable=False)
    project_id = Column(UUID(as_uuid=True), ForeignKey("projects.id"), nullable=False)
    seed = Column(BigInteger, default=42, nullable=False)
    fault_schedule = Column(JSONB, default=list, nullable=False)
    snapshot_initial_id = Column(UUID(as_uuid=True), nullable=True)
    snapshot_final_id = Column(UUID(as_uuid=True), nullable=True)
    outcome_class = Column(String(50), default="unknown", nullable=False)
    reproducibility_token = Column(String(255), unique=True, nullable=False)
    status = Column(String(50), default="pending", nullable=False)
    started_at = Column(DateTime(timezone=True), nullable=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    scenario = relationship("TestScenario", back_populates="experiments")
    project = relationship("Project", back_populates="experiments")
    tool_events = relationship("ToolEvent", back_populates="experiment")
    effect_ledger = relationship("EffectLedger", back_populates="experiment")
    invariant_results = relationship("InvariantResult", back_populates="experiment")

class ToolEvent(Base):
    __tablename__ = "tool_events"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    experiment_id = Column(UUID(as_uuid=True), ForeignKey("experiments.id"), nullable=False)
    seq = Column(Integer, nullable=False)
    tool_name = Column(String(255), nullable=False)
    tool_id = Column(UUID(as_uuid=True), ForeignKey("tools.id"), nullable=True)
    request_payload = Column(JSONB, default=dict, nullable=False)
    response_payload = Column(JSONB, default=dict, nullable=False)
    called_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    duration_ms = Column(Integer, default=0, nullable=False)
    success = Column(Boolean, default=True, nullable=False)
    error_msg = Column(Text, nullable=True)

    experiment = relationship("Experiment", back_populates="tool_events")

class EffectLedger(Base):
    __tablename__ = "effect_ledger"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    experiment_id = Column(UUID(as_uuid=True), ForeignKey("experiments.id"), nullable=False)
    seq = Column(Integer, nullable=False)
    resource = Column(String(255), nullable=False)
    operation = Column(String(50), nullable=False)
    before_state = Column(JSONB, default=dict, nullable=False)
    after_state = Column(JSONB, default=dict, nullable=False)
    committed_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    capture_source = Column(String(100), default="audit_trigger", nullable=False)
    checksum = Column(String(255), nullable=False)

    experiment = relationship("Experiment", back_populates="effect_ledger")

class StateSnapshot(Base):
    __tablename__ = "state_snapshots"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    experiment_id = Column(UUID(as_uuid=True), ForeignKey("experiments.id"), nullable=True)
    snapshot_type = Column(String(50), nullable=False)
    data = Column(JSONB, default=dict, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

class Invariant(Base):
    __tablename__ = "invariants"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    project_id = Column(UUID(as_uuid=True), ForeignKey("projects.id"), nullable=False)
    name = Column(String(255), nullable=False)
    expression = Column(Text, nullable=False)
    severity = Column(String(50), default="high", nullable=False)
    enabled = Column(Boolean, default=True, nullable=False)
    domain = Column(String(100), default="inventory", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    project = relationship("Project", back_populates="invariants")

class InvariantResult(Base):
    __tablename__ = "invariant_results"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    experiment_id = Column(UUID(as_uuid=True), ForeignKey("experiments.id"), nullable=False)
    invariant_id = Column(UUID(as_uuid=True), ForeignKey("invariants.id"), nullable=False)
    passed = Column(Boolean, nullable=False)
    actual_value = Column(Text, nullable=False)
    expected_expression = Column(Text, nullable=False)
    evaluated_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    experiment = relationship("Experiment", back_populates="invariant_results")

class InteractionEdge(Base):
    __tablename__ = "interaction_edges"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    project_id = Column(UUID(as_uuid=True), ForeignKey("projects.id"), nullable=False)
    tool_a_id = Column(UUID(as_uuid=True), ForeignKey("tools.id"), nullable=False)
    tool_b_id = Column(UUID(as_uuid=True), ForeignKey("tools.id"), nullable=False)
    relation = Column(String(50), nullable=False) # 'write_write', 'read_write', etc.
    risk_level = Column(String(50), default="grey", nullable=False) # 'green', 'yellow', 'red', 'grey'
    status = Column(String(50), default="candidate", nullable=False) # 'candidate', 'confirmed', 'refuted'
    evidence_experiment_id = Column(UUID(as_uuid=True), nullable=True)
    shared_resources = Column(JSONB, default=list, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    project = relationship("Project", back_populates="edges")
