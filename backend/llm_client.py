"""
backend/llm_client.py

Unified LLM client with automatic fallback.
- Primary:  Groq (llama-3.3-70b-versatile) — fast, free, high limits
- Fallback: Gemini 1.5 Flash — if Groq fails or hits rate limits

All agents call call_llm(prompt) — they never know which model answered.
"""

import os
from dotenv import load_dotenv
load_dotenv()
import json
import time
import re
from groq import Groq, RateLimitError as GroqRateLimitError
from google import genai as google_genai
from google.genai import types as genai_types

# ── Initialize both clients ───────────────────────────────────────────────────
_groq = Groq(api_key=os.getenv("GROQ_API_KEY"))

_gemini_client = google_genai.Client(
    api_key=os.getenv("GEMINI_API_KEY")
)

# ── Models ────────────────────────────────────────────────────────────────────
GROQ_MODEL   = "llama-3.3-70b-versatile"
GEMINI_MODEL = "gemini-1.5-flash"

# ── System prompt used by all agents ─────────────────────────────────────────
SYSTEM_PROMPT = """You are an expert AI assistant for a campus placement platform.
Always respond with valid JSON only.
Never add markdown code fences, explanations, or text outside the JSON.
The JSON must exactly match the schema requested in the user message."""


def call_llm(prompt: str, max_tokens: int = 3000) -> dict:
    """
    Main function. Call this from every agent.
    
    Args:
        prompt:     The full prompt including JSON schema instructions
        max_tokens: Maximum tokens in response
    
    Returns:
        Parsed dict from JSON response
    
    Raises:
        ValueError: If both Groq and Gemini fail after retries
    """
    
    # ── Attempt 1: Groq ───────────────────────────────────────────────────────
    try:
        response = _groq.chat.completions.create(
            model=GROQ_MODEL,
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user",   "content": prompt}
            ],
            max_tokens=max_tokens,
            temperature=0.3,
            response_format={"type": "json_object"},  # Groq JSON mode
        )
        raw = response.choices[0].message.content
        return _safe_parse(raw)

    except GroqRateLimitError:
        print("[LLM] Groq rate limited → switching to Gemini fallback")

    except Exception as e:
        print(f"[LLM] Groq error: {e} → switching to Gemini fallback")

    # ── Attempt 2: Gemini fallback ────────────────────────────────────────────
    try:
        full_prompt = f"{SYSTEM_PROMPT}\n\n{prompt}"
        response = _gemini_client.models.generate_content(
            model="gemini-1.5-flash",
            contents=full_prompt,
            config=genai_types.GenerateContentConfig(
                temperature=0.3,
                response_mime_type="application/json"
            )
        )
        return _safe_parse(response.text)

    except Exception as e:
        print(f"[LLM] Gemini also failed: {e} → retrying in 60s")
        time.sleep(60)

    # ── Attempt 3: Final retry with Groq ─────────────────────────────────────
    try:
        response = _groq.chat.completions.create(
            model=GROQ_MODEL,
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user",   "content": prompt}
            ],
            max_tokens=max_tokens,
            temperature=0.3,
            response_format={"type": "json_object"},
        )
        raw = response.choices[0].message.content
        return _safe_parse(raw)

    except Exception as e:
        raise ValueError(f"All LLM attempts failed. Last error: {e}")


def _safe_parse(raw: str) -> dict:
    """
    Safely parse JSON from LLM response.
    Handles markdown fences that some models add despite instructions.
    """
    if not raw or not raw.strip():
        raise ValueError("LLM returned empty response")

    text = raw.strip()

    # Strip markdown code fences if present
    text = re.sub(r'^```(?:json)?\s*', '', text)
    text = re.sub(r'\s*```$', '', text)
    text = text.strip()

    try:
        return json.loads(text)
    except json.JSONDecodeError as e:
        raise ValueError(f"LLM returned invalid JSON: {e}\nRaw response: {raw[:500]}")


def call_llm_raw(prompt: str, max_tokens: int = 2000) -> str:
    """
    Same as call_llm but returns raw string instead of parsed dict.
    Use this when generating free-form text (e.g. AI summary paragraph).
    """
    try:
        response = _groq.chat.completions.create(
            model=GROQ_MODEL,
            messages=[
                {"role": "user", "content": prompt}
            ],
            max_tokens=max_tokens,
            temperature=0.5,
        )
        return response.choices[0].message.content.strip()

    except Exception as e:
        print(f"[LLM raw] Groq failed: {e} → Gemini fallback")
        response = _gemini_client.models.generate_content(
            model="gemini-1.5-flash",
            contents=prompt,
            config=genai_types.GenerateContentConfig(temperature=0.5)
        )
        return response.text.strip()
