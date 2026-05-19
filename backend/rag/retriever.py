from rag.vector_store import (
    get_question_bank, get_eval_rubrics,
    get_hiring_patterns, get_student_memory
)
from typing import List

def retrieve_questions(role: str, domain: str, round_type: str, skills: List[str], k: int = 10) -> str:
    try:
        col = get_question_bank()
        query = f"{round_type} questions {role} {domain} {' '.join(skills[:4])}"
        results = col.query(query_texts=[query], n_results=k, where={"type": round_type} if round_type else None)
        docs = results.get("documents", [[]])[0]
        return "\n\n".join(docs) if docs else "No reference questions found in question bank."
    except Exception as e:
        print(f"RAG Error (questions): {e}")
        return "No reference questions found. Proceed with general knowledge."

def retrieve_rubric(round_type: str, domain: str = "", question_type: str = "") -> str:
    try:
        col = get_eval_rubrics()
        query = f"evaluation rubric {round_type} {domain} {question_type}".strip()
        results = col.query(query_texts=[query], n_results=3)
        docs = results.get("documents", [[]])[0]
        return "\n\n".join(docs) if docs else "Use general evaluation criteria based on best practices."
    except Exception as e:
        print(f"RAG Error (rubric): {e}")
        return "Use standard professional evaluation criteria."

def retrieve_hiring_patterns(role: str, company: str) -> str:
    try:
        col = get_hiring_patterns()
        query = f"hiring process {role} {company} interview rounds"
        results = col.query(query_texts=[query], n_results=5)
        docs = results.get("documents", [[]])[0]
        return "\n\n".join(docs) if docs else "No hiring pattern data found."
    except Exception as e:
        print(f"RAG Error (hiring): {e}")
        return "No hiring pattern database data available."

def save_student_memory(student_id: str, round_name: str, summary: str):
    try:
        col = get_student_memory()
        col.upsert(
            ids=[f"{student_id}_{round_name}"],
            documents=[summary],
            metadatas=[{"student_id": student_id, "round": round_name}]
        )
    except Exception as e:
        print(f"RAG Error (saving memory): {e}")

def retrieve_student_memory(student_id: str) -> str:
    try:
        col = get_client().get_collection("student_memory")
        results = col.query(
            query_texts=["performance summary"],
            n_results=5,
            where={"student_id": student_id}
        )
        docs = results.get("documents", [[]])[0]
        return "\n".join(docs) if docs else "No previous round data available."
    except Exception as e:
        print(f"RAG Error (retrieval memory): {e}")
        return "No previous context available."
