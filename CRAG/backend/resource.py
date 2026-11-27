"""Shared setup used by the nodes: settings, embeddings, Qdrant, retriever, reranker."""
from pathlib import Path
import atexit
from dotenv import load_dotenv
from langchain_qdrant import QdrantVectorStore
from langchain_text_splitters import RecursiveCharacterTextSplitter
from qdrant_client import QdrantClient
from qdrant_client.models import Distance, VectorParams
from sentence_transformers import CrossEncoder

from backend.model.model import Embed_llm

load_dotenv()

# ---------------- settings ----------------
COLLECTION = "rerag_docs"
MAX_ATTEMPTS = 3      # total retrievals (first search + 2 rewrites)
RETRIEVE_K = 10       # candidate chunks from Qdrant
RERANK_TOP_N = 3      # chunks kept after rerank

# Qdrant data folder -> E:\CRAG\qdrant_data (always the same place, whatever folder you run from)
QDRANT_PATH = str(Path(__file__).resolve().parent.parent / "qdrant_data")

# ---------------- embeddings ----------------
embeddings = Embed_llm
VECTOR_SIZE = len(embeddings.embed_query("test"))   # works for any embedding model

# ---------------- chunking ----------------
text_splitter = RecursiveCharacterTextSplitter(chunk_size=500, chunk_overlap=50)

# ---------------- Qdrant ----------------
qdrant = QdrantClient(path=QDRANT_PATH)
atexit.register(qdrant.close)
if not qdrant.collection_exists(COLLECTION):
    qdrant.create_collection(
        COLLECTION,
        vectors_config=VectorParams(size=VECTOR_SIZE, distance=Distance.COSINE),
    )

vectorstore = QdrantVectorStore(
    client=qdrant,
    collection_name=COLLECTION,
    embedding=embeddings,
)

retriever = vectorstore.as_retriever(search_kwargs={"k": RETRIEVE_K})

# ---------------- reranker ----------------
reranker = CrossEncoder("cross-encoder/ms-marco-MiniLM-L-6-v2")