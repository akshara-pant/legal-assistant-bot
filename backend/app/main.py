
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel

from app.ingestion.pdf_ingestion import ingest_documents
from app.retrieval.rag import generate_answer

PROJECT_ROOT = Path(__file__).resolve().parents[2]
FRONTEND_DIR = PROJECT_ROOT / "frontend"

app = FastAPI(
    title="Indian Legal Assistant API",
    description="A legal information chatbot using Indian legislation, RAG and Ollama.",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve frontend CSS and JavaScript
app.mount(
    "/static",
    StaticFiles(directory=str(FRONTEND_DIR)),
    name="static"
)

# Open chatbot homepage
@app.get("/")
def serve_frontend():
    return FileResponse(FRONTEND_DIR / "index.html")


class ChatRequest(BaseModel):
    question: str


@app.get("/health")
def health_check():
    return {
        "status": "running",
        "message": "Indian Legal Assistant API is working"
    }


@app.post("/ingest")
def ingest():
    try:
        ingest_documents()
        return {
            "status": "success",
            "message": "Document ingestion completed"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/chat")
def chat(request: ChatRequest):
    question = request.question.strip()

    if not question:
        raise HTTPException(
            status_code=400,
            detail="Question cannot be empty"
        )

    try:
        result = generate_answer(question)

        return {
            "question": question,
            "answer": result["answer"],
            "sources": result["sources"]
        }

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Error generating answer: {str(e)}"
        )
