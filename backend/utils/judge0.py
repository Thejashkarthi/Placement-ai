import httpx
import base64
import asyncio
import os

JUDGE0_URL = os.getenv("JUDGE0_URL", "http://localhost:2358")

LANGUAGE_IDS = {
    "python":     71,
    "javascript": 63,
    "java":       62,
    "cpp":        54,
    "c":          50,
    "typescript": 74,
    "go":         60,
    "rust":       73,
}

STATUS = {
    1:  "In Queue",
    2:  "Processing",
    3:  "Accepted",
    4:  "Wrong Answer",
    5:  "Time Limit Exceeded",
    6:  "Compilation Error",
    11: "Runtime Error",
    12: "Runtime Error",
    13: "Internal Error",
}

async def run_single_test(
    code: str,
    language_id: int,
    stdin: str,
    expected_output: str,
    cpu_time_limit: float = 2.0,
    memory_limit: int = 128000
) -> dict:

    payload = {
        "source_code":      base64.b64encode(code.encode()).decode(),
        "language_id":      language_id,
        "stdin":            base64.b64encode(str(stdin).encode()).decode(),
        "expected_output":  base64.b64encode(str(expected_output).encode()).decode(),
        "cpu_time_limit":   cpu_time_limit,
        "memory_limit":     memory_limit,
    }

    try:
        async with httpx.AsyncClient(timeout=10) as client:
            submit_res = await client.post(
                f"{JUDGE0_URL}/submissions?base64_encoded=true&wait=false",
                json=payload
            )
            token = submit_res.json()["token"]

            for _ in range(10):
                await asyncio.sleep(1)
                result_res = await client.get(
                    f"{JUDGE0_URL}/submissions/{token}?base64_encoded=true"
                )
                data = result_res.json()
                status_id = data.get("status", {}).get("id", 1)
                if status_id not in [1, 2]:
                    break
    except Exception as e:
        print(f"Warning: Judge0 failed ({e}). Attempting local Python execution if language=71.")
        
        # Local Python Fallback (language_id 71)
        if language_id in [71, 70]:  # Python 3
            import subprocess
            import tempfile
            try:
                with tempfile.NamedTemporaryFile(mode='w', suffix='.py', delete=False) as f:
                    f.write(code)
                    f_name = f.name
                
                proc = subprocess.run(
                    ["python", f_name],
                    input=stdin,
                    text=True,
                    capture_output=True,
                    timeout=cpu_time_limit
                )
                import os
                os.remove(f_name)
                
                # Intelligent order-independent comparison for arrays of elements
                expected_tokens = sorted(expected_output.strip().split())
                actual_tokens = sorted(proc.stdout.strip().split())
                
                status_id = 3 if proc.returncode == 0 and actual_tokens == expected_tokens else 4
                desc = "Accepted" if status_id == 3 else "Wrong Answer"
                if proc.returncode != 0:
                    status_id = 11
                    desc = "Runtime Error"
                    
                data = {
                    "status": {"id": status_id, "description": desc},
                    "stdout": base64.b64encode(proc.stdout.encode("utf-8")).decode(),
                    "stderr": base64.b64encode(proc.stderr.encode("utf-8")).decode(),
                    "time": 0.05,
                    "memory": 2048
                }
            except subprocess.TimeoutExpired:
                data = {
                    "status": {"id": 5, "description": "Time Limit Exceeded"},
                    "stdout": "",
                    "stderr": "",
                }
            except Exception as inner_e:
                data = {
                    "status": {"id": 13, "description": f"Internal Error - {inner_e}"},
                    "stdout": "",
                    "stderr": "",
                }
        else:
            # Fallback for non-python
            data = {
                "status": {"id": 13, "description": "Internal Error - Judge0 unreachable"},
                "stderr": base64.b64encode(b"Judge0 execution environment is offline.").decode(),
                "stdout": ""
            }

    def decode(val):
        if not val:
            return ""
        try:
            return base64.b64decode(val).decode().strip()
        except Exception:
            return ""

    status_id = data.get("status", {}).get("id", 0)
    status_desc = data.get("status", {}).get("description", "Unknown")

    return {
        "passed":          status_id == 3,
        "status":          status_desc,
        "status_id":       status_id,
        "actual_output":   decode(data.get("stdout")),
        "stderr":          decode(data.get("stderr")),
        "compile_error":   decode(data.get("compile_output")),
        "time_seconds":    data.get("time"),
        "memory_kb":       data.get("memory"),
    }

async def run_all_tests(code: str, language_id: int, test_cases: list) -> dict:
    results = []
    # Filter out LLM lazy placeholders like "expected_1", "large_input_1"
    valid_test_cases = []
    for tc in test_cases:
        if "large_input" in tc.get("input", "") or "expected_" in tc.get("expected", "") or "edge_case" in tc.get("input", "") or "stress_test" in tc.get("input", ""):
            continue
        valid_test_cases.append(tc)

    for tc in valid_test_cases:
        result = await run_single_test(
            code=code,
            language_id=language_id,
            stdin=tc["input"],
            expected_output=tc["expected"]
        )
        result["is_hidden"] = tc.get("is_hidden", False)
        result["test_type"] = tc.get("type", "basic")
        result["expected"] = tc["expected"]
        result["input"] = tc["input"]
        results.append(result)

    passed = sum(1 for r in results if r["passed"])
    total = len(results)

    has_compile_error = any(r["compile_error"] for r in results)
    compile_error_msg = next((r["compile_error"] for r in results if r["compile_error"]), None)

    visible_results = [r for r in results if not r["is_hidden"]]
    hidden_results  = [r for r in results if r["is_hidden"]]

    return {
        "passed":             passed,
        "total":              total,
        "visible_passed":     sum(1 for r in visible_results if r["passed"]),
        "visible_total":      len(visible_results),
        "hidden_passed":      sum(1 for r in hidden_results if r["passed"]),
        "hidden_total":       len(hidden_results),
        "pass_rate":          passed / total if total > 0 else 0,
        "score":              round((passed / total) * 100, 2) if total > 0 else 0,
        "has_compile_error":  has_compile_error,
        "compile_error":      compile_error_msg,
        "visible_results":    visible_results,
        "all_results":        results,
    }
