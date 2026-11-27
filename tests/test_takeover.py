"""Demo branch: taking over an existing project, and the four kinds of checks on the test wall (functional / security / compliance / store listing)."""

import asyncio

from teamkit import OUTPUTS, FakeManager, act, default_tests, drive, finish, make_run, mini_team, mod, sh

gitwork, checks, constants = mod("gitwork"), mod("checks"), mod("constants")


def test_case_ids_of_the_four_groups_sort_by_group_then_number():
    ids = ["STORE-2", "AC-10", "SEC-1", None, "COMP-3", "AC-2", "STORE-1"]
    assert sorted(ids, key=checks.case_order) == ["AC-2", "AC-10", "SEC-1", "COMP-3", "STORE-1", "STORE-2", None]
    assert checks.AC_RE.match("STORE-7 The account can be deleted outside the app").group(1) == "STORE-7"
    assert checks.AC_RE.match("SEC-1 No plain-text phone numbers in the logs").group(1) == "SEC-1"
    assert checks.AC_RE.match("XYZ-1 another prefix") is None


def test_an_existing_project_keeps_its_title_and_is_committed_as_taken_over(tmp_path):
    src = tmp_path / "im"
    (src / "server").mkdir(parents=True)
    (src / "README.md").write_text("# Our IM\n\nIntroduction\n", encoding="utf-8")
    (src / "server" / "app.js").write_text("// server\n", encoding="utf-8")
    (src / "node_modules").mkdir()
    (src / "node_modules" / "x.js").write_text("", encoding="utf-8")

    async def go():
        repo = tmp_path / "runs" / "r1" / "repo"
        base = await gitwork.create_repo(src, repo, "Add account deletion", "Add account deletion", existing=True)
        return repo, base

    repo, base = asyncio.run(go())
    readme = (repo / "README.md").read_text(encoding="utf-8")
    assert readme.startswith("# Our IM\n") and readme.rstrip().endswith("## Request\n\nAdd account deletion")
    assert (repo / "server" / "app.js").exists() and not (repo / "node_modules").exists()
    assert sh(repo, "log", "-1", "--format=%s").strip() == "Take over: Add account deletion"
    assert len(base) == 40


def test_a_review_names_who_fixes_what():
    roles = mod("team").load_team(constants.TEAM_DIR / "team-aidlc.json")["roles"]
    targets = mod("team").review_targets
    text = ("**1. File authorization can be bypassed** (Owner: Backend)\n**2. Account deletion is not a real delete** (Owner: Backend; Owner: Frontend / Mobile / UX design)\n"
            "- The checks have a hole too (Owner: Compliance)\n**3. The camera entry is gone** (Owner: Mobile)")
    assert targets(text, roles) == ["designer", "compliance", "backend", "frontend", "mobile"]
    assert targets("DONE: Needs changes\nSend back: backend, Android\n(Owner: Ops)", roles) == ["backend", "mobile"]  # its own line wins
    assert targets("Needs changes: nobody is named", roles) == [] and targets("(Owner: the reviewer)", roles) == []  # the reviewer writes nothing
    # one Send back line per role, as list items (r10135470: the second one alone was read, then neither)
    review = ("DONE: Needs changes: the backend gets around the check with escaping\n\n### F-1\n- How to fix: ...\n- Send back: Tester (change the regex in `tests/ac-server-password.test.js:165`)\n"
              "- Send back: Backend (remove the escaping in `sendCheck`)\n")
    assert targets(review, roles) == ["tester", "backend"]
    assert targets("1. Send back: Web\n2. **Send back**: Backend", roles) == ["backend", "frontend"]


def _review_flow(tmp_path, verdicts, limit):
    team = mini_team()
    team["defaults"]["max_review_rounds"] = limit
    reviews, fixes = [], []

    async def go():
        mgr = FakeManager()
        run = make_run(tmp_path, mgr, default_tests(), team=team, requirement="Small requirement")
        said = iter(verdicts)

        def behave(a, role):
            if role == "reviewer":
                reviews.append(a.task)
                verdict = next(said)
                a.result, a.done = f"I checked all the changes.\n\nDONE: {verdict}", True  # a session's reply is whole
            elif "The review comments follow verbatim" in a.task:
                fixes.append(role)
                act(a, {"backend/server.js": f"// v2 validate email {len(fixes)}\n"})
                finish(a, "changed as the review says")
            else:
                act(a, OUTPUTS[role])
                finish(a)

        await drive(run, mgr, behave)
        return run, mgr

    run, mgr = asyncio.run(go())
    return run, mgr, reviews, fixes


def test_a_review_that_says_change_it_goes_back_to_the_named_roles_and_is_looked_at_again(tmp_path):
    run, mgr, reviews, fixes = _review_flow(tmp_path, ["Needs changes: one item\n\n1. The email is not validated (Owner: Backend)", "Ready to ship"], limit=2)
    assert fixes == ["backend"] and run.s["status"] == "done" and run.s["review_rounds"] == 1
    fix = run.lane("backend")["attempts"][-1]
    assert fix["kind"] == "review" and fix["via"] == "continue" and "The email is not validated (Owner: Backend)" in fix["task"]
    assert any(e["kind"] == "bounce" and e["text"] == "The review says Needs changes; sent back to Backend (review round 1)" for e in run.events)
    assert "This is review round 2" in reviews[1] and "The email is not validated" in reviews[1]  # the reviewer checks its own list again
    assert [e["text"] for e in run.events if e["kind"] == "run"][-1] == "Run complete: the review says Ready to ship"


def test_after_its_rounds_a_review_that_still_says_change_it_goes_to_a_person(tmp_path):
    run, _, reviews, fixes = _review_flow(tmp_path, ["Needs changes: one (Owner: Backend)", "Needs changes: two (Owner: Backend)"], limit=1)
    assert fixes == ["backend"] and len(reviews) == 2 and run.s["status"] == "failed"
    assert [e["text"] for e in run.events if e["kind"] == "run"][-1] == "Run ended: the review still says Needs changes after 1 send-back round; left to the person"

    async def again():  # the person's retry sends the last review back once more, with their decisions
        return await run.retry(note="Camera: bring back the system camera entry")

    assert asyncio.run(again()) == ["backend"] and run.s["status"] == "fixing" and run.s["review_rounds"] == 2
    task = run.lane("backend")["attempts"][-1]["task"]
    assert "has already decided" in task and "Camera: bring back the system camera entry" in task and "Needs changes: two (Owner: Backend)" in task


def test_an_english_review_is_parsed_as_before():
    """The verdict words and the send-back line of an English review: "Needs changes", "Send back: <role title>"."""
    team = mod("team")
    roles = [{"key": k, "title": t, "writable": w} for k, t, w in [
        ("script", "Screenwriter", ["docs/script/**"]), ("art", "Art Director", ["docs/art/**"]), ("director", "Director", ["spec/**"]),
        ("motion", "Motion Designer", ["compositions/**"]), ("edit", "Editor", ["renders/**"]), ("final", "Final Reviewer", [])]]
    review = ("DONE: Needs changes: pacing and one broken shot\n\n### F-1\n- Send back: Motion Designer: F-1 (shot 3 jumps)\n"
              "- **Send back:** Art Director: F-2\n")
    assert team.review_targets(review, roles) == ["art", "motion"]  # "Art Director" is not also read as "Director"
    assert team.review_targets("1. Send back: Director, Editor", roles) == ["director", "edit"]
    assert team.review_targets("Send back: Motion Designer", roles) == ["motion"]
    assert team.review_targets("Send back\uff1a Screenwriter", roles) == ["script"]  # a full-width colon is accepted too
    assert team.review_targets("Needs changes (Owner: Motion Designer / Editor)", roles) == ["motion", "edit"]
    assert team.review_targets("Send back the Motion Designer's shot; the director owner: Editor", roles) == []  # prose is not a send-back line
    assert team.parse_done(review) == "Needs changes: pacing and one broken shot" and team.parse_done(review).startswith("Needs changes")
    assert team.parse_done("DONE: Ready to ship").startswith("Ready to ship")
