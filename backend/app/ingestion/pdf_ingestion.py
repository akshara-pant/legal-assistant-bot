
from pathlib import Path
import hashlib

import chromadb
import pymupdf
import ollama

# Project paths
PROJECT_ROOT = Path(__file__).resolve().parents[3]

PDF_DIR = PROJECT_ROOT / "data" / "raw" / "legal_documents"
DB_DIR = PROJECT_ROOT / "data" / "chroma_db"

DB_DIR.mkdir(parents=True, exist_ok=True)

# ChromaDB setup
client = chromadb.PersistentClient(path=str(DB_DIR))

collection = client.get_or_create_collection(
    name="indian_legal_documents"
)


def extract_pdf_text(pdf_path):
    """Extract text page by page from a PDF."""

    pages = []

    document = pymupdf.open(pdf_path)

    for page_number, page in enumerate(document, start=1):
        text = page.get_text("text").strip()

        if text:
            pages.append({
                "page": page_number,
                "text": text
            })

    document.close()
    return pages


def create_chunks(text, chunk_size=400, overlap=60):
    """Split text into overlapping word chunks."""

    words = text.split()
    chunks = []

    start = 0

    while start < len(words):
        end = start + chunk_size
        chunk = " ".join(words[start:end])

        if chunk.strip():
            chunks.append(chunk)

        start += chunk_size - overlap

    return chunks


def ingest_documents():
    pdf_files = list(PDF_DIR.glob("*.pdf"))

    if not pdf_files:
        print(f"No PDFs found in: {PDF_DIR}")
        return

    total_chunks = 0

    for pdf_path in pdf_files:
        print(f"\nProcessing: {pdf_path.name}")

        pages = extract_pdf_text(pdf_path)

        if not pages:
            print("No extractable text found. This PDF may be scanned.")
            continue

        for page_data in pages:
            chunks = create_chunks(page_data["text"])

            for index, chunk in enumerate(chunks):
                chunk_id = hashlib.md5(
                    f"{pdf_path.name}_{page_data['page']}_{index}".encode()
                ).hexdigest()

                embedding_response = ollama.embed(
                    model="nomic-embed-text",
                    input=chunk
                )

                embedding = embedding_response["embeddings"][0]

                collection.upsert(
                    ids=[chunk_id],
                    documents=[chunk],
                    embeddings=[embedding],
                    metadatas=[{
                        "source": pdf_path.name,
                        "page": page_data["page"]
                    }]
                )

                total_chunks += 1

        print(f"Completed: {pdf_path.name}")

    print(f"\nIngestion complete! Processed {total_chunks} chunks.")


if __name__ == "__main__":
    ingest_documents()
