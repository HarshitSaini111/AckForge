from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_prefix="ACKFORGE_", extra="ignore")

    # Contract inference uses an OpenAI-compatible chat API when a key is set, else a heuristic.
    LLM_API_KEY: str = ""
    LLM_BASE_URL: str = "https://api.groq.com/openai/v1"
    LLM_MODEL: str = "llama-3.3-70b-versatile"

    ALLOW_CUSTOM_COMMANDS: bool = False  # lets the API spawn custom stdio MCP servers
    MCP_CALL_TIMEOUT_S: float = 20.0
    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"


settings = Settings()
