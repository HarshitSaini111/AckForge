"""
LLM Gateway: the only place AckForge talks to a language model.
Every prompt and response is logged. Output is a hypothesis, never a verdict.
"""
import json
from typing import Any, Dict, Optional

import httpx

from app.core.config import settings
from app.core.logging import get_logger

logger = get_logger("ackforge.llm.gateway")


def llm_enabled() -> bool:
    return bool(settings.LLM_API_KEY)


async def invoke_llm_json(prompt: str, system_prompt: str, seed: int = 42) -> Optional[Dict[str, Any]]:
    """Calls an OpenAI-compatible chat API in JSON mode at temperature 0. Returns None on any failure."""
    if not llm_enabled():
        return None
    body = {
        "model": settings.LLM_MODEL,
        "temperature": 0,
        "seed": seed,
        "response_format": {"type": "json_object"},
        "messages": [{"role": "system", "content": system_prompt}, {"role": "user", "content": prompt}],
    }
    logger.info(json.dumps({"event": "llm_request", "model": settings.LLM_MODEL, "seed": seed, "prompt": prompt}))
    try:
        async with httpx.AsyncClient(timeout=60) as client:
            r = await client.post(f"{settings.LLM_BASE_URL}/chat/completions", json=body,
                                  headers={"Authorization": f"Bearer {settings.LLM_API_KEY}"})
            r.raise_for_status()
            content = r.json()["choices"][0]["message"]["content"]
        logger.info(json.dumps({"event": "llm_response", "model": settings.LLM_MODEL, "content": content}))
        return json.loads(content)
    except Exception as exc:  # a broken LLM must never break analysis; the heuristic takes over
        logger.info(json.dumps({"event": "llm_error", "error": repr(exc)}))
        return None
