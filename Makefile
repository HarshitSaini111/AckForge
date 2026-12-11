.PHONY: setup test canary backend frontend dev clean

PY := backend/.venv/bin/python

setup:
	python3 -m venv backend/.venv
	$(PY) -m pip install -q -r backend/requirements.txt
	cd frontend && npm ci --silent
	@echo "✅ Setup complete. Run 'make backend' and 'make frontend' in two terminals."

test:
	cd backend && .venv/bin/python -m pytest -q

canary:
	$(PY) poc/harness.py --preset all

backend:
	cd backend && .venv/bin/uvicorn app.main:app --reload --port 8000

frontend:
	cd frontend && npm run dev

clean:
	find . -type d -name __pycache__ -not -path "*/node_modules/*" -exec rm -rf {} + 2>/dev/null || true
