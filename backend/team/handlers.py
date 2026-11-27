"""HTTP routes, served under ``/api/apps/video-builder-team/``. All but ``/health`` are for the dashboard owner only:
they start agents and spend credits."""

from __future__ import annotations

import asyncio

from typing import Any

import re

MODEL_RE = re.compile(r"^[a-z0-9][a-z0-9.\-]{1,63}$")

from . import uploads
from .httpkit import AppError, Kit
from .library import library_routes, repo_from_team

try:  # always there in the gateway; plain pytest passes a fake web module
    from aiohttp import web as _web
except ImportError:  # pragma: no cover
    _web = None

MAX_REQUIREMENT = 8000


def build_routes(svc: Any, AppRoute: Any, *, web: Any = None, is_owner: Any = None) -> list[Any]:
    web = web if web is not None else _web
    if web is None:
        raise RuntimeError("aiohttp is not installed: pass web=")
    kit = Kit(web, is_owner=is_owner)

    async def health(request: Any, ctx: Any) -> Any:
        return kit.json({"ok": True, "started": svc.started})

    async def board(request: Any) -> Any:
        return kit.json(svc.board(request.query.get("run") or None))

    async def runs(request: Any) -> Any:
        return kit.json({"runs": svc.cards()})

    async def create_run(request: Any) -> Any:
        body = await kit.body(request)
        requirement = body.get("requirement")
        if requirement is not None and not isinstance(requirement, str):
            raise AppError("requirement must be a string", "invalid_requirement")
        requirement = (requirement or "").strip()
        if len(requirement) > MAX_REQUIREMENT:
            raise AppError(f"The requirement is too long (at most {MAX_REQUIREMENT} characters)", "requirement_too_long")
        model = body.get("model")
        if model is not None and (not isinstance(model, str) or not MODEL_RE.match(model)):
            raise AppError("model is not a valid model name", "invalid_model")
        source = body.get("source")
        if source is not None and (not isinstance(source, str) or not source.startswith(("/", "~"))):
            raise AppError("source must be an absolute path to a project directory", "invalid_source")
        team_name = body.get("team")
        if team_name == "auto":  # team picking: the orchestrator picks the team by the requirement's keywords
            team_name = ((svc.route(requirement).get("team") or {}).get("file")) or None
        if team_name is not None and (not isinstance(team_name, str) or not re.fullmatch(r"team-[\w-]+\.json", team_name)):
            raise AppError("team must be a team-*.json under team/, or auto", "invalid_team")
        try:
            attachments = uploads.check(body.get("attachments"))
        except uploads.UploadError as exc:
            raise AppError(str(exc), "invalid_attachments")
        settings = svc.check_settings(body.get("settings"))
        return kit.json({"run": await svc.create_run(requirement, model or None, source or None, team_name or None, attachments or None, settings or None)})

    async def route(request: Any) -> Any:
        body = await kit.body(request)
        requirement = body.get("requirement")
        if requirement is not None and not isinstance(requirement, str):
            raise AppError("requirement must be a string", "invalid_requirement")
        return kit.json(svc.route((requirement or "")[:MAX_REQUIREMENT]))

    async def cleanup_sessions(request: Any) -> Any:
        return kit.json(await svc.cleanup_sessions())

    async def stop_run(request: Any) -> Any:
        return kit.json(await svc.stop_run(str(request.match_info.get("rid", ""))))

    async def retry(request: Any) -> Any:
        body = await kit.body(request)
        note = body.get("note")
        if note is not None and not isinstance(note, str):
            raise AppError("note must be text", "invalid_note")
        return kit.json(await svc.retry(str(request.match_info.get("rid", "")), body.get("roles"), (note or "").strip()[:4000]))

    async def events(request: Any) -> Any:
        return kit.json(await svc.events(str(request.match_info.get("rid", ""))))

    async def run_branches(request: Any) -> Any:
        return kit.json(svc.branches(str(request.match_info.get("rid", ""))))

    async def gate(request: Any) -> Any:
        body = await kit.body(request)
        role, decision, note = body.get("role"), body.get("decision"), body.get("note")
        if not isinstance(role, str) or decision not in ("approve", "revise", "discuss") or (note is not None and not isinstance(note, str)):
            raise AppError("role and decision (approve, revise or discuss) are required; note is text", "invalid_gate")
        delivery, answers = body.get("delivery"), body.get("answers")
        if delivery is not None and not isinstance(delivery, dict):
            raise AppError("delivery is a delivery tag {name, kind, size, line}", "invalid_gate")
        if answers is not None and not (isinstance(answers, dict) and all(
                isinstance(v, dict) or (isinstance(v, list) and all(isinstance(x, str) for x in v)) for v in answers.values())):
            raise AppError("answers holds the choice for each question {id: {choice, text}}; a multiple-choice question takes a list of options {id: [\"A\", \"C\"]}", "invalid_gate")
        risk = body.get("risk")
        if risk is not None and not isinstance(risk, dict):
            raise AppError("risk is the risk that held the run {what, amount} (amount in dollars)", "invalid_gate")
        return kit.json(await svc.gate(str(request.match_info.get("rid", "")), role, decision, (note or "").strip()[:4000],
                                       delivery, answers, risk))




    async def signoff(request: Any) -> Any:
        body = await kit.body(request)
        by, note = body.get("by"), body.get("note")
        if not isinstance(by, str) or not by.strip() or (note is not None and not isinstance(note, str)):
            raise AppError("by (who signs) is required; note is text", "invalid_signoff")
        return kit.json(await svc.signoff(str(request.match_info.get("rid", "")), by.strip()[:60], (note or "").strip()[:2000]))

    async def import_run(request: Any) -> Any:
        body = await kit.body(request)
        return kit.json(await svc.import_run(body.get("run"), body.get("events"), replace=body.get("replace") is True))

    async def hide_run(request: Any) -> Any:
        return kit.json(await svc.hide_run(str(request.match_info.get("rid", ""))))

    async def open_folder(request: Any) -> Any:
        body = await kit.body(request)
        return kit.json(await svc.open_folder(str(request.match_info.get("rid", "")), body.get("role"), body.get("app") or "finder"))

    def rid_role(request: Any) -> tuple[str, str]:
        return str(request.match_info.get("rid", "")), str(request.match_info.get("role", ""))

    async def role_output(request: Any) -> Any:
        return kit.json(await svc.role_output(*rid_role(request)))

    async def file_view(request: Any) -> Any:
        rid, role = rid_role(request)
        return kit.json(await svc.file_view(rid, role, request.query.get("path"), request.query.get("view") or "content"))

    def send_file(path: Any, ctype: str) -> Any:
        if hasattr(web, "FileResponse"):  # aiohttp: Range requests, so a cut can be scrubbed
            return web.FileResponse(path, headers={"Content-Type": ctype, "Cache-Control": "no-cache"})
        return web.Response(body=path.read_bytes(), content_type=ctype)  # pragma: no cover - plain fakes

    async def media(request: Any) -> Any:
        return send_file(*svc.media_file(str(request.match_info.get("rid", "")), request.query.get("path"), request.query.get("role")))

    async def poster(request: Any) -> Any:
        found = await asyncio.to_thread(svc.media_poster, str(request.match_info.get("rid", "")), request.query.get("path"))
        return send_file(*found)

    async def setup_status(request: Any) -> Any:
        return kit.json(await svc.setup_status())

    async def setup_plan(request: Any) -> Any:
        return kit.json(await svc.setup_plan())

    async def styles(request: Any) -> Any:
        return kit.json(svc.styles())

    async def style_file(request: Any) -> Any:
        return send_file(*svc.style_file(str(request.match_info.get("sid", "")), request.query.get("what") or "poster"))

    async def samples(request: Any) -> Any:
        return kit.json(svc.samples())

    async def sample_media(request: Any) -> Any:
        return send_file(*svc.sample_file(str(request.match_info.get("sid", "")), request.query.get("what"), request.query.get("i")))




    return [
        AppRoute("GET", "/health", health),
        AppRoute("GET", "/board", kit.guarded(board)),
        AppRoute("GET", "/runs", kit.guarded(runs)),
        AppRoute("POST", "/runs", kit.guarded(create_run)),
        AppRoute("POST", "/route", kit.guarded(route)),
        AppRoute("POST", "/sessions/cleanup", kit.guarded(cleanup_sessions)),
        AppRoute("POST", "/runs/import", kit.guarded(import_run)),
        AppRoute("POST", "/runs/{rid}/stop", kit.guarded(stop_run)),
        AppRoute("POST", "/runs/{rid}/retry", kit.guarded(retry)),
        AppRoute("POST", "/runs/{rid}/gate", kit.guarded(gate)),
        AppRoute("POST", "/runs/{rid}/signoff", kit.guarded(signoff)),
        AppRoute("POST", "/runs/{rid}/hide", kit.guarded(hide_run)),
        AppRoute("GET", "/runs/{rid}/events", kit.guarded(events)),
        AppRoute("GET", "/runs/{rid}/branches", kit.guarded(run_branches)),
        AppRoute("POST", "/runs/{rid}/open", kit.guarded(open_folder)),
        AppRoute("GET", "/runs/{rid}/roles/{role}", kit.guarded(role_output)),
        AppRoute("GET", "/runs/{rid}/roles/{role}/file", kit.guarded(file_view)),
        AppRoute("GET", "/runs/{rid}/media", kit.guarded(media)),
        AppRoute("GET", "/runs/{rid}/poster", kit.guarded(poster)),
        AppRoute("GET", "/setup/status", kit.guarded(setup_status)),
        AppRoute("GET", "/setup/plan", kit.guarded(setup_plan)),
        AppRoute("GET", "/styles", kit.guarded(styles)),
        AppRoute("GET", "/styles/{sid}/file", kit.guarded(style_file)),
        AppRoute("GET", "/samples", kit.guarded(samples)),
        AppRoute("GET", "/samples/{sid}/media", kit.guarded(sample_media)),
        *library_routes(AppRoute, kit, web, repo=repo_from_team(), data_dir=svc.data_dir, runs_dir=svc.data_dir / "runs"),
    ]
