ROUND_WEIGHTS = {
    "aptitude": 0.25,
    "coding":   0.45,
    "hr":       0.30,
}

CODING_FORMULA = {
    "correctness": 0.60,
    "quality":     0.40,
}

HR_WEIGHTS = {
    "communication":  0.25,
    "relevance":      0.25,
    "culture_fit":    0.20,
    "motivation":     0.15,
    "self_awareness": 0.15,
}

def calculate_overall_score(round_scores: dict) -> float:
    total_weight = 0
    weighted_sum = 0
    for round_type, score in round_scores.items():
        weight = ROUND_WEIGHTS.get(round_type, 0)
        weighted_sum += score * weight
        total_weight += weight
    return round(weighted_sum / total_weight, 2) if total_weight > 0 else 0

def calculate_coding_score(correctness: float, quality: float) -> float:
    return round(correctness * CODING_FORMULA["correctness"] + quality * CODING_FORMULA["quality"], 2)

def calculate_hr_question_score(dimensions: dict) -> float:
    return round(sum(
        dimensions.get(dim, 0) * weight
        for dim, weight in HR_WEIGHTS.items()
    ), 2)
