.PHONY: setup seed test canary clean frontend backend

setup:
	@echo "🔧 Setting up AckForge..."
	docker compose up -d db
	@sleep 3
	cd backend && pip install -r requirements.txt --quiet
	cd backend && alembic upgrade head
	cd frontend && npm ci --silent
	@echo "✅ Setup complete! Run 'docker compose up -d' to start."

seed:
	@echo "🌱 Seeding demo data..."
	cd backend && python -m app.db.seed

test:
	@echo "🧪 Running tests..."
	cd backend && pytest -q

canary:
	@echo "🐦 Running canary suite..."
	cd backend && python -m poc.harness --scenario all

frontend:
	cd frontend && npm run dev

backend:
	cd backend && uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

clean:
	docker compose down -v
	find . -type d -name __pycache__ -exec rm -rf {} + 2>/dev/null || true
	find . -name "*.pyc" -delete 2>/dev/null || true
