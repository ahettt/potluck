"""Shared reporting for the check-style suites.

Each suite records named checks in PASS/FAIL lists and prints one line per check.
`report` prints the totals and fails the run (pytest or a plain `python` call) if any
check failed.
"""


def report(passed: list, failed: list) -> None:
    print(f"\n{len(passed)} passed, {len(failed)} failed")
    if failed:
        raise AssertionError("failed checks:\n  " + "\n  ".join(failed))
