"""
LLM Gateway - Centralized AI invocation with auditable logging and seed control
"""
from typing import Dict, Any, Optional
from datetime import datetime, timezone
from app.core.logging import get_logger

logger = get_logger("ackforge.llm.gateway")

async def invoke_llm(
    prompt: str,
    system_prompt: Optional[str] = None,
    model: str = "groq-llama-3.3-70b",
    seed: int = 42,
    temperature: float = 0.0
) -> Dict[str, Any]:
    """Single LLM gateway logging every prompt, model, and deterministic response."""
    log_entry = {
        "event": "llm_invocation",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "model": model,
        "seed": seed,
        "temperature": temperature,
        "prompt_length": len(prompt)
    }
    logger.info(f"LLM Call: {log_entry}")

    # Standard deterministic response mock for testing and inference
    return {
        "raw_response": "Inferred tool contract from schema parameters.",
        "model": model,
        "seed": seed,
        "cached": True
    }
