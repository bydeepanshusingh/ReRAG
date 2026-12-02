# ReRAG – AI-Powered Document Assistant

**A Self-Evaluating Corrective Retrieval-Augmented Generation (RAG) Pipeline**

ReRAG is an AI-powered document assistant designed to improve question answering over user-uploaded documents. It evaluates retrieved context and performs corrective retrieval when the initial results are insufficient or irrelevant.

## Key Features

- PDF document ingestion and processing
- Semantic search and document retrieval
- Context relevance evaluation
- Automatic query rewriting
- Corrective retrieval when relevant context is insufficient
- AI-powered answer generation
- Interactive web interface

## Technology Stack

| Component | Technologies |
|---|---|
| Frontend | React.js, Vite, CSS |
| Backend | Python, FastAPI |
| Workflow Orchestration | LangGraph |
| Vector Database | Qdrant, FAISS |
| Embeddings | Hugging Face Sentence Transformers |
| Language Model | NVIDIA Nemotron |

## How It Works

1. **Document Ingestion:** Upload and process PDF documents.
2. **Chunking & Embedding:** Split documents into chunks and generate vector embeddings.
3. **Retrieval:** Retrieve relevant document chunks based on the user's question.
4. **Evaluation:** Evaluate the relevance and quality of retrieved context.
5. **Corrective Retrieval:** Rewrite the query and retrieve again when the initial context is insufficient.
6. **Answer Generation:** Generate a response using the evaluated context.

## Project Architecture

```text
User
  |
React.js Frontend
  |
FastAPI Backend
  |
LangGraph Workflow
  |
Document Retrieval
  |
Context Evaluation
  |
  +---- Relevant ----> Answer Generation
  |
  +---- Insufficient -> Query Rewriting
                           |
                     Corrective Retrieval
                           |
                     Answer Generation
```

## Project Objective

To develop a document-based AI assistant that improves retrieval quality through self-evaluation and corrective retrieval instead of relying solely on the initial search results.

## Developer

**Deepanshu Singh**

- GitHub: [@bydeepanshusingh](https://github.com/bydeepanshusingh)
- Project: [ReRAG](https://github.com/bydeepanshusingh/ReRAG)

---

*Built as an AI/ML project exploring Retrieval-Augmented Generation and intelligent document question answering.*
