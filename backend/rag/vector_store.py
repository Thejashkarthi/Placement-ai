import chromadb
from chromadb.utils.embedding_functions import SentenceTransformerEmbeddingFunction
import os

CHROMA_HOST = os.getenv("CHROMA_HOST", "localhost")
CHROMA_PORT = int(os.getenv("CHROMA_PORT", "8001"))

_client = None
_embedding_fn = None

def get_client():
    global _client
    if _client is None:
        _client = chromadb.HttpClient(
            host=CHROMA_HOST, 
            port=CHROMA_PORT
        )
    return _client

def get_embedding_fn():
    global _embedding_fn
    if _embedding_fn is None:
        _embedding_fn = SentenceTransformerEmbeddingFunction(
            model_name="paraphrase-MiniLM-L3-v2"
        )
    return _embedding_fn

def get_question_bank():
    return get_client().get_or_create_collection(
        "question_bank", 
        embedding_function=get_embedding_fn()
    )

def get_hiring_patterns():
    return get_client().get_or_create_collection(
        "hiring_patterns", 
        embedding_function=get_embedding_fn()
    )

def get_eval_rubrics():
    return get_client().get_or_create_collection(
        "eval_rubrics", 
        embedding_function=get_embedding_fn()
    )

def get_student_memory():
    return get_client().get_or_create_collection(
        "student_memory", 
        embedding_function=get_embedding_fn()
    )
