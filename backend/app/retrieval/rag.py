
import ollama

from app.ingestion.pdf_ingestion import collection


EMBEDDING_MODEL = "nomic-embed-text"
LLM_MODEL = "qwen2.5:1.5b"


def retrieve_documents(question, n_results=3):
    """Retrieve the most relevant legal text chunks."""

    # Convert the user's question into an embedding
    response = ollama.embed(
        model=EMBEDDING_MODEL,
        input=question
    )

    question_embedding = response["embeddings"][0]

    # Search ChromaDB
    results = collection.query(
        query_embeddings=[question_embedding],
        n_results=n_results,
        include=["documents", "metadatas", "distances"]
    )

    retrieved_chunks = []

    documents = results.get("documents", [[]])[0]
    metadatas = results.get("metadatas", [[]])[0]
    distances = results.get("distances", [[]])[0]

    for document, metadata, distance in zip(
        documents, metadatas, distances
    ):
        retrieved_chunks.append({
            "text": document,
            "source": metadata.get("source", "Unknown"),
            "page": metadata.get("page", "Unknown"),
            "distance": distance
        })

    return retrieved_chunks


def generate_answer(question):
    """Generate an answer using retrieved legal documents."""

    retrieved_chunks = retrieve_documents(question)

    if not retrieved_chunks:
        return {
            "answer": "I could not find relevant information in the available legal document.",
            "sources": []
        }

    # Build context with source information
    context_parts = []

    for chunk in retrieved_chunks:
        context_parts.append(
            f"Source: {chunk['source']}, "
            f"Page: {chunk['page']}\n"
            f"{chunk['text']}"
        )

    context = "\n\n".join(context_parts)

    prompt = f"""
You are an Indian legal information assistant.

Answer the user's question using ONLY the legal context provided.

Instructions:
1. Answer the exact question asked.
2. Do not confuse consumer rights with the powers or functions
   of consumer protection authorities.
3. Do not repeat the same information.
4. Do not invent sections, rights, legal provisions or punishments.
5. Mention section numbers only if explicitly present in the context.
6. If the context is insufficient, clearly state that.
7. Use simple language and concise bullet points.
8. Do not force a fixed number of points.
9. Do not end sentences abruptly.

LEGAL CONTEXT:
{context}

USER QUESTION:
{question}

Provide the answer:
"""

    response = ollama.generate(
        model=LLM_MODEL,
        prompt=prompt,
        options={
            "temperature": 0.2,
            "num_predict": 450
        }
    )

    answer = response["response"].strip()

    # Prepare source references
    sources = []

    for chunk in retrieved_chunks:
        source = {
            "document": chunk["source"],
            "page": chunk["page"]
        }

        if source not in sources:
            sources.append(source)

    return {
        "answer": answer,
        "sources": sources
    }
if __name__ == "__main__":
    question = "What are the rights of a consumer under the Consumer Protection Act, 2019?"

    result = generate_answer(question)

    print("\nANSWER:")
    print(result["answer"])

    print("\nSOURCES:")
    for source in result["sources"]:
        print(source)