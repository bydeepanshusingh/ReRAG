from backend.graph.state import GraphState
from backend.model.model import Generator_llm


def generate_node(state: GraphState) -> dict:
    question = state["question"]
    documents = state["documents"]

    context = "\n\n".join(doc.page_content for doc in documents)

    prompt = f"""
Answer the user's question using only
the information provided in the context.

User question:
{question}

Context:
{context}

If the answer is not present in the context,
say that the information is not available.

Give a clear and concise answer.
"""

    response = Generator_llm.invoke(prompt)
    answer = getattr(response, "content", response)

    # PyPDFLoader stores 0-based page numbers in metadata
    sources = sorted({
        f"{doc.metadata.get('file_name', doc.metadata.get('source', 'unknown'))} "
        f"(page {doc.metadata.get('page', 0) + 1})"
        for doc in documents
    })

    return {"answer": answer, "sources": sources}