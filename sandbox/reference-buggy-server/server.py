#!/usr/bin/env python3
"""Canary MCP server: the inventory server with its seeded bugs switched on (see inventory-server/server.py)."""
import os
import runpy
from pathlib import Path

os.environ["ACKFORGE_SEEDED_BUGS"] = "1"
runpy.run_path(str(Path(__file__).resolve().parent.parent / "inventory-server" / "server.py"), run_name="__main__")
