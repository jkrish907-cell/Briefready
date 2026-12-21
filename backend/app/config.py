import os
import math
from pathlib import Path

from dotenv import load_dotenv


ENV_PATH = Path(__file__).resolve().parents[1] / ".env"

load_dotenv(ENV_PATH)


AI_PROVIDER = os.getenv(
    "AI_PROVIDER", "mock"
).strip().lower()

ADAPTION_API_KEY = os.getenv(
    "ADAPTION_API_KEY", ""
).strip()

MODEL_NAME = os.getenv(
    "MODEL_NAME", ""
).strip()

AI_TIMEOUT = float(
    os.getenv("AI_TIMEOUT", "90")
)

AI_MAX_OUTPUT_TOKENS = int(
    os.getenv("AI_MAX_OUTPUT_TOKENS", "8192")
)

if AI_PROVIDER not in {"mock", "adaption"}:
    raise ValueError(
        "AI_PROVIDER must be mock or adaption"
    )

if AI_PROVIDER == "adaption":

    if not ADAPTION_API_KEY:
        raise ValueError(
            "ADAPTION_API_KEY is required"
        )

    if not MODEL_NAME:
        raise ValueError(
            "MODEL_NAME is required"
        )


if AI_TIMEOUT <= 0 or not math.isfinite(AI_TIMEOUT):
    raise ValueError(
        "AI_TIMEOUT must be positive and finite"
    )


if AI_MAX_OUTPUT_TOKENS <= 0:
    raise ValueError(
        "AI_MAX_OUTPUT_TOKENS must be positive"
    )