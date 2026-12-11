"""In-process store for servers, runs and experiments.

shortcut: lives in memory, so a backend restart clears it; move to the PostgreSQL models in app/db when results must persist.
"""
from typing import Any, Dict

SERVERS: Dict[str, Dict[str, Any]] = {}
TARGETS: Dict[str, Any] = {}  # server id -> Target (holds callables, so kept out of the JSON records)
RUNS: Dict[str, Dict[str, Any]] = {}
EXPERIMENTS: Dict[str, Dict[str, Any]] = {}
