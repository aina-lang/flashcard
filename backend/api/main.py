from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List
import requests
import base64
import json
import re

app = FastAPI(title="ZaraFlash AI API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

OLLAMA_URL = "http://ollama:11434/api/generate"
TEXT_MODEL = "llama3.2:3b"
VISION_MODEL = "llava"


# ─────────────────────────────────────────
# UTILS
# ─────────────────────────────────────────

def call_ollama(model: str, prompt: str, images: list = None, num_predict: int = 512) -> str:
    payload = {
        "model": model,
        "prompt": prompt,
        "stream": False,
        "options": {
            "num_ctx": 4096,
            "num_predict": num_predict,
            "temperature": 0.4,
        }
    }
    if images:
        payload["images"] = images

    try:
        response = requests.post(OLLAMA_URL, json=payload, timeout=120)
        response.raise_for_status()
        return response.json().get("response", "")
    except requests.exceptions.Timeout:
        raise HTTPException(status_code=504, detail="Ollama timeout — modèle trop lent")
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Erreur Ollama: {str(e)}")


def extract_json(text: str) -> any:
    """Extrait le premier bloc JSON valide d'une réponse texte."""
    # Cherche un bloc ```json ... ```
    match = re.search(r"```(?:json)?\s*([\s\S]*?)```", text)
    if match:
        try:
            return json.loads(match.group(1).strip())
        except json.JSONDecodeError:
            pass

    # Cherche un tableau JSON brut [ ... ]
    match = re.search(r"(\[[\s\S]*?\])", text)
    if match:
        try:
            return json.loads(match.group(1))
        except json.JSONDecodeError:
            pass

    # Cherche un objet JSON brut { ... }
    match = re.search(r"(\{[\s\S]*?\})", text)
    if match:
        try:
            return json.loads(match.group(1))
        except json.JSONDecodeError:
            pass

    return None


# ─────────────────────────────────────────
# MODÈLES
# ─────────────────────────────────────────

class ChatRequest(BaseModel):
    prompt: str


class FlashcardGenerateRequest(BaseModel):
    text: str
    language: str = "fr"
    count: int = 10
    deck_name: Optional[str] = None


class FlashcardExplainRequest(BaseModel):
    front: str
    back: str
    language: str = "fr"


class QuizRequest(BaseModel):
    cards: List[dict]  # [{ "front": "...", "back": "..." }]
    language: str = "fr"
    count: int = 5


class CorrectAnswerRequest(BaseModel):
    question: str
    expected_answer: str
    user_answer: str
    language: str = "fr"


class FlashcardFromImageRequest(BaseModel):
    language: str = "fr"
    count: int = 10
    deck_name: Optional[str] = None


# ─────────────────────────────────────────
# 1. CHAT GÉNÉRAL
# ─────────────────────────────────────────

@app.post("/chat")
def chat(req: ChatRequest):
    response = requests.post(OLLAMA_URL, json={
        "model": TEXT_MODEL,
        "prompt": req.prompt,
        "stream": False,
        "options": {"num_ctx": 2048, "num_predict": 150, "temperature": 0.7}
    })
    return response.json()


# ─────────────────────────────────────────
# 2. GÉNÉRER FLASHCARDS DEPUIS TEXTE
# ─────────────────────────────────────────

@app.post("/flashcard/generate-from-text")
def generate_flashcards_from_text(req: FlashcardGenerateRequest):
    """
    Génère N flashcards (front/back) depuis un texte brut.
    """
    lang_instruction = "en French" if req.language == "fr" else "in English"
    prompt = f"""You are an expert educational flashcard creator.
From the following text, extract exactly {req.count} flashcards {lang_instruction}.
Each flashcard must have a clear question on the front and a concise answer on the back.

Text:
\"\"\"
{req.text}
\"\"\"

Respond ONLY with a valid JSON array, no extra text, no markdown, in this exact format:
[
  {{"front": "Question here?", "back": "Answer here."}},
  ...
]
"""
    raw = call_ollama(TEXT_MODEL, prompt, num_predict=1024)
    cards = extract_json(raw)

    if not cards or not isinstance(cards, list):
        raise HTTPException(status_code=422, detail="Impossible de parser les flashcards générées")

    # Nettoyer et valider
    valid_cards = [
        {"front": c.get("front", "").strip(), "back": c.get("back", "").strip()}
        for c in cards
        if c.get("front") and c.get("back")
    ]

    return {"cards": valid_cards, "count": len(valid_cards), "deck_name": req.deck_name}


# ─────────────────────────────────────────
# 3. GÉNÉRER FLASHCARDS DEPUIS IMAGE (OCR)
# ─────────────────────────────────────────

@app.post("/flashcard/generate-from-image")
def generate_flashcards_from_image(
    language: str = "fr",
    count: int = 10,
    deck_name: Optional[str] = None,
    image: UploadFile = File(...)
):
    """
    OCR + génération de flashcards depuis une photo (cours, cahier, PDF scanné).
    Utilise LLaVA pour la vision.
    """
    img_bytes = image.file.read()
    img_b64 = base64.b64encode(img_bytes).decode()

    lang_instruction = "en French" if language == "fr" else "in English"

    prompt = f"""You are an expert educational flashcard creator with OCR capabilities.
Look at this image (it could be a course page, notebook, or textbook).
1. Extract ALL the visible text content from the image.
2. Create exactly {count} flashcards {lang_instruction} based on the content.

Respond ONLY with a valid JSON object, no markdown, in this exact format:
{{
  "extracted_text": "All the text you found in the image...",
  "cards": [
    {{"front": "Question here?", "back": "Answer here."}},
    ...
  ]
}}
"""
    raw = call_ollama(VISION_MODEL, prompt, images=[img_b64], num_predict=2048)
    result = extract_json(raw)

    if not result:
        raise HTTPException(status_code=422, detail="Impossible d'analyser l'image")

    cards = result.get("cards", [])
    extracted_text = result.get("extracted_text", "")

    valid_cards = [
        {"front": c.get("front", "").strip(), "back": c.get("back", "").strip()}
        for c in cards
        if c.get("front") and c.get("back")
    ]

    return {
        "cards": valid_cards,
        "count": len(valid_cards),
        "extracted_text": extracted_text,
        "deck_name": deck_name
    }


# ─────────────────────────────────────────
# 4. EXPLIQUER UNE CARTE
# ─────────────────────────────────────────

@app.post("/flashcard/explain")
def explain_card(req: FlashcardExplainRequest):
    """
    Fournit une explication simple et pédagogique d'une flashcard.
    """
    lang = "en français" if req.language == "fr" else "in English"
    prompt = f"""Tu es un professeur expert et pédagogue. Explique simplement la notion suivante {lang}.

Question: {req.front}
Réponse: {req.back}

Fournis:
1. Une explication simple (2-3 phrases max)
2. Un exemple concret du monde réel
3. Un moyen mnémotechnique pour retenir la réponse

Réponds en texte simple, sans markdown ni JSON.
"""
    explanation = call_ollama(TEXT_MODEL, prompt, num_predict=300)
    return {"explanation": explanation.strip()}


# ─────────────────────────────────────────
# 5. GÉNÉRER UN QUIZ QCM
# ─────────────────────────────────────────

@app.post("/flashcard/quiz")
def generate_quiz(req: QuizRequest):
    """
    Génère un QCM (4 choix) depuis une liste de flashcards.
    """
    if not req.cards:
        raise HTTPException(status_code=400, detail="La liste de cartes est vide")

    lang_instruction = "en français" if req.language == "fr" else "in English"
    cards_text = "\n".join([f"- Q: {c['front']} | R: {c['back']}" for c in req.cards[:20]])

    prompt = f"""Tu es un créateur de quiz pédagogique. Génère {req.count} questions QCM {lang_instruction} basées sur ces flashcards:

{cards_text}

Chaque question doit avoir:
- 1 bonne réponse
- 3 mauvaises réponses plausibles

Réponds UNIQUEMENT avec un tableau JSON valide, sans texte supplémentaire:
[
  {{
    "question": "La question ici?",
    "correct": "La bonne réponse",
    "options": ["Bonne réponse", "Mauvaise 1", "Mauvaise 2", "Mauvaise 3"]
  }},
  ...
]
"""
    raw = call_ollama(TEXT_MODEL, prompt, num_predict=1024)
    quiz = extract_json(raw)

    if not quiz or not isinstance(quiz, list):
        raise HTTPException(status_code=422, detail="Impossible de générer le quiz")

    return {"questions": quiz, "count": len(quiz)}


# ─────────────────────────────────────────
# 6. CORRIGER UNE RÉPONSE
# ─────────────────────────────────────────

@app.post("/flashcard/correct")
def correct_answer(req: CorrectAnswerRequest):
    """
    Évalue si la réponse de l'utilisateur est correcte et donne un feedback.
    """
    lang = "en français" if req.language == "fr" else "in English"
    prompt = f"""Tu es un correcteur pédagogique. Évalue la réponse de l'étudiant {lang}.

Question: {req.question}
Réponse attendue: {req.expected_answer}
Réponse de l'étudiant: {req.user_answer}

Réponds UNIQUEMENT avec ce JSON:
{{
  "is_correct": true/false,
  "score": 0-100,
  "feedback": "Feedback court et encourageant",
  "correct_answer": "La bonne réponse complète"
}}
"""
    raw = call_ollama(TEXT_MODEL, prompt, num_predict=256)
    result = extract_json(raw)

    if not result:
        # Fallback basique
        is_correct = req.user_answer.lower().strip() in req.expected_answer.lower().strip()
        return {
            "is_correct": is_correct,
            "score": 100 if is_correct else 0,
            "feedback": "Bonne réponse !" if is_correct else "Ce n'est pas tout à fait ça.",
            "correct_answer": req.expected_answer
        }

    return result


# ─────────────────────────────────────────
# 7. VISION GÉNÉRALE (OCR brut)
# ─────────────────────────────────────────

@app.post("/vision")
def vision(prompt: str = "Extrais tout le texte visible dans cette image.", image: UploadFile = File(...)):
    img_bytes = image.file.read()
    img_b64 = base64.b64encode(img_bytes).decode()
    response = requests.post(OLLAMA_URL, json={
        "model": VISION_MODEL,
        "prompt": prompt,
        "images": [img_b64],
        "stream": False
    })
    return response.json()


# ─────────────────────────────────────────
# 8. HEALTH CHECK
# ─────────────────────────────────────────

@app.get("/")
def root():
    return {"status": "ok", "message": "ZaraFlash AI API running", "version": "1.0.0"}


@app.get("/health")
def health():
    try:
        r = requests.get("http://ollama:11434/api/tags", timeout=5)
        models = [m["name"] for m in r.json().get("models", [])]
        return {"status": "ok", "ollama": "connected", "models": models}
    except Exception as e:
        return {"status": "degraded", "ollama": "unreachable", "error": str(e)}
