from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    DATABASE_URL: str = "postgresql+asyncpg://ackforge:ackforge@localhost:5432/ackforge"
    SECRET_KEY: str = "dev-secret-key-change-in-production"
    DEBUG: bool = True
    
    class Config:
        env_file = ".env"

settings = Settings()
