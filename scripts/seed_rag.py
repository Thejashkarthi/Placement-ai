import os
from langchain_chroma import Chroma
from langchain_core.documents import Document
from rag.vector_store import get_question_bank, get_hiring_patterns, get_eval_rubrics

def seed_database():
    print("Seeding ChromaDB Collections...")
    
    # 1. Question Bank
    q_bank = get_question_bank()
    if q_bank.count() == 0:
        docs = [
            Document(page_content="What is a hash map? Explain its properties.", metadata={"type": "hr"}),
            Document(page_content="Given an array of integers, return the largest sum of contiguous sub-array.", metadata={"type": "coding"}),
            Document(page_content="Describe a time when you disagreed with a team member.", metadata={"type": "hr"})
        ]
        q_bank.add_documents(docs)
        print("Question bank seeded.")
        
    # 2. Hiring Patterns
    patterns = get_hiring_patterns()
    if patterns.count() == 0:
        docs = [
            Document(page_content="Microsoft hiring process: 1 online coding test, 3 technical interviews focusing on DSA, and 1 HR.", metadata={"company": "Microsoft"}),
            Document(page_content="Google hiring process: Phone screen, 4-5 onsite interviews emphasizing algorithms.", metadata={"company": "Google"})
        ]
        patterns.add_documents(docs)
        print("Hiring patterns seeded.")
        
    # 3. Eval Rubrics
    rubrics = get_eval_rubrics()
    if rubrics.count() == 0:
        docs = [
            Document(page_content="Check for time complexity, edge case handling, and cleanly written code.", metadata={"type": "coding"}),
            Document(page_content="Evaluate clarity of communication and STAR method usage.", metadata={"type": "hr"})
        ]
        rubrics.add_documents(docs)
        print("Evaluation rubrics seeded.")

if __name__ == "__main__":
    seed_database()
