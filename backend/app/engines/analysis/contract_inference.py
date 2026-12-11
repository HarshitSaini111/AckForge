"""
Tool Analysis Engine: infers which shared resources each tool reads and writes.

Two sources, both labelled and untrusted until experiments confirm them:
  "llm"        an OpenAI-compatible model (when ACKFORGE_LLM_API_KEY is set)
  "heuristic"  verbs, *_id parameters, tool names and descriptions
MCP tool annotations (readOnlyHint, idempotentHint, ...) are kept as the server's *claims*,
which the experiments later check.
"""
import json
import re
from typing import Any, Dict, List

from app.llm.gateway import invoke_llm_json

READ_VERBS = {"get", "check", "list", "read", "fetch", "search", "find", "describe", "show", "view", "query", "lookup"}
STOP = {"a", "an", "the", "of", "for", "to", "and", "or", "by", "an", "its", "it", "from", "with", "back", "before",
        "after", "current", "previously", "another", "existing", "levels", "level", "id", "using", "into", "on", "in"}


def _singular(w: str) -> str:
    return w[:-1] if len(w) > 3 and w.endswith("s") and not w.endswith(("ss", "us")) else w


def _words(text: str) -> List[str]:
    return [_singular(w) for w in re.findall(r"[a-z]+", text.lower())]


def _id_entities(tool: Dict[str, Any]) -> List[str]:
    props = (tool.get("input_schema") or {}).get("properties") or {}
    return [_singular(k[:-3]) for k in props if k.endswith("_id")]


def heuristic_contracts(tools: List[Dict[str, Any]]) -> Dict[str, Dict[str, Any]]:
    # vocabulary of resource names: entities behind *_id params plus nouns in tool names
    vocab = set()
    for t in tools:
        vocab.update(_id_entities(t))
        nouns = _words(t["name"])[1:] or _words(t["name"])  # the first word of a tool name is its verb
        vocab.update(w for w in nouns if w not in STOP and len(w) > 2)
    out = {}
    for t in tools:
        name_words = _words(t["name"])
        mentioned = set(_id_entities(t)) | set(name_words) | set(_words(t.get("description", "")))
        resources = sorted(vocab & mentioned)
        ann = t.get("annotations") or {}
        verb = name_words[0] if name_words else ""
        read_only = ann.get("readOnlyHint", verb in READ_VERBS)
        idempotent = ann.get("idempotentHint", read_only)
        out[t["name"]] = {
            "reads": resources,
            "writes": [] if read_only else resources,
            "read_only": read_only,
            "idempotent": idempotent,
            "preconditions": [f"{e} exists" for e in _id_entities(t) if not _is_creator(t, e)],
            "postconditions": [] if read_only else [f"{r} updated" for r in resources],
            "source": "heuristic",
            "confidence": 0.6 if ann else 0.45,
        }
    return out


CREATE_VERBS = {"create", "reserve", "add", "insert", "place", "open", "book", "new", "register", "start"}


def _is_creator(tool: Dict[str, Any], entity: str) -> bool:
    words = _words(tool["name"])
    return bool(words) and words[0] in CREATE_VERBS and entity in _id_entities(tool)


SYSTEM = ("You analyse MCP tools for an interaction-testing platform. For each tool, list the shared state "
          "resources it reads and writes, using the SAME short lowercase resource names across tools. "
          "Answer only with JSON.")


async def infer_contracts(tools: List[Dict[str, Any]], seed: int = 42) -> Dict[str, Dict[str, Any]]:
    contracts = heuristic_contracts(tools)
    prompt = (
        "Tools:\n" + json.dumps([{k: t[k] for k in ("name", "description", "input_schema")} for t in tools], indent=1)
        + '\n\nReturn {"tools":[{"name":str,"reads":[str],"writes":[str],"read_only":bool,"idempotent":bool,'
          '"preconditions":[str],"postconditions":[str],"confidence":0..1}]}'
    )
    answer = await invoke_llm_json(prompt, SYSTEM, seed=seed)
    for item in (answer or {}).get("tools", []):
        name = item.get("name")
        if name not in contracts:
            continue
        try:
            contracts[name].update({
                "reads": sorted({str(x) for x in item["reads"]}),
                "writes": sorted({str(x) for x in item["writes"]}),
                "read_only": bool(item["read_only"]),
                "idempotent": bool(item["idempotent"]),
                "preconditions": [str(x) for x in item.get("preconditions", [])],
                "postconditions": [str(x) for x in item.get("postconditions", [])],
                "source": "llm",
                "confidence": max(0.0, min(1.0, float(item.get("confidence", 0.5)))),
            })
        except (KeyError, TypeError, ValueError):
            continue  # malformed entry: keep the heuristic contract for this tool
    for name, c in contracts.items():
        c["review_status"] = "pending"
    return contracts
