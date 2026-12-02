# § Legal Assistant

### Indian Law Information — Powered by Local AI

A locally running Indian legal information chatbot that uses Retrieval-Augmented Generation (RAG) to answer questions from Indian legislation. Built with Python, FastAPI, ChromaDB and Ollama.

![Legal Assistant Screenshot](docs/screenshots/image.png)

## Overview

Legal Assistant is a practice project exploring how Large Language Models (LLMs) and Retrieval-Augmented Generation can be used to make legal information more accessible.

Users can ask questions in natural language and receive AI-generated responses grounded in relevant sections of the uploaded legal document, along with source document and page references.

The application processes documents and generates responses locally using Ollama, without relying on paid external AI APIs.

## Features

- **Document ingestion:** Extracts text from PDF legal documents.
- **RAG-based retrieval:** Converts document chunks into embeddings and retrieves relevant context using ChromaDB.
- **Local LLM inference:** Generates answers using Qwen 2.5 through Ollama.
- **Source references:** Displays the source document and page numbers associated with retrieved context.
- **Interactive chat interface:** Includes conversation history, new conversations and theme switching.
- **Local processing:** Runs the backend, vector database and language model locally.

## Tech Stack

| Component | Technology |
|---|---|
| Backend | Python, FastAPI |
| Frontend | HTML, CSS, JavaScript |
| LLM | Qwen 2.5 (1.5B) |
| LLM Runtime | Ollama |
| Embeddings | nomic-embed-text |
| Vector Database | ChromaDB |
| PDF Processing | PyMuPDF |
| API | REST |

## Architecture

1. **Document ingestion:** PDF files are read and divided into smaller text chunks.
2. **Embedding generation:** Ollama generates embeddings using `nomic-embed-text`.
3. **Vector storage:** Document embeddings and metadata are stored in ChromaDB.
4. **Query processing:** A user's question is converted into an embedding.
5. **Context retrieval:** ChromaDB retrieves relevant document chunks.
6. **Answer generation:** Retrieved context is passed to Qwen 2.5 through Ollama.
7. **Response delivery:** FastAPI returns the generated answer and source references to the frontend.

## Project Structure

```text
legal-assistant-bot/
├── backend/
│   ├── app/
│   │   ├── ingestion/
│   │   │   └── pdf_ingestion.py
│   │   ├── retrieval/
│   │   │   └── rag.py
│   │   └── main.py
│   └── requirements.txt
├── frontend/
│   ├── index.html
│   ├── style.css
│   └── script.js
├── data/
│   ├── raw/
│   │   └── legal_documents/
│   └── chroma_db/
├── docs/
│   └── screenshots/
│       └── image.png
├── app.py
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

- Python 3.10 or later
- Ollama installed
- Git

### 1. Clone the repository

```bash
git clone YOUR_REPOSITORY_URL
cd legal-assistant-bot
```

### 2. Create and activate a virtual environment

```powershell
python -m venv backend/.venv
.\backend\.venv\Scripts\Activate.ps1
```

### 3. Install dependencies

```bash
pip install -r backend/requirements.txt
```

### 4. Download the Ollama models

```bash
ollama pull qwen2.5:1.5b
ollama pull nomic-embed-text
```

### 5. Add legal documents

Place your PDF legal documents inside:

```text
data/raw/legal_documents/
```

The initial project corpus uses the Consumer Protection Act, 2019.

### 6. Ingest the documents

```powershell
cd backend
python -m app.ingestion.pdf_ingestion
cd ..
```

This generates document embeddings and stores them in the local ChromaDB database.

### 7. Run the application

From the project root, with the virtual environment activated:

```bash
python app.py
```

The launcher starts the required local services and opens the application in your browser.

The application is available at:

`http://127.0.0.1:8000`

## Current Scope and Limitations

- The initial knowledge base focuses on the Consumer Protection Act, 2019.
- Responses depend on the quality and coverage of the uploaded documents and retrieved context.
- LLM-generated responses may contain inaccuracies and should be verified against the original legislation.
- This project is an educational legal-information tool, not a substitute for professional legal advice.
- The application runs locally and is not currently deployed as a public service.

## Disclaimer

This project is intended for educational and demonstration purposes only. It does not provide professional legal advice. Always consult the relevant legislation or a qualified legal professional before making legal decisions.