import { Fragment as e, createContext as t, useCallback as n, useContext as r, useEffect as i, useMemo as a, useRef as o, useState as s, useSyncExternalStore as c } from "react";
import { useAppApi as l, useChatLauncher as u } from "@kirocrew/app-sdk";
import { Fragment as d, jsx as f, jsxs as p } from "react/jsx-runtime";
import { MarkdownRenderer as m } from "@kirocrew/app-sdk/ui";
//#region src/board/format.ts
var h = "/api/apps/video-builder-team", g = 2e3, _ = encodeURIComponent, v = {
	board: (e) => `${h}/board${e ? `?run=${_(e)}` : ""}`,
	runs: () => `${h}/runs`,
	stop: (e) => `${h}/runs/${_(e)}/stop`,
	role: (e, t) => `${h}/runs/${_(e)}/roles/${_(t)}`,
	file: (e, t, n, r) => `${h}/runs/${_(e)}/roles/${_(t)}/file?path=${_(n)}&view=${r}`,
	retry: (e) => `${h}/runs/${_(e)}/retry`,
	gate: (e) => `${h}/runs/${_(e)}/gate`,
	open: (e) => `${h}/runs/${_(e)}/open`,
	route: () => `${h}/route`,
	cleanup: () => `${h}/sessions/cleanup`,
	signoff: (e) => `${h}/runs/${_(e)}/signoff`,
	hide: (e) => `${h}/runs/${_(e)}/hide`,
	events: (e) => `${h}/runs/${_(e)}/events`,
	media: (e, t, n, r) => `${h}/runs/${_(e)}/media?path=${_(t)}${r ? `&role=${_(r)}` : ""}${n ? `&v=${Math.round(n)}` : ""}`,
	poster: (e, t, n) => `${h}/runs/${_(e)}/poster?path=${_(t)}${n ? `&v=${Math.round(n)}` : ""}`,
	samples: () => `${h}/samples`,
	styles: () => `${h}/styles`,
	style: (e, t = "poster") => `${h}/styles/${_(e)}/file?what=${t}`,
	sample: (e, t, n = 0) => `${h}/samples/${_(e)}/media?what=${t}${t === "still" ? `&i=${n}` : ""}`,
	branches: (e) => `${h}/runs/${_(e)}/branches`,
	libAssets: (e = {}) => {
		let t = new URLSearchParams();
		for (let n of [
			"type",
			"status",
			"world",
			"q",
			"offset",
			"limit"
		]) {
			let r = e[n];
			r !== void 0 && r !== "" && (n !== "offset" || r !== 0) && t.set(n, String(r));
		}
		let n = t.toString();
		return `${h}/library/assets${n ? `?${n}` : ""}`;
	},
	libThumb: (e) => `${h}/library/assets/${_(e)}/thumb`,
	libFile: (e) => `${h}/library/assets/${_(e)}/file`,
	libReview: () => `${h}/library/assets/review`,
	libComponents: () => `${h}/library/components`,
	libCard: (e) => `${h}/library/components/${_(e)}/card`,
	libPreview: (e) => `${h}/library/components/${_(e)}/preview`,
	libForms: () => `${h}/library/forms`,
	libStats: () => `${h}/library/stats`,
	libPrefs: () => `${h}/library/preferences`
}, y = (e) => !e.agent && e.kinds.includes("tool"), b = (e) => e.replace(/[（(]\s*\{[^}]*\}\s*[）)]/g, "").replace(/\{[^}]*\}/g, "").trim() || e, x = {
	waiting: {
		label: "Waiting",
		tone: "idle",
		icon: "⏳",
		hint: "Upstream has not merged yet; it cannot start"
	},
	queued: {
		label: "Queued",
		tone: "queue",
		icon: "⏸",
		hint: "Dispatched, not started: KiroCrew has not started it yet, or a tool is waiting for another tool to finish (one runs at a time)"
	},
	running: {
		label: "Running",
		tone: "run",
		icon: "●",
		hint: "The agent is working"
	},
	stalled: {
		label: "Stuck",
		tone: "warn",
		icon: "⚠",
		hint: "KiroCrew marked it as stuck"
	},
	awaiting_approval: {
		label: "Awaiting your approval",
		tone: "approve",
		icon: "✋",
		hint: "A tool call is waiting for your approval"
	},
	done: {
		label: "Done · to merge",
		tone: "done",
		icon: "✓",
		hint: "The agent is finished; its branch is not merged into the run branch yet"
	},
	merged: {
		label: "Merged",
		tone: "ok",
		icon: "✔",
		hint: "Its branch is merged into the run branch"
	},
	fixing: {
		label: "Fixing",
		tone: "fix",
		icon: "↻",
		hint: "Sent back after a check failed; being fixed"
	},
	failed: {
		label: "Failed",
		tone: "bad",
		icon: "✕",
		hint: "This role failed"
	},
	skipped: {
		label: "Skipped",
		tone: "idle",
		icon: "–",
		hint: "Sitting this run out: not added, or the approved division of work leaves it out (the reason is on its card)"
	},
	expanded: {
		label: "Split",
		tone: "ok",
		icon: "⑂",
		hint: "Split into several paths by the list upstream wrote, each path a node; it is done only when all paths are done"
	}
}, S = {
	starting: {
		label: "Starting",
		tone: "run",
		active: !0
	},
	running: {
		label: "Running",
		tone: "run",
		active: !0
	},
	fixing: {
		label: "Fixing",
		tone: "fix",
		active: !0
	},
	reviewing: {
		label: "In review",
		tone: "run",
		active: !0
	},
	gating: {
		label: "Awaiting your approval",
		tone: "approve",
		active: !0
	},
	done: {
		label: "Done",
		tone: "ok",
		active: !1
	},
	failed: {
		label: "Failed",
		tone: "bad",
		active: !1
	},
	stopped: {
		label: "Stopped",
		tone: "idle",
		active: !1
	},
	branched: {
		label: "Branched",
		tone: "handoff",
		active: !1
	}
}, C = {
	run: {
		icon: "🏁",
		label: "Run",
		tone: "info"
	},
	handoff: {
		icon: "📨",
		label: "Handoff",
		tone: "handoff"
	},
	spawned: {
		icon: "▶️",
		label: "Started",
		tone: "run"
	},
	tool: {
		icon: "🔧",
		label: "Tool",
		tone: "idle"
	},
	committed: {
		icon: "📝",
		label: "Commit",
		tone: "info"
	},
	merged: {
		icon: "⤵️",
		label: "Merged",
		tone: "ok"
	},
	conflict: {
		icon: "⚡",
		label: "Conflict",
		tone: "bad"
	},
	tests: {
		icon: "🧪",
		label: "Checks",
		tone: "info"
	},
	bounce: {
		icon: "↩️",
		label: "Sent back",
		tone: "bad"
	},
	violation: {
		icon: "🚫",
		label: "Out-of-scope change",
		tone: "bad"
	},
	done: {
		icon: "✅",
		label: "Done",
		tone: "ok"
	},
	failed: {
		icon: "❌",
		label: "Failed",
		tone: "bad"
	},
	review: {
		icon: "🔍",
		label: "Review",
		tone: "info"
	},
	ownership: {
		icon: "🧭",
		label: "Assignment",
		tone: "info"
	},
	skipped: {
		icon: "–",
		label: "Skipped",
		tone: "idle"
	},
	gate: {
		icon: "✋",
		label: "Waiting for approval",
		tone: "approve"
	},
	approved: {
		icon: "👍",
		label: "Approved",
		tone: "ok"
	},
	deployed: {
		icon: "🚀",
		label: "Deployed",
		tone: "ok"
	},
	standards: {
		icon: "📚",
		label: "Standards matched",
		tone: "info"
	},
	signoff: {
		icon: "✍️",
		label: "Signed off",
		tone: "approve"
	},
	plan: {
		icon: "🗂️",
		label: "Division of work",
		tone: "handoff"
	},
	member: {
		icon: "⏸",
		label: "Missing member",
		tone: "warn"
	},
	talk: {
		icon: "💬",
		label: "Discussion",
		tone: "approve"
	},
	warn: {
		icon: "⏰",
		label: "Reminder",
		tone: "warn"
	},
	fanout: {
		icon: "⑂",
		label: "Fan-out",
		tone: "handoff"
	}
}, w = {
	pass: {
		label: "Pass",
		glyph: "✓"
	},
	fail: {
		label: "Fail",
		glyph: "✕"
	},
	skip: {
		label: "Skip",
		glyph: "–"
	}
};
function T(e) {
	return e.status === "done" && e.writable.length === 0 ? {
		label: "Done",
		tone: "ok",
		icon: "✔",
		hint: "It only reads and writes nothing; when it is done, it is finished"
	} : x[e.status] ?? {
		label: String(e.status),
		tone: "idle",
		icon: "•",
		hint: ""
	};
}
function E(e) {
	return w[e] ?? {
		label: e,
		glyph: "?"
	};
}
function D(e) {
	return S[e] ?? {
		label: e,
		tone: "idle",
		active: !1
	};
}
var O = (e) => e.status === "merged" || e.status === "done" && e.writable.length === 0, k = (e) => e?.phases ?? [], A = /* @__PURE__ */ new Set([
	"running",
	"fixing",
	"stalled",
	"awaiting_approval"
]), j = /* @__PURE__ */ new Set(["running", "fixing"]), M = /* @__PURE__ */ new Set(["done", "merged"]), N = (e) => S[e]?.active ?? !1;
function P(e) {
	let t = Math.max(0, Math.floor(e)), n = Math.floor(t / 3600), r = Math.floor(t % 3600 / 60), i = t % 60;
	return `${n ? `${n}:${String(r).padStart(2, "0")}` : r}:${String(i).padStart(2, "0")}`;
}
function F(e) {
	let t = Math.max(0, Math.round(e));
	if (t < 60) return `${t} s`;
	let n = Math.round(t / 60);
	if (n < 60) return `${n} min`;
	let r = Math.floor(n / 60), i = n % 60;
	return i ? `${r} h ${i} min` : `${r} h`;
}
function I(e) {
	let t = Math.max(0, Math.round(e));
	if (t < 5) return "just now";
	if (t < 60) return `${t} s ago`;
	let n = Math.floor(t / 60);
	if (n < 60) return `${n} min ago`;
	let r = Math.floor(n / 60);
	return r < 24 ? `${r} h ago` : `${Math.floor(r / 24)} d ago`;
}
function L(e) {
	let t = new Date(e > 0xe8d4a51000 ? e : e * 1e3), n = (e) => String(e).padStart(2, "0");
	return `${n(t.getMonth() + 1)}-${n(t.getDate())} ${n(t.getHours())}:${n(t.getMinutes())}`;
}
function R(e) {
	return !Number.isFinite(e) || e < 0 ? "—" : e < 1024 ? `${Math.round(e)} B` : e < 1048576 ? `${Math.round(e / 1024)} KB` : e < 1024 ** 3 ? `${(e / 1024 / 1024).toFixed(1)} MB` : `${(e / 1024 ** 3).toFixed(2)} GB`;
}
var z = (e) => e.mtime > 0xe8d4a51000 ? e.mtime / 1e3 : e.mtime;
function B(e) {
	return e == null || !Number.isFinite(e) ? "—" : e >= 100 ? String(Math.round(e)) : (Math.round(e * 10) / 10).toFixed(1);
}
function ee(e, t) {
	let n = new Map(t.map((e) => [e.key, e]));
	return e.depends_on.map((e) => n.get(e)).filter((e) => !!e && e.status !== "merged");
}
function te(e, t) {
	let n = ee(e, t);
	return n.length ? `Waiting for ${n.map((e) => e.title).join(", ")}` : e.depends_on.length ? "Upstream all merged, starting shortly" : "Starting shortly";
}
var ne = [
	{
		prefix: "AC",
		label: "Function"
	},
	{
		prefix: "RULE",
		label: "Business rule"
	},
	{
		prefix: "ACC",
		label: "Account security"
	},
	{
		prefix: "PII",
		label: "Personal data"
	},
	{
		prefix: "SEC",
		label: "Security"
	},
	{
		prefix: "FE",
		label: "Front-end engineering"
	},
	{
		prefix: "UX",
		label: "Experience"
	},
	{
		prefix: "BR",
		label: "Brand"
	},
	{
		prefix: "COMP",
		label: "Compliance"
	},
	{
		prefix: "STORE",
		label: "Store listing"
	},
	{
		prefix: "PRC",
		label: "Price compliance"
	},
	{
		prefix: "MGN",
		label: "Margin"
	},
	{
		prefix: "PP",
		label: "Price protection"
	},
	{
		prefix: "DATA",
		label: "Data"
	}
];
function re(e) {
	let t = e ? e.split("-")[0] : "", n = ne.findIndex((e) => e.prefix === t);
	return n < 0 ? ne.length : n;
}
function V(e) {
	let t = e ? /(\d+)/.exec(e) : null;
	return t ? re(e) * 1e6 + Number(t[1]) : 1e9;
}
var ie = (e) => e.replace(/\/+$/, "").split("/").pop() || e;
function ae(e) {
	let t = 0;
	for (let n of e) t += oe(n);
	return t;
}
function oe(e) {
	let t = e.codePointAt(0) ?? 0;
	return t === 32 ? .3 : t > 126976 ? 1.2 : t >= 11904 && t <= 40959 || t >= 65280 && t <= 65519 || t >= 12288 && t <= 12351 ? 1 : .58;
}
function H(e, t) {
	if (ae(e) <= t) return e;
	let n = "", r = 0;
	for (let i of e) {
		let e = oe(i);
		if (r + e > t - .8) break;
		n += i, r += e;
	}
	return `${n.trimEnd()}…`;
}
function U(e, t) {
	let n = (e ?? "").toLowerCase(), r = t.toLowerCase();
	return n === "read" || /read|cat\b|view/.test(r) ? "📖" : n === "write" || n === "edit" || /write|edit|patch|replace/.test(r) ? "✏️" : n === "search" || /grep|glob|search|find/.test(r) ? "🔎" : n === "shell" || /bash|shell|exec|command/.test(r) ? "⌘" : /web|fetch|http/.test(r) ? "🌐" : "🔧";
}
function W(e) {
	let t = /(\d+)\s*\/\s*(\d+)/.exec(e);
	if (!t) return null;
	let n = Number(t[1]), r = Number(t[2]);
	return r > 0 && n <= r ? {
		passed: n,
		total: r
	} : null;
}
function G(e, t) {
	return e.role === t || e.from === t || e.to === t;
}
function K(e) {
	let t = e.aidlc_agent.split(",").map((e) => e.trim()).filter(Boolean);
	return e.member && !t.includes(e.member) ? [...t, e.member] : t;
}
//#endregion
//#region src/board/layout.ts
var se = 1320, ce = 86, le = 24, ue = 12, de = 26, fe = {
	top: 26,
	title: 16,
	row: 16,
	gap: 3
};
function pe(e, t) {
	let n = new Set(e.filter((e) => e.status === "skipped").map((e) => e.key));
	if (!n.size) return {
		roles: [...e],
		edges: t.map(([e, t]) => [e, t])
	};
	let r = new Map(e.map((e) => [e.key, e])), i = (e, t) => (r.get(e)?.depends_on ?? []).flatMap((e) => t.has(e) ? [] : (t.add(e), n.has(e) ? i(e, t) : [e])), a = e.filter((e) => !n.has(e.key)).map((e) => ({
		...e,
		depends_on: [...new Set(i(e.key, /* @__PURE__ */ new Set()))]
	}));
	return {
		roles: a,
		edges: a.flatMap((e) => e.depends_on.map((t) => [t, e.key]))
	};
}
var q = (e) => Math.round(e * 10) / 10;
function me(e, t, n = []) {
	let r = new Set(e.map((e) => e.key)), i = /* @__PURE__ */ new Map(), a = /* @__PURE__ */ new Map(), o = (e, t) => {
		r.has(e) && r.has(t) && e !== t && (i.has(t) || i.set(t, /* @__PURE__ */ new Set()), i.get(t).add(e), a.has(e) || a.set(e, /* @__PURE__ */ new Set()), a.get(e).add(t));
	};
	for (let t of e) for (let e of t.depends_on) o(e, t.key);
	for (let [e, n] of t) o(e, n);
	let s = /* @__PURE__ */ new Map(), c = /* @__PURE__ */ new Set(), l = (e) => {
		let t = s.get(e);
		if (t !== void 0) return t;
		if (c.has(e)) return 0;
		c.add(e);
		let n = 0;
		for (let t of i.get(e) ?? []) n = Math.max(n, l(t) + 1);
		return c.delete(e), s.set(e, n), n;
	};
	for (let t of e) l(t.key);
	let u = new Map(s), d = (e) => !(a.get(e)?.size ?? 0);
	for (let t of e) {
		let e = [...a.get(t.key) ?? []];
		if (!e.length || !e.every(d)) continue;
		let n = Math.min(...e.map((e) => s.get(e) ?? 0)) - 1;
		n > (u.get(t.key) ?? 0) && u.set(t.key, n);
	}
	let f = he(e, n), p = (e) => (f ? (f.get(e) ?? 0) * 1e3 : 0) + (u.get(e) ?? 0), m = [...new Set(e.map((e) => p(e.key)))].sort((e, t) => e - t), h = new Map(m.map((e, t) => [e, t]));
	return new Map(e.map((e) => [e.key, h.get(p(e.key)) ?? 0]));
}
function he(e, t) {
	let n = new Map(t.map((e, t) => [e.key, t]));
	return !e.length || !e.every((e) => e.phase && n.has(e.phase)) ? null : new Map(e.map((e) => [e.key, n.get(e.phase)]));
}
function ge(e, t) {
	let n = 1 - t, r = n * n * n, i = 3 * n * n * t, a = 3 * n * t * t, o = t * t * t;
	return {
		x: r * e[0].x + i * e[1].x + a * e[2].x + o * e[3].x,
		y: r * e[0].y + i * e[1].y + a * e[2].y + o * e[3].y
	};
}
var _e = (e, t, n) => ({
	x: e.x + (t.x - e.x) * n,
	y: e.y + (t.y - e.y) * n
}), ve = (e, t) => [
	e,
	_e(e, t, 1 / 3),
	_e(e, t, 2 / 3),
	t
];
function J(e, t) {
	let n = (t.x - e.x) / 2;
	return [
		e,
		{
			x: e.x + n,
			y: e.y
		},
		{
			x: t.x - n,
			y: t.y
		},
		t
	];
}
var ye = (e, t) => [
	e,
	{
		x: t.x,
		y: e.y
	},
	{
		x: t.x,
		y: e.y
	},
	t
], be = (e, t) => [
	e,
	{
		x: e.x,
		y: t.y
	},
	{
		x: e.x,
		y: t.y
	},
	t
];
function xe(e) {
	return e.slice().reverse().map((e) => [
		e[3],
		e[2],
		e[1],
		e[0]
	]);
}
function Se(e) {
	if (!e.length) return "";
	let t = (e) => `${q(e.x)},${q(e.y)}`;
	return `M${t(e[0][0])}${e.map((e) => ` C${t(e[1])} ${t(e[2])} ${t(e[3])}`).join("")}`;
}
function Ce(e) {
	let t = e.map((e) => {
		let t = 0, n = e[0];
		for (let r = 1; r <= 12; r++) {
			let i = ge(e, r / 12);
			t += Math.hypot(i.x - n.x, i.y - n.y), n = i;
		}
		return t;
	});
	return {
		segs: e,
		lens: t,
		total: t.reduce((e, t) => e + t, 0)
	};
}
function we(e, t) {
	let n = e.segs.length;
	if (!n) return {
		x: 0,
		y: 0
	};
	let r = Math.min(1, Math.max(0, t)) * e.total;
	for (let t = 0; t < n; t++) {
		let i = e.lens[t];
		if (r <= i || t === n - 1) return ge(e.segs[t], i > 0 ? Math.min(1, r / i) : 1);
		r -= i;
	}
	return e.segs[n - 1][3];
}
function Te(e, t, n, r, i) {
	let a = {
		x: e.x + 92,
		y: e.y
	}, o = {
		x: t.x - 92,
		y: t.y
	};
	if (t.stage <= e.stage) {
		let n = {
			x: Math.max(a.x, t.x + 92) + 40,
			y: (e.y + t.y) / 2
		};
		return [J(a, n), J(n, {
			x: t.x + 92,
			y: t.y
		})];
	}
	let s = [a];
	for (let c = e.stage + 1; c < t.stage; c++) {
		let e = n[c], t = (e.x - a.x) / (o.x - a.x || 1), l = a.y + (o.y - a.y) * t, u = e.keys.map((e) => r.get(e)).sort((e, t) => e.y - t.y).map((e) => [e.y - 40 - ue, e.y + 40 + ue + de]).reduce((e, t) => {
			let n = e[e.length - 1];
			return n && t[0] <= n[1] ? n[1] = Math.max(n[1], t[1]) : e.push([...t]), e;
		}, []), d = 0;
		for (let [e, t] of u) if (l > e && l < t) {
			d = l - e < t - l ? -1 : 1, l = d < 0 ? e : t;
			break;
		}
		let f = `${c}:${Math.round(l)}`, p = i.get(f) ?? 0;
		i.set(f, p + 1), p && (l += (d || (p % 2 ? 1 : -1)) * 7 * (d ? p : Math.ceil(p / 2))), s.push({
			x: e.x - 92 - 10,
			y: l
		}, {
			x: e.x + 92 + 10,
			y: l
		});
	}
	s.push(o);
	let c = [];
	for (let e = 0; e < s.length - 1; e++) c.push(e % 2 == 1 ? ve(s[e], s[e + 1]) : J(s[e], s[e + 1]));
	return c;
}
var Y = 1640, Ee = 176, De = 92, Oe = 212;
function ke(e, t, n = {}) {
	let r = n.phases ?? [], i = me(e, t, r), a = he(e, r) !== null, o = Math.max(1, ...e.map((e) => (i.get(e.key) ?? 0) + 1)), s = Array.from({ length: o }, (e, t) => ({
		index: t,
		x: 0,
		keys: [],
		phase: ""
	}));
	for (let t of e) {
		let e = s[i.get(t.key) ?? 0];
		e.keys.push(t.key), a && (e.phase = t.phase ?? "");
	}
	let c = Math.max(1, ...s.map((e) => e.keys.length)), l = new Set(s.map((e) => e.phase)), u = Math.max(-1, ...r.map((e, t) => l.has(e.key) ? t : -1)), d = a ? r.filter((e) => !l.has(e.key)) : [], f = (e) => d.filter((t) => r.indexOf(t) < r.findIndex((t) => t.key === e)).length, p = 116 + (a ? Ee : 0), m = 162 + d.length * De, h = Math.max(a ? Y : se, q(p + (o - 1) * Oe + m)), g = h - m, _ = o > 1 ? (g - p) / (o - 1) : 0, v = ce + Me.h - 6 + fe.top + fe.title + (n.experts?.length ?? 0) * fe.row + fe.gap, y = Math.max(ce + (c - 1) * 100 + 80 + 58, a ? v + 40 : 0), b = ce + (y - 58 - ce) / 2, x = /* @__PURE__ */ new Map(), S = /* @__PURE__ */ new Map();
	s.forEach((e, t) => {
		e.x = q((o > 1 ? p + t * _ : se / 2 - 40) + (a ? f(e.phase) * De : 0));
		let n = e.keys.length;
		e.keys.forEach((r, i) => {
			x.set(r, {
				key: r,
				stage: t,
				row: i,
				x: e.x,
				y: q(b + (i - (n - 1) / 2) * 100)
			}), S.set(r, q(e.x + 92 + 18 + 20 * i));
		});
	});
	let C = /* @__PURE__ */ new Map(), w = [];
	for (let [e, n] of t) {
		let t = x.get(e), r = x.get(n);
		if (!t || !r || e === n) continue;
		let i = Te(t, r, s, x, C);
		w.push({
			from: e,
			to: n,
			path: i,
			d: Se(i)
		});
	}
	let T = {
		x: h - 42,
		y,
		r: 28
	}, E = [], D = (e, t, n, r) => ({
		key: e.key,
		n: e.n,
		title: e.title,
		en: e.en,
		gates: [...e.gates ?? []],
		x1: t,
		x2: n,
		used: r
	});
	if (a) {
		for (let e of r) {
			let t = s.filter((t) => t.phase === e.key);
			t.length && E.push(D(e, q(t[0].x - 92 - 14), q(t[t.length - 1].x + 92 + 14), !0));
		}
		for (let e = 1; e < E.length; e++) {
			let t = (E[e - 1].x2 - 14 - 92 + 92 + (E[e].x1 + 14)) / 2, n = (E[e - 1].x2 - 14 + (E[e].x1 + 14)) / 2 || t;
			E[e - 1].x2 = q(Math.min(E[e - 1].x2, n - 4)), E[e].x1 = q(Math.max(E[e].x1, n + 4));
		}
		for (let e of [...d].reverse()) {
			let t = E.filter((t) => r.findIndex((e) => e.key === t.key) > r.indexOf(e)).sort((e, t) => e.x1 - t.x1)[0];
			if (!t) continue;
			let n = q(t.x1 - 8);
			E.push(D(e, q(n - 80), n, !1));
		}
		E.sort((e, t) => e.x1 - t.x1);
		let e = E.length ? E[E.length - 1].x2 : p;
		for (let t of d.filter((e) => r.indexOf(e) > u)) E.push(D(t, q(e + 8), q(e + De - 4), !1)), e = q(e + De - 4);
		E.length && E.unshift(D({
			key: "init",
			n: "",
			title: "Orchestration",
			en: "Orchestration"
		}, 8, q(E[0].x1 - 8), !0));
	}
	let O = a ? {
		x: q(102),
		y: ce + Me.h / 2 - 6
	} : null;
	return {
		width: h,
		height: y + 44,
		nodes: x,
		stages: s,
		edges: w,
		rail: {
			x1: le,
			x2: T.x - 28,
			y
		},
		station: T,
		mergeX: S,
		phases: E,
		orch: O
	};
}
var Ae = "tests", je = "orch", Me = {
	w: 132,
	h: 76
};
function Ne(e, t, n) {
	if (t === "tests") return {
		x: e.station.x,
		y: e.station.y
	};
	if (t === "run") return {
		x: n,
		y: e.rail.y
	};
	if (t === "orch") return e.orch;
	let r = e.nodes.get(t);
	return r ? {
		x: r.x,
		y: r.y
	} : null;
}
function Pe(e, t, n) {
	if (t === "tests") return {
		x: e.station.x,
		y: e.station.y,
		w: e.station.r * 2,
		h: e.station.r * 2,
		rx: e.station.r
	};
	if (t === "run") return {
		x: n,
		y: e.rail.y,
		w: 22,
		h: 22,
		rx: 11
	};
	if (t === "orch") return e.orch ? {
		...e.orch,
		w: Me.w,
		h: Me.h,
		rx: 18
	} : null;
	let r = e.nodes.get(t);
	return r ? {
		x: r.x,
		y: r.y,
		w: 184,
		h: 80,
		rx: 16
	} : null;
}
var Fe = 64;
function Ie(e, t) {
	let n = e.orch, r = e.nodes.get(t);
	if (!n || !r) return null;
	let i = {
		x: n.x + Me.w / 2,
		y: n.y
	}, a = r.x - 92 - 18, o = {
		x: Math.min(i.x + 28, a - 18),
		y: Fe
	}, s = {
		x: a,
		y: Math.max(82, r.y - 18)
	}, c = {
		x: r.x - 92,
		y: r.y
	};
	return [
		J(i, o),
		ve(o, {
			x: a - 18,
			y: Fe
		}),
		ye({
			x: a - 18,
			y: Fe
		}, s),
		be(s, c)
	];
}
function Le(e, t) {
	let n = e.nodes.get(t), r = e.mergeX.get(t);
	if (!n || r === void 0) return null;
	let i = {
		x: n.x + 92,
		y: n.y
	}, a = {
		x: r,
		y: n.y + 24
	};
	return [ye(i, a), ve(a, {
		x: r,
		y: e.rail.y
	})];
}
function Re(e, t, n, r) {
	if (t === n) return null;
	let i = e.station;
	if (t === "orch" && e.orch && e.nodes.has(n)) return Ie(e, n);
	if (n === "run" && e.nodes.has(t)) return Le(e, t);
	if (t === "run" && n === "tests") return [ve({
		x: Math.min(r, i.x - i.r - 20),
		y: e.rail.y
	}, {
		x: i.x - i.r,
		y: e.rail.y
	})];
	if (t === "tests" && e.nodes.has(n)) {
		let t = Le(e, n), r = e.mergeX.get(n);
		return !t || r === void 0 ? null : [ve({
			x: i.x - i.r,
			y: e.rail.y
		}, {
			x: r,
			y: e.rail.y
		}), ...xe(t)];
	}
	if (e.nodes.has(t) && e.nodes.has(n)) {
		let r = e.edges.find((e) => e.from === t && e.to === n);
		if (r) return r.path;
		let i = e.nodes.get(t), a = e.nodes.get(n);
		return a.x >= i.x ? [J({
			x: i.x + 92,
			y: i.y
		}, {
			x: a.x - 92,
			y: a.y
		})] : [J({
			x: i.x - 92,
			y: i.y
		}, {
			x: a.x + 92,
			y: a.y
		})];
	}
	let a = Ne(e, t, r), o = Ne(e, n, r);
	return a && o ? [J(a, o)] : null;
}
function ze(e, t) {
	for (let n = t.length - 1; n >= 0; n--) {
		if (t[n].status !== "merged") continue;
		let r = e.mergeX.get(t[n].role);
		if (r !== void 0) return r;
	}
	return e.rail.x1 + 120;
}
var Be = (e) => e.events.reduce((e, t) => Math.max(e, t.seq), 0), Ve = (e) => `${e.role}@${e.sha}@${e.status}`, He = (e, t) => `${e}#${t}`;
function Ue(e) {
	let t = /\bhands?(?: over)?\s+(.+?)\s+to\s+/i.exec(e);
	if (t) return t[1].trim() ? H(t[1].trim(), 9) : null;
	let n = e.indexOf("交给"), r = n > 0 ? e.slice(0, n) : "", i = r.indexOf("把");
	return i >= 0 && (r = r.slice(i + 1)), r = r.trim(), r ? H(r, 9) : null;
}
function We(e) {
	let t = e.match(/[A-Z][A-Z0-9]*-\d+/g);
	return t?.length ? t.length > 2 ? `${t.slice(0, 2).join(", ")}…` : t.join(", ") : null;
}
function Ge(e, t, n) {
	let r = {
		key: He(t, e.seq),
		t: e.at,
		kind: e.kind
	}, i = (e) => e && n.roles.has(e) ? e : null, a = (e, t, n, i) => e ? {
		...r,
		from: e,
		to: e,
		tone: t,
		shape: n,
		prio: i
	} : null;
	switch (e.kind) {
		case "handoff": {
			let t = i(e.from), n = i(e.to) ?? i(e.role), o = typeof e.data?.carry == "string" && e.data.carry ? H(e.data.carry, 9) : Ue(e.text);
			return t && n && t !== n ? {
				...r,
				from: t,
				to: n,
				tone: "handoff",
				shape: "comet",
				prio: 2,
				label: o
			} : a(n ?? t, "handoff", "ring", 2);
		}
		case "merged": {
			let t = i(e.from) ?? i(e.role);
			return t ? {
				...r,
				from: t,
				to: "run",
				tone: "merge",
				shape: "comet",
				prio: 3
			} : a("run", "merge", "check", 3);
		}
		case "tests": {
			let t = (typeof e.data?.passed == "number" && typeof e.data?.total == "number" ? {
				passed: e.data.passed,
				total: e.data.total
			} : null) ?? W(e.text) ?? (n.tests.total ? {
				passed: n.tests.passed,
				total: n.tests.total
			} : null), i = !!t && t.passed === t.total;
			return {
				...r,
				from: "run",
				to: Ae,
				tone: i ? "pass" : "fail",
				shape: "comet",
				prio: 3,
				label: t ? `${t.passed}/${t.total}` : null
			};
		}
		case "bounce": {
			let t = i(e.to) ?? i(e.role), n = Array.isArray(e.data?.cases) ? e.data.cases.filter((e) => typeof e == "string") : [], o = n.length ? n.length > 2 ? `${n.slice(0, 2).join(", ")}…` : n.join(", ") : We(e.text);
			if (e.from === "person") return a(t, "bounce", "cross", 3);
			let s = i(e.from) ?? (e.from === "run" ? "run" : "tests");
			return t ? {
				...r,
				from: s,
				to: t,
				tone: "bounce",
				shape: "comet",
				prio: 3,
				label: o
			} : a(Ae, "fail", "cross", 3);
		}
		case "conflict": return a(i(e.role) ?? i(e.from), "danger", "cross", 3);
		case "violation":
		case "failed": return a(i(e.role), "danger", "cross", 3);
		case "spawned": {
			let t = i(e.role);
			return t ? {
				...r,
				from: je,
				to: t,
				tone: "run",
				shape: "comet",
				prio: 2,
				label: null
			} : null;
		}
		case "gate": return a(i(e.role), "info", "ring", 3);
		case "member": return a(i(e.role), "info", "ring", 2);
		case "talk": return a(i(e.role), "info", "ring", 2);
		case "approved": return a(i(e.role), "ok", "check", 3);
		case "ownership": return a(je, "info", "ring", 2);
		case "skipped": return a(i(e.role), "tool", "ring", 1);
		case "done": return a(i(e.role), "ok", "check", 2);
		case "committed": return a(i(e.role), "info", "spark", 1);
		case "tool": return a(i(e.role), "tool", "spark", 0);
		case "review": return a(i(e.role) ?? i("reviewer"), "info", "ring", 1);
		case "run": return a("run", "info", "ring", 2);
		default: return null;
	}
}
function Ke(e, t, n) {
	let r = He(t, e.seq), i = e.role && n.has(e.role) ? e.role : e.from && n.has(e.from) ? e.from : null;
	switch (e.kind) {
		case "conflict": return [...i ? [{
			key: r,
			target: i,
			tone: "bad",
			kind: e.kind
		}] : [], {
			key: r,
			target: "run",
			tone: "bad",
			kind: e.kind
		}];
		case "violation":
		case "failed": return i ? [{
			key: r,
			target: i,
			tone: "bad",
			kind: e.kind
		}] : [];
		default: return [];
	}
}
function qe(e) {
	return {
		run: e,
		first: !0,
		fresh: [],
		items: [],
		flashes: [],
		flips: [],
		merges: [],
		lanes: [],
		announce: null
	};
}
function Je(e, t, n = {}) {
	let r = n.lateS ?? 30, i = n.max ?? 24;
	if (!e || e.id !== t.id || n.resync) return qe(t.id);
	let a = Be(e);
	if (Be(t) < a) return qe(t.id);
	let o = t.events.filter((e) => e.seq > a).sort((e, t) => e.seq - t.seq), s = new Set(t.roles.map((e) => e.key)), c = {
		roles: s,
		tests: t.tests
	}, l = [], u = [];
	for (let e of o) {
		if (n.at !== void 0 && n.at - e.at > r) continue;
		let i = Ge(e, t.id, c);
		i && l.push(i), u.push(...Ke(e, t.id, s));
	}
	if (t.tests.total > 0 && t.tests.failed === 0 && (e.tests.failed > 0 || e.tests.total !== t.tests.total) && u.push({
		key: `${t.id}#green@${t.tests.at ?? ""}`,
		target: Ae,
		tone: "ok",
		kind: "tests"
	}), e.status !== "done" && t.status === "done") for (let e of t.roles) u.push({
		key: `${t.id}#done`,
		target: e.key,
		tone: "ok",
		kind: "run"
	});
	l.length > i && (l = l.slice().sort((e, t) => t.prio - e.prio || e.t - t.t).slice(0, i).sort((e, t) => e.t - t.t));
	let d = new Map(e.tests.cases.map((e) => [e.id, e.status])), f = t.tests.cases.filter((e) => d.has(e.id) && d.get(e.id) !== e.status).map((e) => ({
		id: e.id,
		from: d.get(e.id),
		to: e.status
	})), p = new Map(e.roles.map((e) => [e.key, e.status])), m = t.roles.filter((e) => p.has(e.key) && p.get(e.key) !== e.status).map((e) => ({
		key: e.key,
		from: p.get(e.key),
		to: e.status
	})), h = new Set(e.merges.map(Ve)), g = t.merges.map(Ve).filter((e) => !h.has(e));
	return {
		run: t.id,
		first: !1,
		fresh: o,
		items: l,
		flashes: u,
		flips: f,
		merges: g,
		lanes: m,
		announce: Ye(e, t, o)
	};
}
function Ye(e, t, n) {
	let r = [];
	e.status !== t.status && r.push(`Run ${D(t.status).label.toLowerCase()}`), (e.tests.passed !== t.tests.passed || e.tests.total !== t.tests.total) && r.push(`Checks ${e.tests.passed}/${e.tests.total} → ${t.tests.passed}/${t.tests.total}`);
	let i = [...n].reverse().find((e) => e.kind === "bounce" || e.kind === "conflict" || e.kind === "violation" || e.kind === "failed");
	if (i && r.push(i.text), r.length < 2) {
		let e = [...n].reverse().find((e) => e.kind === "merged" || e.kind === "handoff" || e.kind === "done");
		e && r.push(e.text);
	}
	return r.length ? r.slice(0, 2).join("; ") : null;
}
//#endregion
//#region src/board/hooks.ts
function Xe(e) {
	let t = o(e);
	return t.current = e, t;
}
var Ze = "(prefers-reduced-motion: reduce)";
function Qe() {
	try {
		return typeof window < "u" && typeof window.matchMedia == "function" && !!window.matchMedia(Ze)?.matches;
	} catch {
		return !1;
	}
}
function $e() {
	let [e, t] = s(Qe);
	return i(() => {
		if (typeof window.matchMedia != "function") return;
		let e = window.matchMedia(Ze);
		if (!e) return;
		let n = () => t(!!e.matches);
		return e.addEventListener?.("change", n), () => e.removeEventListener?.("change", n);
	}, []), e;
}
var et = /* @__PURE__ */ new Set(), tt = null, nt = Date.now();
function rt(e) {
	return et.add(e), tt ||= (nt = Date.now(), setInterval(() => {
		if (!(typeof document < "u" && document.hidden)) {
			nt = Date.now();
			for (let e of et) e();
		}
	}, 1e3)), () => {
		et.delete(e), !et.size && tt && (clearInterval(tt), tt = null);
	};
}
function it() {
	return c(rt, () => nt, () => nt);
}
var at = t({
	at: Date.now() / 1e3,
	receivedAt: Date.now()
});
function X() {
	let { at: e, receivedAt: t } = r(at), n = it();
	return e + Math.max(0, n - t) / 1e3;
}
function ot() {
	let { at: e } = r(at);
	return Math.max(0, X() - e);
}
function st(e, t) {
	if (!e || !t) return null;
	if (t === e) return [t, ""];
	if (t.startsWith(e)) return [e, t.slice(e.length)];
	for (let n = Math.min(e.length, t.length) - 1; n >= 12; n--) if (t.startsWith(e.slice(e.length - n))) return [t.slice(0, n), t.slice(n)];
	return null;
}
function ct(e, t = !1) {
	let [n, r] = s({
		base: e ?? "",
		added: "",
		n: 0,
		fresh: !1
	}), a = o(e ?? "");
	i(() => {
		let n = e ?? "", i = a.current;
		if (a.current = n, n === i) return;
		let o = st(i, n);
		if (t || !o || typeof window > "u") {
			r({
				base: n,
				added: "",
				n: 0,
				fresh: !t && !!n && !o
			});
			return;
		}
		let [s, c] = o;
		if (r({
			base: s,
			added: c,
			n: 0,
			fresh: !1
		}), !c) return;
		let l = Math.max(1, Math.ceil(c.length / 45)), u = window.setInterval(() => {
			r((e) => {
				let t = Math.min(e.added.length, e.n + l);
				return t >= e.added.length && window.clearInterval(u), {
					...e,
					n: t
				};
			});
		}, 28);
		return () => window.clearInterval(u);
	}, [e, t]);
	let c = n.n < n.added.length;
	return {
		shown: n.base + n.added.slice(0, n.n),
		typing: c,
		fresh: n.fresh
	};
}
//#endregion
//#region src/board/RoleIcon.tsx
var lt = {
	motion: /* @__PURE__ */ p(d, { children: [
		/* @__PURE__ */ f("path", { d: "M3.5 18.5c4-1 7-4 8.5-9" }),
		/* @__PURE__ */ f("path", { d: "M17 3.5l1.1 2.4 2.4 1.1-2.4 1.1L17 10.5l-1.1-2.4-2.4-1.1 2.4-1.1z" }),
		/* @__PURE__ */ f("path", { d: "M6.5 6.5l.6 1.3 1.3.6-1.3.6-.6 1.3-.6-1.3-1.3-.6 1.3-.6z" })
	] }),
	prep: /* @__PURE__ */ p(d, { children: [
		/* @__PURE__ */ f("rect", {
			x: "5.5",
			y: "4.5",
			width: "13",
			height: "16",
			rx: "2"
		}),
		/* @__PURE__ */ f("path", { d: "M9 4.5V3.5h6v1" }),
		/* @__PURE__ */ f("path", { d: "M8.5 10.5l1.6 1.6 3.2-3.2" }),
		/* @__PURE__ */ f("path", { d: "M8.5 16h7" })
	] }),
	producer: /* @__PURE__ */ p(d, { children: [
		/* @__PURE__ */ f("rect", {
			x: "3.5",
			y: "7.5",
			width: "17",
			height: "12",
			rx: "2"
		}),
		/* @__PURE__ */ f("path", { d: "M9 7.5V5.8A1.3 1.3 0 0 1 10.3 4.5h3.4A1.3 1.3 0 0 1 15 5.8v1.7" }),
		/* @__PURE__ */ f("path", { d: "M3.5 12.5h17" })
	] }),
	director: /* @__PURE__ */ p(d, { children: [
		/* @__PURE__ */ f("rect", {
			x: "3.5",
			y: "10",
			width: "17",
			height: "10",
			rx: "1.5"
		}),
		/* @__PURE__ */ f("path", { d: "M3.8 10l1.6-5h14.4l-1.4 5" }),
		/* @__PURE__ */ f("path", { d: "M9 5l-1.6 5M13.6 5L12 10M18.2 5l-1.6 5" })
	] }),
	facts: /* @__PURE__ */ p(d, { children: [
		/* @__PURE__ */ f("path", { d: "M13 20.5H6.5v-17h8l3 3V11" }),
		/* @__PURE__ */ f("circle", {
			cx: "15.5",
			cy: "15.5",
			r: "3"
		}),
		/* @__PURE__ */ f("path", { d: "M17.7 17.7l2.8 2.8" })
	] }),
	script: /* @__PURE__ */ p(d, { children: [/* @__PURE__ */ f("path", { d: "M6.5 3.5h8l3 3v14h-11z" }), /* @__PURE__ */ f("path", { d: "M9 10h6M9 13.5h6M9 17h4" })] }),
	voice: /* @__PURE__ */ p(d, { children: [
		/* @__PURE__ */ f("rect", {
			x: "9",
			y: "3.5",
			width: "6",
			height: "10.5",
			rx: "3"
		}),
		/* @__PURE__ */ f("path", { d: "M6 11.5a6 6 0 0 0 12 0" }),
		/* @__PURE__ */ f("path", { d: "M12 17.5v3M9 20.5h6" })
	] }),
	music: /* @__PURE__ */ p(d, { children: [
		/* @__PURE__ */ f("path", { d: "M9 17.5V6l10-2v11.5" }),
		/* @__PURE__ */ f("circle", {
			cx: "6.8",
			cy: "17.5",
			r: "2.3"
		}),
		/* @__PURE__ */ f("circle", {
			cx: "16.8",
			cy: "15.5",
			r: "2.3"
		})
	] }),
	art: /* @__PURE__ */ p(d, { children: [
		/* @__PURE__ */ f("path", { d: "M12 3.5a8.5 8.5 0 1 0 0 17c1.4 0 2-1 1.4-2.2-.6-1.2.2-2.3 1.6-2.3h1.8a3.7 3.7 0 0 0 3.7-3.7C20.5 7.3 16.7 3.5 12 3.5z" }),
		/* @__PURE__ */ f("circle", {
			cx: "7.8",
			cy: "11",
			r: "1.1"
		}),
		/* @__PURE__ */ f("circle", {
			cx: "10.5",
			cy: "7.4",
			r: "1.1"
		}),
		/* @__PURE__ */ f("circle", {
			cx: "15",
			cy: "7.6",
			r: "1.1"
		})
	] }),
	edit: /* @__PURE__ */ p(d, { children: [
		/* @__PURE__ */ f("circle", {
			cx: "6.5",
			cy: "17",
			r: "2.5"
		}),
		/* @__PURE__ */ f("circle", {
			cx: "6.5",
			cy: "7",
			r: "2.5"
		}),
		/* @__PURE__ */ f("path", { d: "M8.6 8.4L20 17M8.6 15.6L20 7" })
	] }),
	qa: /* @__PURE__ */ p(d, { children: [
		/* @__PURE__ */ f("rect", {
			x: "3.5",
			y: "4.5",
			width: "17",
			height: "12",
			rx: "2"
		}),
		/* @__PURE__ */ f("path", { d: "M8.5 10.5l2.5 2.5 4.5-4.5" }),
		/* @__PURE__ */ f("path", { d: "M9 20h6M12 16.5V20" })
	] }),
	audience: /* @__PURE__ */ p(d, { children: [
		/* @__PURE__ */ f("circle", {
			cx: "9",
			cy: "9",
			r: "2.8"
		}),
		/* @__PURE__ */ f("path", { d: "M3.8 19c.6-3 2.7-4.6 5.2-4.6s4.6 1.6 5.2 4.6" }),
		/* @__PURE__ */ f("circle", {
			cx: "16.5",
			cy: "8.5",
			r: "2.3"
		}),
		/* @__PURE__ */ f("path", { d: "M15.2 13.7c2.4-.3 4.4 1.2 5 4.3" })
	] }),
	retro: /* @__PURE__ */ p(d, { children: [
		/* @__PURE__ */ f("path", { d: "M4.5 12a7.5 7.5 0 1 0 2.2-5.3" }),
		/* @__PURE__ */ f("path", { d: "M4.5 4.5v4h4" }),
		/* @__PURE__ */ f("path", { d: "M12 8v4.5l3 1.8" })
	] }),
	reviewer: /* @__PURE__ */ p(d, { children: [/* @__PURE__ */ f("circle", {
		cx: "10.5",
		cy: "10.5",
		r: "6"
	}), /* @__PURE__ */ f("path", { d: "M15 15l5 5" })] }),
	product: /* @__PURE__ */ p(d, { children: [/* @__PURE__ */ f("rect", {
		x: "3.5",
		y: "3.5",
		width: "17",
		height: "17",
		rx: "2"
	}), /* @__PURE__ */ f("path", { d: "M3.5 9h17M9 9v11.5" })] })
}, ut = {
	wait: /* @__PURE__ */ p(d, { children: [/* @__PURE__ */ f("circle", {
		cx: "12",
		cy: "8",
		r: "3.5"
	}), /* @__PURE__ */ f("path", { d: "M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6" })] }),
	approved: /* @__PURE__ */ p(d, { children: [/* @__PURE__ */ f("circle", {
		cx: "12",
		cy: "12",
		r: "8.5"
	}), /* @__PURE__ */ f("path", { d: "M8.5 12.2l2.4 2.4 4.6-4.8" })] }),
	bounce: /* @__PURE__ */ p(d, { children: [/* @__PURE__ */ f("path", { d: "M9 14L4 9l5-5" }), /* @__PURE__ */ f("path", { d: "M20 20v-7a4 4 0 0 0-4-4H4" })] }),
	sign: /* @__PURE__ */ p(d, { children: [/* @__PURE__ */ f("path", { d: "M12 20h8" }), /* @__PURE__ */ f("path", { d: "M16.5 3.6a2.1 2.1 0 0 1 3 3L7 19.1l-4 .9.9-4L16.5 3.6z" })] }),
	merge: /* @__PURE__ */ p(d, { children: [
		/* @__PURE__ */ f("circle", {
			cx: "18",
			cy: "18",
			r: "2.5"
		}),
		/* @__PURE__ */ f("circle", {
			cx: "6",
			cy: "6",
			r: "2.5"
		}),
		/* @__PURE__ */ f("path", { d: "M6 21V8.5" }),
		/* @__PURE__ */ f("path", { d: "M6 8.5c0 5 4 9.5 9.5 9.5" })
	] }),
	book: /* @__PURE__ */ p(d, { children: [/* @__PURE__ */ f("path", { d: "M12 6.5c-2-1.6-4.6-2-8-2v13c3.4 0 6 .4 8 2 2-1.6 4.6-2 8-2v-13c-3.4 0-6 .4-8 2z" }), /* @__PURE__ */ f("path", { d: "M12 6.5v13" })] })
}, dt = /* @__PURE__ */ f("circle", {
	cx: "12",
	cy: "12",
	r: "7.5"
});
function ft(e) {
	return e && (lt[e] || lt[e.replace(/\d+$/, "")] || ut[e]) || dt;
}
function Z({ role: e, size: t = 18, className: n = "" }) {
	return /* @__PURE__ */ f("svg", {
		className: `kt-role-icon ${n}`.trim(),
		width: t,
		height: t,
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: 1.6,
		strokeLinecap: "round",
		strokeLinejoin: "round",
		"aria-hidden": "true",
		focusable: "false",
		children: ft(e)
	});
}
function pt({ role: e, cx: t, cy: n, size: r = 22, className: i = "" }) {
	return /* @__PURE__ */ f("svg", {
		className: `kt-role-icon ${i}`.trim(),
		x: t - r / 2,
		y: n - r / 2,
		width: r,
		height: r,
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: 1.6,
		strokeLinecap: "round",
		strokeLinejoin: "round",
		"aria-hidden": "true",
		children: ft(e)
	});
}
//#endregion
//#region src/board/Conveyor.tsx
function mt({ run: e, fresh: t, focus: n, onRole: r }) {
	let a = X(), c = new Map(e.roles.map((e) => [e.key, e])), l = e.roles.filter((e) => e.status === "done" && e.writable.length > 0), u = e.merges.filter((e) => e.status === "conflict").length, d = o(null), [m, h] = s(!1);
	return i(() => {
		let e = d.current;
		e && (e.scrollLeft = e.scrollWidth, h(e.scrollLeft > 4));
	}, [e.merges.length, l.length]), /* @__PURE__ */ p("section", {
		className: "kt-card kt-conveyor",
		"data-testid": "kt-conveyor",
		"aria-label": "Merge conveyor",
		children: [/* @__PURE__ */ p("header", {
			className: "kt-card-head",
			children: [/* @__PURE__ */ f("h2", { children: "Merge conveyor" }), /* @__PURE__ */ p("span", {
				className: "kt-dim",
				children: [
					e.merges.filter((e) => e.status === "merged").length,
					" merges",
					u ? " · " : "",
					u ? /* @__PURE__ */ p("span", {
						className: "tone-bad",
						children: [
							u,
							" ",
							u === 1 ? "conflict" : "conflicts"
						]
					}) : null
				]
			})]
		}), /* @__PURE__ */ p("ol", {
			className: `kt-belt${m ? " has-older" : ""}`,
			ref: d,
			onScroll: (e) => h(e.currentTarget.scrollLeft > 4),
			children: [
				/* @__PURE__ */ p("li", {
					className: "kt-belt-end is-base",
					title: "Every role branches from this commit",
					children: ["Base ", /* @__PURE__ */ f("code", { children: e.base })]
				}),
				e.merges.map((e) => {
					let i = c.get(e.role), o = Ve(e);
					return /* @__PURE__ */ p("li", {
						className: `kt-belt-chip is-${e.status}${t.has(o) ? " is-new" : ""}${n && n !== e.role ? " is-dim" : ""}`,
						children: [
							/* @__PURE__ */ p("button", {
								type: "button",
								className: "kt-belt-role",
								onClick: () => r(e.role),
								title: `Show only ${i?.title ?? e.role}`,
								children: [
									i && /* @__PURE__ */ f(Z, {
										role: i.icon || i.key,
										size: 14
									}),
									" ",
									i?.title ?? e.role
								]
							}),
							/* @__PURE__ */ p("span", {
								className: "kt-belt-meta",
								children: [
									/* @__PURE__ */ f("code", { children: e.sha }),
									" · ",
									e.files,
									" ",
									e.files === 1 ? "file" : "files",
									" · ",
									I(a - e.at)
								]
							}),
							e.status === "conflict" && /* @__PURE__ */ p("span", {
								className: "kt-belt-note",
								children: ["⚡ Conflict: ", /* @__PURE__ */ f("code", { children: e.note ?? "no path given" })]
							})
						]
					}, o);
				}),
				l.map((e) => /* @__PURE__ */ p("li", {
					className: `kt-belt-chip is-pending${n && n !== e.key ? " is-dim" : ""}`,
					children: [/* @__PURE__ */ p("button", {
						type: "button",
						className: "kt-belt-role",
						onClick: () => r(e.key),
						children: [
							/* @__PURE__ */ f(Z, {
								role: e.icon || e.key,
								size: 14
							}),
							" ",
							e.title
						]
					}), /* @__PURE__ */ f("span", {
						className: "kt-belt-meta",
						children: "Done · to merge"
					})]
				}, `pending-${e.key}`)),
				/* @__PURE__ */ f("li", {
					className: "kt-belt-end is-head",
					title: "Run branch: each role's branch is merged in turn, and the app runs the checks here",
					children: /* @__PURE__ */ f("code", { children: e.branch })
				})
			]
		})]
	});
}
//#endregion
//#region src/board/EventFeed.tsx
function ht({ run: e, focus: t, onRole: n, fresh: r }) {
	let i = X(), [a, o] = s(!0), c = new Map(e.roles.map((e) => [e.key, e])), l = e.events.slice().reverse().filter((e) => (a || e.kind !== "tool") && (!t || G(e, t))), u = t ? c.get(t) : void 0;
	return /* @__PURE__ */ p("section", {
		className: "kt-card kt-feed",
		"data-testid": "kt-feed",
		"aria-label": "Events",
		children: [/* @__PURE__ */ p("header", {
			className: "kt-card-head",
			children: [
				/* @__PURE__ */ f("h2", { children: "Events" }),
				u && /* @__PURE__ */ p("button", {
					type: "button",
					className: "kt-filter",
					onClick: () => n(u.key),
					"aria-label": `Stop showing only ${u.title}`,
					children: [
						"Only ",
						/* @__PURE__ */ f(Z, {
							role: u.icon || u.key,
							size: 14
						}),
						" ",
						u.title,
						" ✕"
					]
				}),
				/* @__PURE__ */ p("label", {
					className: "kt-check",
					children: [/* @__PURE__ */ f("input", {
						type: "checkbox",
						checked: a,
						onChange: (e) => o(e.target.checked)
					}), "Tool calls"]
				})
			]
		}), /* @__PURE__ */ p("ol", {
			className: "kt-feed-list",
			children: [l.length === 0 && /* @__PURE__ */ f("li", {
				className: "kt-dim kt-feed-empty",
				children: t ? "No events for this role yet" : "No events yet"
			}), l.map((e) => {
				let t = C[e.kind] ?? {
					icon: "•",
					label: e.kind,
					tone: "idle"
				};
				return /* @__PURE__ */ p("li", {
					className: `kt-ev is-${e.kind} tone-${t.tone}${r.has(e.seq) ? " is-new" : ""}`,
					"data-seq": e.seq,
					children: [
						/* @__PURE__ */ f("span", {
							className: "kt-ev-icon",
							"aria-hidden": "true",
							title: t.label,
							children: t.icon
						}),
						/* @__PURE__ */ f("span", {
							className: "kt-ev-text",
							children: e.text
						}),
						/* @__PURE__ */ f(gt, {
							e,
							byKey: c,
							onRole: n
						}),
						/* @__PURE__ */ f("time", {
							className: "kt-ev-time",
							dateTime: (/* @__PURE__ */ new Date(e.at * 1e3)).toISOString(),
							children: I(i - e.at)
						})
					]
				}, e.seq);
			})]
		})]
	});
}
function gt({ e, byKey: t, onRole: n }) {
	let r = (e) => {
		let r = e ? t.get(e) : void 0;
		return r ? /* @__PURE__ */ f("button", {
			type: "button",
			className: "kt-ev-role",
			onClick: () => n(r.key),
			title: `Show only ${r.title}`,
			"aria-label": `Show only ${r.title}`,
			children: /* @__PURE__ */ f(Z, {
				role: r.icon || r.key,
				size: 15
			})
		}, r.key) : null;
	};
	if (e.kind === "handoff" && e.from && e.to && t.has(e.from) && t.has(e.to)) return /* @__PURE__ */ p("span", {
		className: "kt-ev-roles",
		children: [
			r(e.from),
			/* @__PURE__ */ f("span", {
				"aria-hidden": "true",
				children: "→"
			}),
			r(e.to)
		]
	});
	let i = e.role ?? (e.from && t.has(e.from) ? e.from : e.to && t.has(e.to) ? e.to : null);
	return /* @__PURE__ */ f("span", {
		className: "kt-ev-roles",
		children: r(i)
	});
}
//#endregion
//#region src/board/useBoard.ts
function Q(e) {
	let t = e instanceof Error ? e.message : String(e), n = /^API (\d{3}): ([\s\S]*)$/.exec(t);
	if (!n) return t;
	let [, r, i] = n;
	try {
		let e = JSON.parse(i);
		if (e && typeof e.error == "string" && e.error) return `${e.error} (${r})`;
	} catch {}
	return r === "401" ? "Sign in to the KiroCrew dashboard (401)" : r === "403" ? "No permission: only requests from the dashboard owner are accepted (403)" : r === "404" ? "The backend does not have this endpoint yet (404)" : `Request failed (${r})${i.trim() ? `: ${i.trim().slice(0, 200)}` : ""}`;
}
function _t(e) {
	let t = /^API (\d{3}):/.exec(e instanceof Error ? e.message : String(e));
	return t ? Number(t[1]) : 0;
}
function vt(e, t) {
	let r = t.pollMs ?? 2e3, [a, c] = s({
		board: null,
		error: "",
		missing: !1,
		loading: !0,
		receivedAt: 0
	}), l = Xe(e), u = Xe(t.run), d = Xe(t.onDiff), f = o(!1), p = o(null), m = o(!1), h = o(0), g = o(() => {}), _ = n(async () => {
		if (f.current) return;
		f.current = !0;
		let e = h.current;
		try {
			let t = await l.current.get(v.board(u.current));
			if (e !== h.current) return;
			let n = t?.run ?? null, r = typeof document > "u" || !document.hidden, i = null;
			n && (i = Je(p.current, n, {
				at: t.at,
				resync: m.current
			})), p.current = n, r && (m.current = !1), c({
				board: t,
				error: "",
				missing: !1,
				loading: !1,
				receivedAt: Date.now()
			}), i && d.current?.(i, t);
		} catch (t) {
			if (e !== h.current) return;
			c((e) => ({
				...e,
				error: Q(t),
				missing: _t(t) === 404,
				loading: !1
			}));
		} finally {
			f.current = !1, e !== h.current && g.current();
		}
	}, [
		l,
		u,
		d
	]);
	i(() => {
		let e, t = !0, n = 0, i = (t) => {
			clearTimeout(e);
			let r = ++n;
			e = setTimeout(() => void a(r), t);
		}, a = async (e) => {
			if (t && e === n) {
				if (document.hidden) {
					m.current = !0;
					return;
				}
				await _(), t && e === n && i(r);
			}
		}, o = () => {
			if (document.hidden) {
				m.current = !0, clearTimeout(e), n++;
				return;
			}
			i(0);
		};
		return g.current = () => i(0), i(0), document.addEventListener("visibilitychange", o), () => {
			t = !1, clearTimeout(e), g.current = () => {}, document.removeEventListener("visibilitychange", o);
		};
	}, [_, r]);
	let y = o(!0);
	i(() => {
		if (y.current) {
			y.current = !1;
			return;
		}
		h.current++, p.current = null, g.current();
	}, [t.run]);
	let b = n(() => g.current(), []);
	return {
		...a,
		reload: b
	};
}
//#endregion
//#region src/board/Folder.tsx
function yt({ api: e, run: t, role: n, path: r }) {
	let [i, a] = s(null), o = (r) => {
		a(null), e.post(v.open(t), {
			role: n,
			app: r
		}).then((e) => a({
			ok: !0,
			text: r === "kiro" ? "Opened in Kiro" : "Opened in Finder"
		})).catch((e) => a({
			ok: !1,
			text: Q(e)
		}));
	};
	return /* @__PURE__ */ p("div", {
		className: "kt-folder",
		"data-testid": "kt-folder",
		children: [r && /* @__PURE__ */ f("code", {
			className: "kt-folder-path",
			title: r,
			children: r
		}), /* @__PURE__ */ p("span", {
			className: "kt-folder-acts",
			children: [
				/* @__PURE__ */ f("button", {
					type: "button",
					className: "kt-btn is-small",
					onClick: () => o("finder"),
					children: "📁 Open in Finder"
				}),
				/* @__PURE__ */ f("button", {
					type: "button",
					className: "kt-btn is-small",
					onClick: () => o("kiro"),
					children: "Open in Kiro"
				}),
				r && /* @__PURE__ */ f("button", {
					type: "button",
					className: "kt-btn is-small",
					onClick: () => {
						if (!r) return;
						let e = () => a({
							ok: !0,
							text: "Path copied"
						}), t = () => a({
							ok: !1,
							text: "Could not copy; select the path above by hand"
						});
						navigator.clipboard?.writeText ? navigator.clipboard.writeText(r).then(e, t) : t();
					},
					children: "Copy path"
				}),
				i && /* @__PURE__ */ f("span", {
					role: "status",
					className: i.ok ? "kt-dim" : "kt-error",
					children: i.text
				})
			]
		})]
	});
}
function bt({ api: e, run: t, folder: n, onClose: r }) {
	return /* @__PURE__ */ p("section", {
		className: "kt-folder-panel",
		"aria-label": "Project folder",
		children: [/* @__PURE__ */ p("div", {
			className: "kt-folder-panel-head",
			children: [
				/* @__PURE__ */ f("strong", { children: "Project folder" }),
				/* @__PURE__ */ f("span", {
					className: "kt-dim",
					children: "The run branch is checked out here: everything the team has merged in. Each role's own working folder opens under Outputs."
				}),
				/* @__PURE__ */ f("span", { className: "kt-grow" }),
				/* @__PURE__ */ f("button", {
					type: "button",
					className: "kt-btn is-small",
					onClick: r,
					"aria-label": "Close project folder",
					children: "✕"
				})
			]
		}), /* @__PURE__ */ f(yt, {
			api: e,
			run: t,
			role: null,
			path: n
		})]
	});
}
//#endregion
//#region src/board/Media.tsx
var xt = (e, t) => v.media(e, t.path, z(t), t.role), St = (e, t) => xt(e, t);
function Ct(e) {
	return e.reduce((e, t) => !e || z(t) > z(e) ? t : e, null);
}
function wt({ m: e }) {
	let t = X(), n = z(e);
	return /* @__PURE__ */ f("time", {
		dateTime: (/* @__PURE__ */ new Date(n * 1e3)).toISOString(),
		title: `Written ${I(t - n)}`,
		children: L(n)
	});
}
function Tt({ run: e, inDrawer: t = !1 }) {
	let n = e.media ?? [], r = n.filter((e) => e.kind === "video"), i = n.filter((e) => e.kind === "image"), [a, o] = s(null), [c, l] = s(null), [u, m] = s(!1), [h, g] = s(() => /* @__PURE__ */ new Set()), _ = r.find((e) => e.path === a) ?? Ct(r), v = _ ? St(e.id, _) : "", y = u ? i : i.slice(0, 24), b = c === null ? -1 : i.findIndex((e) => e.path === c), x = (e) => g((t) => t.has(e) ? t : /* @__PURE__ */ new Set([...t, e]));
	return /* @__PURE__ */ p("section", {
		id: t ? void 0 : "kt-media",
		className: `kt-card kt-media${t ? " is-drawer" : ""}`,
		"aria-label": "Film and stills",
		"data-testid": "kt-media",
		children: [
			/* @__PURE__ */ p("header", {
				className: "kt-card-head",
				children: [/* @__PURE__ */ f("h2", { children: "Film and stills" }), /* @__PURE__ */ f("span", {
					className: "kt-dim",
					children: [
						r.length ? `${r.length} ${r.length === 1 ? "film" : "films"}` : "",
						i.length ? `${i.length} still ${i.length === 1 ? "frame" : "frames"}` : "",
						"files in the run branch working folder"
					].filter(Boolean).join(" · ")
				})]
			}),
			!n.length && /* @__PURE__ */ f("p", {
				className: "kt-dim kt-media-empty",
				"data-testid": "kt-media-empty",
				children: e.imported ? `No final film or still frames yet (an imported run carries only the record; the files stay on "${e.imported.from}")` : "No final film or still frames yet"
			}),
			_ && /* @__PURE__ */ p("div", {
				className: `kt-media-videos${r.length > 1 ? " has-list" : ""}`,
				children: [/* @__PURE__ */ p("figure", {
					className: "kt-media-stage",
					children: [h.has(v) ? /* @__PURE__ */ p("p", {
						className: "kt-media-bad",
						role: "status",
						children: [
							"Cannot play \"",
							_.label,
							"\": the file cannot be read, or the browser does not support its encoding"
						]
					}) : /* @__PURE__ */ f("video", {
						className: "kt-media-player",
						src: v,
						controls: !0,
						preload: "metadata",
						playsInline: !0,
						"aria-label": `Film: ${_.label}`,
						"data-testid": "kt-media-player",
						onError: () => x(v)
					}, v), /* @__PURE__ */ p("figcaption", { children: [/* @__PURE__ */ f("b", { children: _.label }), /* @__PURE__ */ p("span", {
						className: "kt-dim",
						children: [
							/* @__PURE__ */ f(wt, { m: _ }),
							" · ",
							R(_.bytes),
							" · ",
							/* @__PURE__ */ f("code", { children: _.path })
						]
					})] })]
				}), r.length > 1 && /* @__PURE__ */ f("ol", {
					className: "kt-media-vlist",
					"aria-label": "Films",
					children: r.map((e) => /* @__PURE__ */ f("li", { children: /* @__PURE__ */ p("button", {
						type: "button",
						className: "kt-media-vbtn",
						"aria-pressed": e.path === _.path,
						onClick: () => o(e.path),
						title: e.path,
						children: [
							/* @__PURE__ */ f("span", {
								"aria-hidden": "true",
								children: e.path === _.path ? "▶" : "▷"
							}),
							/* @__PURE__ */ f("b", { children: e.label }),
							/* @__PURE__ */ p("small", {
								className: "kt-dim",
								children: [
									/* @__PURE__ */ f(wt, { m: e }),
									" · ",
									R(e.bytes)
								]
							})
						]
					}) }, e.path))
				})]
			}),
			i.length > 0 && /* @__PURE__ */ p(d, { children: [/* @__PURE__ */ f("ul", {
				className: "kt-media-grid",
				"aria-label": "Still frames",
				children: y.map((t) => {
					let n = St(e.id, t);
					return /* @__PURE__ */ f("li", { children: /* @__PURE__ */ p("button", {
						type: "button",
						className: "kt-media-thumb",
						onClick: () => l(t.path),
						"aria-label": `View large: ${t.label}`,
						title: t.path,
						children: [
							h.has(n) ? /* @__PURE__ */ f("span", {
								className: "kt-media-noimg",
								children: "Cannot be read"
							}) : /* @__PURE__ */ f("img", {
								src: n,
								alt: "",
								loading: "lazy",
								decoding: "async",
								onError: () => x(n)
							}),
							/* @__PURE__ */ f("span", {
								className: "kt-media-name",
								children: t.label
							}),
							/* @__PURE__ */ f("small", {
								className: "kt-dim",
								children: /* @__PURE__ */ f(wt, { m: t })
							})
						]
					}) }, t.path);
				})
			}), i.length > 24 && /* @__PURE__ */ f("button", {
				type: "button",
				className: "kt-btn is-small kt-media-more",
				onClick: () => m((e) => !e),
				children: u ? "Show only the first 24" : `Show all ${i.length}`
			})] }),
			b >= 0 && /* @__PURE__ */ f(Et, {
				run: e,
				items: i,
				at: b,
				onAt: (e) => l(i[e].path),
				onClose: () => l(null)
			})
		]
	});
}
function Et({ run: e, items: t, at: n, onAt: r, onClose: a }) {
	let s = t[n], c = o(null);
	return i(() => c.current?.focus(), []), i(() => {
		let e = (e) => {
			if (e.key === "Escape") a();
			else if (e.key === "ArrowLeft" && n > 0) r(n - 1);
			else if (e.key === "ArrowRight" && n < t.length - 1) r(n + 1);
			else return;
			e.preventDefault(), e.stopPropagation();
		};
		return window.addEventListener("keydown", e, { capture: !0 }), () => window.removeEventListener("keydown", e, { capture: !0 });
	}, [
		n,
		t.length,
		r,
		a
	]), /* @__PURE__ */ f("div", {
		className: "kt-lightbox",
		role: "dialog",
		"aria-modal": "true",
		"aria-label": `Still frame: ${s.label}`,
		"data-testid": "kt-lightbox",
		onMouseDown: (e) => e.target === e.currentTarget && a(),
		children: /* @__PURE__ */ p("figure", { children: [/* @__PURE__ */ f("img", {
			src: St(e.id, s),
			alt: s.label
		}), /* @__PURE__ */ p("figcaption", { children: [
			/* @__PURE__ */ f("b", { children: s.label }),
			/* @__PURE__ */ p("span", {
				className: "kt-dim",
				children: [
					/* @__PURE__ */ f(wt, { m: s }),
					" · ",
					R(s.bytes),
					" · ",
					/* @__PURE__ */ f("code", { children: s.path }),
					" · ",
					n + 1,
					"/",
					t.length
				]
			}),
			/* @__PURE__ */ f("span", { className: "kt-grow" }),
			/* @__PURE__ */ f("button", {
				type: "button",
				className: "kt-btn is-small",
				onClick: () => r(n - 1),
				disabled: n <= 0,
				"aria-label": "Previous still",
				children: "‹ Previous"
			}),
			/* @__PURE__ */ f("button", {
				type: "button",
				className: "kt-btn is-small",
				onClick: () => r(n + 1),
				disabled: n >= t.length - 1,
				"aria-label": "Next still",
				children: "Next ›"
			}),
			/* @__PURE__ */ f("button", {
				ref: c,
				type: "button",
				className: "kt-btn is-small",
				onClick: a,
				"aria-label": "Close large view",
				children: "✕"
			})
		] })] })
	});
}
var Dt = {
	files: "Output files",
	reply: "Its reply",
	task: "Task it got",
	calls: "What it did",
	media: "Film and stills"
};
function Ot(e, t) {
	return e === "run" ? ["media", "files"] : t ? [
		"files",
		"reply",
		"task",
		"calls"
	] : [
		"reply",
		"task",
		"calls"
	];
}
function kt({ api: e, run: t, target: n, onTarget: r, onClose: a }) {
	let s = o(null);
	i(() => s.current?.focus(), []);
	let c = t.roles.findIndex((e) => e.key === n.role), l = [...t.roles.map((e) => e.key), "run"], u = l.indexOf(n.role), d = (e) => {
		let t = l[u + e];
		t && r({ role: t });
	}, m = n.role === "run" ? "Whole product" : t.roles[c]?.title ?? n.role;
	return /* @__PURE__ */ f("div", {
		className: "kt-drawer-backdrop",
		onMouseDown: (e) => e.target === e.currentTarget && a(),
		children: /* @__PURE__ */ p("aside", {
			className: "kt-drawer",
			role: "dialog",
			"aria-modal": "true",
			"aria-label": `${m} outputs`,
			"data-testid": "kt-outputs",
			children: [
				/* @__PURE__ */ p("div", {
					className: "kt-drawer-top",
					children: [
						/* @__PURE__ */ f("h2", { children: "Outputs by step" }),
						/* @__PURE__ */ f("span", {
							className: "kt-dim",
							children: t.title
						}),
						/* @__PURE__ */ f("span", { className: "kt-grow" }),
						/* @__PURE__ */ f("button", {
							type: "button",
							className: "kt-btn",
							onClick: () => d(-1),
							disabled: u <= 0,
							"aria-label": "Previous step",
							children: "‹ Previous step"
						}),
						/* @__PURE__ */ f("button", {
							type: "button",
							className: "kt-btn",
							onClick: () => d(1),
							disabled: u < 0 || u >= l.length - 1,
							"aria-label": "Next step",
							children: "Next step ›"
						}),
						/* @__PURE__ */ f("button", {
							ref: s,
							type: "button",
							className: "kt-btn",
							onClick: a,
							"aria-label": "Close outputs",
							children: "✕"
						})
					]
				}),
				/* @__PURE__ */ p("nav", {
					className: "kt-steps",
					"aria-label": "Each step of the team",
					children: [t.roles.map((e, t) => /* @__PURE__ */ p("button", {
						type: "button",
						className: `kt-step tone-${T(e).tone}${e.key === n.role ? " is-on" : ""}`,
						"aria-current": e.key === n.role ? "step" : void 0,
						onClick: () => r({ role: e.key }),
						title: T(e).label,
						children: [
							/* @__PURE__ */ f("span", {
								className: "kt-step-n",
								children: t + 1
							}),
							/* @__PURE__ */ f(Z, {
								role: e.icon || e.key,
								size: 16
							}),
							/* @__PURE__ */ f("span", { children: e.title })
						]
					}, e.key)), /* @__PURE__ */ p("button", {
						type: "button",
						className: `kt-step is-product${n.role === "run" ? " is-on" : ""}`,
						"aria-current": n.role === "run" ? "step" : void 0,
						onClick: () => r({ role: "run" }),
						children: [/* @__PURE__ */ f("span", {
							"aria-hidden": "true",
							children: "📦"
						}), /* @__PURE__ */ f("span", { children: "Whole product" })]
					})]
				}),
				t.imported && /* @__PURE__ */ p("p", {
					className: "kt-banner",
					role: "note",
					children: [
						"This run was imported from \"",
						t.imported.from,
						"\" and carries only the run record: each member's task, reply and what it did are all here; which files changed, and what is in them, can only be seen on the original Mac."
					]
				}),
				/* @__PURE__ */ f(jt, {
					api: e,
					run: t,
					target: n
				}, n.role)
			]
		})
	});
}
function At({ slot: e, title: t }) {
	let { openChat: n } = u();
	return /* @__PURE__ */ f("button", {
		type: "button",
		className: "kt-btn is-primary",
		onClick: () => n({
			slotKey: e,
			autoSend: !1
		}),
		title: `"${t} agent" is a session in Kiro Crew: you can see every step, and type in to cut in`,
		children: "Open session in Crew"
	});
}
function jt({ api: e, run: t, target: n }) {
	let r = n.role, a = t.roles.find((e) => e.key === r) ?? null, o = r === "run", c = Ot(r, o || !!a?.writable.length), [l, u] = s(n.tab && c.includes(n.tab) ? n.tab : c[0]), [d, m] = s(null), [h, g] = s(""), _ = o ? `${t.status}|${t.merges.length}` : a ? `${a.status}|${a.attempt}|${a.commits.length}|${a.done_at ?? ""}` : "", b = !!d?.attempts.some((e) => e.live), [x, S] = s(0);
	i(() => {
		if (!b) return;
		let e = setInterval(() => S((e) => e + 1), 4e3);
		return () => clearInterval(e);
	}, [b]), i(() => {
		let n = !0;
		return g(""), e.get(v.role(t.id, r)).then((e) => n && m(e)).catch((e) => n && g(Q(e))), () => {
			n = !1;
		};
	}, [
		e,
		t.id,
		r,
		_,
		x
	]);
	let C = a ? T(a) : D(t.status), w = !!a && y(a);
	return /* @__PURE__ */ p("section", {
		className: "kt-pane",
		"aria-label": d?.title ?? r,
		children: [/* @__PURE__ */ p("header", {
			className: "kt-pane-head",
			children: [
				/* @__PURE__ */ p("div", {
					className: "kt-pane-who",
					children: [
						/* @__PURE__ */ f("span", {
							className: "kt-pane-emoji",
							"aria-hidden": "true",
							children: /* @__PURE__ */ f(Z, {
								role: o ? "product" : a?.icon || a?.key,
								size: 26
							})
						}),
						/* @__PURE__ */ f("h3", { children: o ? "Whole product" : `${a?.title ?? r} outputs` }),
						/* @__PURE__ */ f("span", {
							className: `kt-pill tone-${C.tone}`,
							children: C.label
						}),
						w && /* @__PURE__ */ f("span", {
							className: "kt-tag",
							title: "Tool node: the app runs a command in the run's working folder; no agent",
							children: "Tool"
						}),
						a?.inherited && /* @__PURE__ */ f("span", {
							className: "kt-tag",
							title: "Done before the branch; carried over from the original run",
							children: "Inherited"
						}),
						d?.branch && /* @__PURE__ */ p("code", {
							className: "kt-dim",
							title: d.base ? `Compared with ${d.base}` : void 0,
							children: [d.branch, d.head ? ` @ ${d.head}` : ""]
						})
					]
				}),
				a && /* @__PURE__ */ f("p", {
					className: "kt-dim kt-pane-scope",
					children: a.writable.length ? `Can write: ${a.writable.join(", ")}` : "Read-only: changes no files"
				}),
				(d?.folder || a?.session) && /* @__PURE__ */ p("div", {
					className: "kt-pane-folder",
					children: [a?.session && /* @__PURE__ */ f(At, {
						slot: a.session,
						title: a.title
					}), d?.folder && /* @__PURE__ */ f(yt, {
						api: e,
						run: t.id,
						role: o ? null : r,
						path: d.folder
					})]
				}),
				/* @__PURE__ */ f("div", {
					className: "kt-tabs",
					role: "tablist",
					"aria-label": "What to look at",
					children: c.map((e) => /* @__PURE__ */ p("button", {
						type: "button",
						role: "tab",
						className: "kt-tab",
						"aria-selected": l === e,
						onClick: () => u(e),
						children: [e === "reply" && w ? "Run log" : e === "reply" && !a?.writable.length ? "Review report" : e === "task" && w ? "Command run" : Dt[e], e === "files" && d ? /* @__PURE__ */ f("sub", { children: d.files.length }) : null]
					}, e))
				})
			]
		}), /* @__PURE__ */ p("div", {
			className: "kt-pane-body",
			role: "tabpanel",
			children: [
				h && /* @__PURE__ */ p("p", {
					className: "kt-error",
					role: "alert",
					children: ["Cannot read: ", h]
				}),
				!d && !h && /* @__PURE__ */ f("p", {
					className: "kt-dim",
					children: "Loading…"
				}),
				d && l === "files" && /* @__PURE__ */ f(Nt, {
					api: e,
					run: t,
					data: d,
					initial: n.path ?? null
				}),
				d && (l === "reply" || l === "task" || l === "calls") && /* @__PURE__ */ f(Lt, {
					data: d,
					tab: l,
					tool: w
				}),
				l === "media" && /* @__PURE__ */ f(Tt, {
					run: t,
					inDrawer: !0
				})
			]
		})]
	});
}
function Mt(e) {
	return e.slice().sort((e, t) => Number(t.output) - Number(e.output) || e.path.localeCompare(t.path));
}
function Nt({ api: e, run: t, data: n, initial: r }) {
	let o = a(() => Mt(n.files), [n.files]), [c, l] = s(() => r && o.some((e) => e.path === r) ? r : o[0]?.path ?? null);
	i(() => {
		!c && o[0] && l(o[0].path);
	}, [o, c]);
	let u = a(() => new Map(t.roles.map((e) => [e.key, e])), [t.roles]);
	if (!o.length) return /* @__PURE__ */ f("p", {
		className: "kt-dim",
		children: n.role === "run" ? "No changes merged into the run branch yet." : "It has not committed any files yet."
	});
	let m = o.filter((e) => e.output), h = o.filter((e) => !e.output), g = (e) => {
		let t = n.role === "run" && e.owner ? u.get(e.owner) : null, r = e.path.lastIndexOf("/");
		return /* @__PURE__ */ f("li", { children: /* @__PURE__ */ p("button", {
			type: "button",
			className: `kt-frow${c === e.path ? " is-on" : ""}`,
			"aria-current": c === e.path ? "true" : void 0,
			"aria-label": e.path,
			onClick: () => l(e.path),
			title: `${e.path}  +${e.added} −${e.removed}`,
			children: [
				/* @__PURE__ */ f("span", {
					className: `kt-file-st is-${e.status}`,
					children: e.status
				}),
				/* @__PURE__ */ p("span", {
					className: "kt-frow-path kt-mono",
					children: [r >= 0 && /* @__PURE__ */ f("span", {
						className: "kt-dim",
						children: e.path.slice(0, r + 1)
					}), e.path.slice(r + 1)]
				}),
				/* @__PURE__ */ p("span", {
					className: "kt-frow-num kt-mono",
					children: [t && /* @__PURE__ */ p("span", {
						title: t.title,
						children: [/* @__PURE__ */ f(Z, {
							role: t.icon || t.key,
							size: 13
						}), " "]
					}), /* @__PURE__ */ p("span", {
						className: "kt-add",
						children: ["+", e.added]
					})]
				})
			]
		}) }, e.path);
	};
	return /* @__PURE__ */ p("div", {
		className: "kt-files-pane",
		children: [/* @__PURE__ */ p("div", {
			className: "kt-flist",
			children: [m.length > 0 && /* @__PURE__ */ p(d, { children: [/* @__PURE__ */ f("p", {
				className: "kt-flist-h",
				children: n.role === "run" ? "Agreed outputs" : "What it agreed to hand in"
			}), /* @__PURE__ */ f("ul", { children: m.map(g) })] }), h.length > 0 && /* @__PURE__ */ p(d, { children: [/* @__PURE__ */ f("p", {
				className: "kt-flist-h",
				children: m.length ? "Other changes" : "Changed files"
			}), /* @__PURE__ */ f("ul", { children: h.map(g) })] })]
		}), c && /* @__PURE__ */ f(Pt, {
			api: e,
			run: t,
			role: n.role,
			path: c,
			head: n.head,
			file: o.find((e) => e.path === c) ?? null
		}, c)]
	});
}
function Pt({ api: e, run: t, role: n, path: r, head: a, file: o }) {
	let [c, l] = s(o?.status === "D" ? "diff" : "content"), [u, d] = s("rendered"), [h, g] = s(null), [_, y] = s("");
	i(() => {
		let i = !0;
		return g(null), y(""), e.get(v.file(t.id, n, r, c)).then((e) => i && g(e)).catch((e) => i && y(Q(e))), () => {
			i = !1;
		};
	}, [
		e,
		t.id,
		n,
		r,
		c,
		a
	]);
	let b = h?.lang === "markdown" && c === "content";
	return /* @__PURE__ */ p("div", {
		className: "kt-fview",
		"data-testid": "kt-file-view",
		children: [/* @__PURE__ */ p("div", {
			className: "kt-fview-bar",
			children: [
				/* @__PURE__ */ f("code", {
					className: "kt-fview-path",
					children: r
				}),
				o && /* @__PURE__ */ p("span", {
					className: "kt-mono kt-dim",
					children: [
						/* @__PURE__ */ p("span", {
							className: "kt-add",
							children: ["+", o.added]
						}),
						" ",
						/* @__PURE__ */ p("span", {
							className: "kt-del",
							children: ["−", o.removed]
						})
					]
				}),
				/* @__PURE__ */ f("span", { className: "kt-grow" }),
				b && /* @__PURE__ */ f("button", {
					type: "button",
					className: "kt-btn is-small",
					"aria-pressed": u === "source",
					onClick: () => d((e) => e === "rendered" ? "source" : "rendered"),
					children: "Source"
				}),
				/* @__PURE__ */ p("div", {
					className: "kt-seg",
					role: "group",
					"aria-label": "Content or changes",
					children: [/* @__PURE__ */ f("button", {
						type: "button",
						className: "kt-btn is-small",
						"aria-pressed": c === "content",
						onClick: () => l("content"),
						disabled: o?.status === "D",
						children: "Content"
					}), /* @__PURE__ */ f("button", {
						type: "button",
						className: "kt-btn is-small",
						"aria-pressed": c === "diff",
						onClick: () => l("diff"),
						children: "Changes"
					})]
				})
			]
		}), /* @__PURE__ */ p("div", {
			className: "kt-fview-body",
			children: [
				_ && /* @__PURE__ */ f("p", {
					className: "kt-error kt-pad",
					role: "alert",
					children: _
				}),
				!h && !_ && /* @__PURE__ */ f("p", {
					className: "kt-dim kt-pad",
					children: "Loading…"
				}),
				h && h.binary && /* @__PURE__ */ f("p", {
					className: "kt-dim kt-pad",
					children: "Binary file; content not shown"
				}),
				h && !h.binary && !h.text && /* @__PURE__ */ f("p", {
					className: "kt-dim kt-pad",
					children: c === "diff" ? "No changes" : "Empty file"
				}),
				h && !h.binary && h.text && (b && u === "rendered" ? /* @__PURE__ */ f("div", {
					className: "kt-md msg-content",
					children: /* @__PURE__ */ f(m, { content: h.text })
				}) : /* @__PURE__ */ f(It, {
					text: h.text,
					diff: c === "diff"
				})),
				h?.truncated && /* @__PURE__ */ f("p", {
					className: "kt-dim kt-pad",
					children: "Only the first 300 KB is shown"
				})
			]
		})]
	});
}
function Ft(e) {
	return e.startsWith("@@") ? "is-hunk" : /^(diff --git|index |--- |\+\+\+ |new file mode|deleted file mode|similarity |rename )/.test(e) ? "is-meta" : e.startsWith("+") ? "is-add" : e.startsWith("-") ? "is-del" : "";
}
function It({ text: e, diff: t }) {
	let n = e.endsWith("\n") ? e.slice(0, -1).split("\n") : e.split("\n");
	return /* @__PURE__ */ f("ol", {
		className: `kt-code${t ? " is-diff" : ""}`,
		children: n.map((e, n) => /* @__PURE__ */ f("li", {
			className: t ? Ft(e) : void 0,
			children: /* @__PURE__ */ f("code", { children: e || " " })
		}, n))
	});
}
function Lt({ data: e, tab: t, tool: n = !1 }) {
	let [r, i] = s(null), a = e.attempts;
	if (!a.length) return /* @__PURE__ */ f("p", {
		className: "kt-dim",
		children: "It has not started yet."
	});
	let o = a.find((e) => e.n === r) ?? a[a.length - 1];
	return /* @__PURE__ */ p("div", {
		className: "kt-attempt",
		children: [
			a.length > 1 && /* @__PURE__ */ f("div", {
				className: "kt-rounds",
				role: "group",
				"aria-label": "Which round",
				children: a.map((e) => /* @__PURE__ */ p("button", {
					type: "button",
					className: "kt-btn is-small",
					"aria-pressed": e.n === o.n,
					onClick: () => i(e.n),
					children: [
						"Round ",
						e.n,
						e.label ? ` · ${e.label}` : e.kind === "work" ? " · Start" : ""
					]
				}, e.n))
			}),
			/* @__PURE__ */ f(Rt, { att: o }),
			t === "reply" && (n || o.kind === "tool" && !o.agent ? /* @__PURE__ */ f(Vt, { att: o }) : /* @__PURE__ */ f(zt, { att: o })),
			t === "task" && /* @__PURE__ */ f("pre", {
				className: "kt-task kt-mono",
				children: o.task
			}),
			t === "calls" && /* @__PURE__ */ f(Ht, { att: o })
		]
	});
}
function Rt({ att: e }) {
	let t = e.started && e.ended ? P(e.ended - e.started) : null;
	return /* @__PURE__ */ p("p", {
		className: "kt-dim kt-attempt-meta",
		children: [
			e.live ? "Still working" : t ? `Time ${t}` : "Did not run",
			e.calls.length > 0 && ` · ${e.calls.length} ${e.calls.length === 1 ? "tool call" : "tool calls"}`,
			e.credits !== null && ` · ${e.credits.toFixed(1)} credits`,
			e.agent && /* @__PURE__ */ p("span", {
				className: "kt-mono",
				children: [" · KiroCrew sub-agent ", e.agent]
			})
		]
	});
}
function zt({ att: e }) {
	return e.error && !e.reply ? /* @__PURE__ */ p("p", {
		className: "kt-error",
		children: ["Did not finish: ", e.error]
	}) : e.reply ? /* @__PURE__ */ p(d, { children: [e.error && /* @__PURE__ */ p("p", {
		className: "kt-error",
		children: ["Did not finish: ", e.error]
	}), /* @__PURE__ */ f("div", {
		className: "kt-md kt-reply msg-content",
		"data-testid": "kt-reply",
		children: /* @__PURE__ */ f(m, { content: e.reply })
	})] }) : /* @__PURE__ */ f("p", {
		className: "kt-dim",
		children: e.live ? "It is still working; no reply yet." : "No reply was left."
	});
}
function Bt(e) {
	let t = /^\s*```[\w-]*\n([\s\S]*?)\n?```\s*$/.exec(e);
	return t ? t[1] : e;
}
function Vt({ att: e }) {
	return /* @__PURE__ */ p(d, { children: [
		e.error && /* @__PURE__ */ p("p", {
			className: "kt-error",
			children: ["Did not run through: ", e.error]
		}),
		e.summary && /* @__PURE__ */ f("p", {
			className: "kt-dim",
			children: e.summary
		}),
		e.reply ? /* @__PURE__ */ f("pre", {
			className: "kt-task kt-mono kt-tool-log",
			"data-testid": "kt-tool-log",
			"aria-label": "Run log (last few dozen lines)",
			children: Bt(e.reply)
		}) : /* @__PURE__ */ f("p", {
			className: "kt-dim",
			children: e.live ? "Still running; no log yet." : "No log was left."
		})
	] });
}
function Ht({ att: e }) {
	if (!e.calls.length) return /* @__PURE__ */ f("p", {
		className: "kt-dim",
		children: e.live ? "No tool calls yet." : "No tool calls were recorded."
	});
	let t = e.started ?? e.calls[0].at;
	return /* @__PURE__ */ f("ol", {
		className: "kt-calls",
		"aria-label": "What it did",
		children: e.calls.map((e, n) => /* @__PURE__ */ p("li", { children: [
			/* @__PURE__ */ f("time", {
				className: "kt-mono kt-dim",
				children: P(Math.max(0, e.at - t))
			}),
			/* @__PURE__ */ f("span", {
				"aria-hidden": "true",
				children: U(e.kind, e.tool)
			}),
			/* @__PURE__ */ p("span", {
				className: "kt-mono",
				children: [
					/* @__PURE__ */ f("b", { children: e.tool }),
					" ",
					e.detail
				]
			})
		] }, `${e.at}-${n}`))
	});
}
//#endregion
//#region src/board/Viewer.tsx
function Ut({ items: e, at: t, onAt: n, onClose: r, title: a }) {
	let s = e[t], c = o(null);
	return i(() => c.current?.focus(), []), i(() => {
		let i = (i) => {
			if (i.key === "Escape") r();
			else if (i.key === "ArrowLeft" && t > 0) n(t - 1);
			else if (i.key === "ArrowRight" && t < e.length - 1) n(t + 1);
			else return;
			i.preventDefault(), i.stopPropagation();
		};
		return window.addEventListener("keydown", i, { capture: !0 }), () => window.removeEventListener("keydown", i, { capture: !0 });
	}, [
		t,
		e.length,
		n,
		r
	]), s ? /* @__PURE__ */ f("div", {
		className: "kt-lightbox kt-viewer",
		role: "dialog",
		"aria-modal": "true",
		"aria-label": `${a ? a + ": " : ""}${s.label}`,
		"data-testid": "kt-viewer",
		onMouseDown: (e) => e.target === e.currentTarget && r(),
		children: /* @__PURE__ */ p("figure", { children: [s.kind === "video" ? /* @__PURE__ */ f("video", {
			className: "kt-viewer-video",
			src: s.src,
			poster: s.poster,
			controls: !0,
			autoPlay: !0,
			playsInline: !0,
			preload: "metadata",
			"aria-label": `Play: ${s.label}`,
			"data-testid": "kt-viewer-video"
		}, s.src) : /* @__PURE__ */ f("img", {
			src: s.src,
			alt: s.label
		}), /* @__PURE__ */ p("figcaption", { children: [
			/* @__PURE__ */ f("b", { children: s.label }),
			s.sub && /* @__PURE__ */ f("span", {
				className: "kt-dim",
				children: s.sub
			}),
			e.length > 1 && /* @__PURE__ */ p("span", {
				className: "kt-dim",
				children: [
					t + 1,
					"/",
					e.length
				]
			}),
			/* @__PURE__ */ f("span", { className: "kt-grow" }),
			e.length > 1 && /* @__PURE__ */ p(d, { children: [/* @__PURE__ */ f("button", {
				type: "button",
				className: "kt-btn is-small",
				onClick: () => n(t - 1),
				disabled: t <= 0,
				"aria-label": "Previous",
				children: "‹ Previous"
			}), /* @__PURE__ */ f("button", {
				type: "button",
				className: "kt-btn is-small",
				onClick: () => n(t + 1),
				disabled: t >= e.length - 1,
				"aria-label": "Next",
				children: "Next ›"
			})] }),
			/* @__PURE__ */ f("button", {
				ref: c,
				type: "button",
				className: "kt-btn is-small",
				onClick: r,
				"aria-label": "Close",
				children: "✕"
			})
		] })] })
	}) : null;
}
//#endregion
//#region src/board/Previews.tsx
var Wt = [
	"Directions",
	"World",
	"Storyboard",
	"Key frames",
	"Animatic",
	"Review",
	"Final film",
	"Contact sheet",
	"Still frames"
], Gt = {
	Directions: "1.2 Creative proposal samples",
	World: "2.2 World style samples",
	Storyboard: "2.6 Storyboard contact sheet",
	"Key frames": "Key frames of each shot",
	Animatic: "Animatic and rough cut (draft)",
	Review: "Review contact sheets pulled by marks, transitions and phone size",
	"Final film": "The delivery cut",
	"Contact sheet": "Contact sheet assembled by a tool",
	"Still frames": "Other still frames"
};
function Kt(e) {
	if (e.stage && Wt.includes(e.stage)) return e.stage;
	let t = e.path.split("/").pop()?.toLowerCase() ?? "";
	return e.path.startsWith("renders/") ? e.path.includes("_sheets/") ? "Review" : /delivery|final|sound/.test(t) ? "Final film" : /draft|animatic|preview/.test(t) ? "Animatic" : "Final film" : e.path.startsWith("docs/sheets/") ? t.startsWith("1.2") ? "Directions" : t.startsWith("2.2") ? "World" : t.startsWith("2.6") ? "Storyboard" : "Still frames" : e.path.startsWith("build/frames/") ? "Key frames" : e.path.startsWith("build/sheet/") ? "Contact sheet" : "Still frames";
}
function qt(e) {
	let t = /* @__PURE__ */ new Map();
	for (let n of e) {
		let e = Kt(n);
		t.set(e, [...t.get(e) ?? [], n]);
	}
	return Wt.filter((e) => t.has(e)).map((e) => ({
		stage: e,
		items: [...t.get(e)].sort((e, t) => z(t) - z(e))
	}));
}
var Jt = (e, t) => v.poster(e, t.path, z(t));
function Yt({ api: e, run: t }) {
	let [n, r] = s(null), i = (n) => {
		r(null), e.post(v.open(t), { app: n }).then(() => r({
			ok: !0,
			text: n === "film-reveal" ? "Selected the film in Finder" : "Opened in the player"
		})).catch((e) => r({
			ok: !1,
			text: Q(e)
		}));
	};
	return /* @__PURE__ */ p("span", {
		className: "kt-film-acts",
		"data-testid": "kt-film-acts",
		children: [
			/* @__PURE__ */ f("button", {
				type: "button",
				className: "kt-btn is-small is-primary",
				onClick: () => i("film-reveal"),
				title: "Open the folder holding the film in Finder, with the film selected",
				children: "📁 Open film folder"
			}),
			/* @__PURE__ */ f("button", {
				type: "button",
				className: "kt-btn is-small",
				onClick: () => i("film-play"),
				title: "Open the film with this Mac's default player",
				children: "▶ Open in player"
			}),
			n && /* @__PURE__ */ f("span", {
				role: "status",
				className: n.ok ? "kt-dim" : "kt-error",
				children: n.text
			})
		]
	});
}
function Xt({ run: e, onSamples: t, api: n }) {
	let r = X(), i = qt(e.media ?? []), [a, o] = s(null), c = (e.media ?? []).reduce((e, t) => !e || z(t) > z(e) ? t : e, null), l = (t) => t.map((t) => ({
		key: t.path,
		kind: t.kind,
		src: St(e.id, t),
		label: t.label,
		poster: t.kind === "video" ? Jt(e.id, t) : void 0,
		sub: `Written ${I(r - z(t))} · ${R(t.bytes)} · ${t.path}`
	})), u = a ? i.find((e) => e.stage === a.stage) : void 0;
	return /* @__PURE__ */ p("section", {
		className: "kt-card kt-previews",
		"aria-label": "Pictures",
		"data-testid": "kt-previews",
		children: [
			/* @__PURE__ */ p("header", {
				className: "kt-card-head",
				children: [
					/* @__PURE__ */ f("h2", { children: "Pictures" }),
					/* @__PURE__ */ f("span", {
						className: "kt-dim",
						children: i.length ? `${(e.media ?? []).length} ${(e.media ?? []).length === 1 ? "file" : "files"} · in the film's order of progress; click to view large or play` : "The pictures this run has made"
					}),
					/* @__PURE__ */ f("span", { className: "kt-grow" }),
					n && (e.media ?? []).some((e) => e.kind === "video") && /* @__PURE__ */ f(Yt, {
						api: n,
						run: e.id
					}),
					t && /* @__PURE__ */ f("button", {
						type: "button",
						className: "kt-btn is-small",
						onClick: t,
						title: "Films this team has made",
						children: "Sample films"
					})
				]
			}),
			i.length ? /* @__PURE__ */ f("ol", {
				className: "kt-previews-row",
				children: i.map((t) => {
					let n = t.items[0], i = n.kind === "video" ? Jt(e.id, n) : St(e.id, n), a = c?.path === n.path;
					return /* @__PURE__ */ f("li", { children: /* @__PURE__ */ p("button", {
						type: "button",
						className: `kt-preview${a ? " is-fresh" : ""}`,
						onClick: () => o({
							stage: t.stage,
							at: 0
						}),
						title: Gt[t.stage],
						"aria-label": `${t.stage}: ${n.label}${t.items.length > 1 ? `, ${t.items.length} in all` : ""}`,
						children: [
							/* @__PURE__ */ p("span", {
								className: "kt-preview-img",
								children: [
									/* @__PURE__ */ f("img", {
										src: i,
										alt: "",
										loading: "lazy",
										decoding: "async"
									}),
									n.kind === "video" && /* @__PURE__ */ f("span", {
										className: "kt-preview-play",
										"aria-hidden": "true",
										children: "▶"
									}),
									t.items.length > 1 && /* @__PURE__ */ p("span", {
										className: "kt-preview-count",
										children: ["×", t.items.length]
									}),
									a && /* @__PURE__ */ f("span", {
										className: "kt-preview-new",
										children: "Latest"
									}),
									n.role && /* @__PURE__ */ f("span", {
										className: "kt-preview-wip",
										title: "Still in this role's own working folder, not merged into the run branch",
										children: "Not merged yet"
									})
								]
							}),
							/* @__PURE__ */ f("span", {
								className: "kt-preview-stage",
								children: t.stage
							}),
							/* @__PURE__ */ f("span", {
								className: "kt-preview-name",
								children: n.label
							}),
							/* @__PURE__ */ f("small", {
								className: "kt-dim",
								children: I(r - z(n))
							})
						]
					}) }, t.stage);
				})
			}) : /* @__PURE__ */ f("p", {
				className: "kt-dim kt-previews-empty",
				"data-testid": "kt-previews-empty",
				children: "No pictures yet. The creative direction samples, the storyboard contact sheet and the animatic will appear here in order, once they are made."
			}),
			a && u && /* @__PURE__ */ f(Ut, {
				title: a.stage,
				items: l(u.items),
				at: Math.min(a.at, u.items.length - 1),
				onAt: (e) => o({
					stage: a.stage,
					at: e
				}),
				onClose: () => o(null)
			})
		]
	});
}
//#endregion
//#region src/board/Header.tsx
function Zt(e) {
	let t = new Set(e.map((e) => e.id)), n = /* @__PURE__ */ new Map();
	for (let r of e) r.parent && t.has(r.parent) && n.set(r.parent, [...n.get(r.parent) ?? [], r]);
	let r = [];
	for (let i of e) if (!(i.parent && t.has(i.parent))) {
		r.push({
			card: i,
			branch: !1
		});
		for (let e of [...n.get(i.id) ?? []].sort((e, t) => e.started_at - t.started_at || (e.branch ?? "").localeCompare(t.branch ?? ""))) r.push({
			card: e,
			branch: !0
		});
	}
	return r;
}
function Qt({ board: e, run: t, follow: n, startOpen: r, onSelect: i, onFollow: a, onStart: o, onStop: s, onOutputs: c, onRetry: l, onFolder: u, onCleanup: m, onHide: h, onReplay: g, inApp: _ = !1, onMedia: v, onSamples: y, onLibrary: b, replaying: x = !1, folderOpen: S = !1 }) {
	let C = t ? t.roles.filter((e) => e.status === "failed") : [], w = t ? D(t.status) : null, T = e?.runs ?? [];
	return /* @__PURE__ */ p("header", {
		className: "kt-top",
		children: [/* @__PURE__ */ p("div", {
			className: "kt-title",
			children: [!_ && /* @__PURE__ */ f("h1", { children: "Video Builder team" }), t && w && /* @__PURE__ */ p(d, { children: [
				/* @__PURE__ */ f("span", {
					className: "kt-run-title",
					title: t.requirement || t.title,
					children: t.title
				}),
				/* @__PURE__ */ p("span", {
					className: `kt-pill tone-${w.tone}${w.active ? " is-live" : ""}`,
					"data-testid": "kt-run-status",
					children: [/* @__PURE__ */ f("i", {
						"aria-hidden": "true",
						children: w.active ? "●" : t.status === "done" ? "✔" : t.status === "failed" ? "✕" : "■"
					}), w.label]
				}),
				t.imported && /* @__PURE__ */ p("span", {
					className: "kt-pill tone-info",
					title: `This run was made on "${t.imported.from}" and imported here to view and replay; its files and sessions stay on that Mac`,
					children: ["Imported · ", t.imported.from]
				}),
				!t.imported && /* @__PURE__ */ p("span", {
					className: "kt-run-meta kt-mono",
					title: t.repo,
					children: [
						t.branch,
						" ← ",
						t.base
					]
				})
			] })]
		}), /* @__PURE__ */ p("div", {
			className: "kt-actions",
			children: [
				T.length > 1 && t && /* @__PURE__ */ f("select", {
					className: "kt-select",
					"aria-label": "Select run",
					value: t.id,
					onChange: (e) => i(e.target.value),
					children: Zt(T).map(({ card: e, branch: t }) => /* @__PURE__ */ p("option", {
						value: e.id,
						children: [
							t ? `\u00a0\u00a0└ Branch ${e.branch || e.id}` : e.title,
							" · ",
							e.imported ? "Imported · " : "",
							D(e.status).label,
							" · Checks ",
							e.tests.passed,
							"/",
							e.tests.total
						]
					}, e.id))
				}),
				!x && t && h && !N(t.status) && /* @__PURE__ */ f("button", {
					type: "button",
					className: "kt-btn kt-btn-icon",
					onClick: () => h(t.id),
					title: "Remove this run from the list (the record and files stay on this Mac)",
					"aria-label": "Remove this run from the list",
					children: "🗑"
				}),
				t && g && !x && !N(t.status) && t.events.length > 0 && /* @__PURE__ */ f("button", {
					type: "button",
					className: "kt-btn",
					onClick: g,
					title: "Replay this run from its record, from the start: who did what and when, where work was sent back, how checks went from red to green. Calls no agent and spends no credits",
					children: "▶ Replay"
				}),
				!x && e && (e.runs.length > 0 || t) && /* @__PURE__ */ f("button", {
					type: "button",
					className: "kt-btn is-primary",
					"aria-expanded": r,
					onClick: o,
					children: "New requirement"
				}),
				!x && t && N(t.status) && /* @__PURE__ */ f("button", {
					type: "button",
					className: "kt-btn is-danger",
					onClick: s,
					children: "Stop"
				}),
				!x && m && e && e.runs.length > 0 && !e.runs.some((e) => N(e.status)) && /* @__PURE__ */ f("button", {
					type: "button",
					className: "kt-btn",
					onClick: m,
					title: "Delete the sessions that finished runs opened in the Kiro Crew sidebar (signed-off runs keep theirs and still open in replay); run records and files are kept",
					children: "Clean up finished sessions"
				}),
				!x && !t?.imported && l && C.length > 0 && /* @__PURE__ */ p("button", {
					type: "button",
					className: "kt-btn is-danger is-solid",
					onClick: l,
					title: `Give the failed roles another round: ${C.map((e) => e.title).join(", ")}`,
					children: [
						"↻ Retry ",
						C.length,
						" failed ",
						C.length === 1 ? "role" : "roles"
					]
				}),
				t && !t.imported && u && /* @__PURE__ */ f("button", {
					type: "button",
					className: "kt-btn",
					"aria-expanded": S,
					onClick: u,
					title: "Which folder on this Mac holds the project: open it in Finder or Kiro",
					children: "📁 Folder"
				}),
				t && c && t.roles.length > 0 && /* @__PURE__ */ f("button", {
					type: "button",
					className: "kt-btn",
					onClick: () => c({ role: t.roles[0].key }),
					title: "Step through what each role handed in: files, replies, what it did",
					children: "Outputs"
				}),
				t && v && /* @__PURE__ */ p("button", {
					type: "button",
					className: "kt-btn",
					onClick: v,
					title: "This run's final film and still frames: play them here, view them large",
					children: ["Film and stills", t.media?.length ? ` ${t.media.length}` : ""]
				}),
				t && y && /* @__PURE__ */ f("button", {
					type: "button",
					className: "kt-btn",
					onClick: y,
					title: "Films this team has made: a card window, click to play",
					children: "Sample films"
				}),
				t && b && /* @__PURE__ */ f("button", {
					type: "button",
					className: "kt-btn",
					onClick: b,
					title: "Assets, components, forms and run statistics: accept materials, see component cards, see which forms can be made and how much time and credits each node takes",
					children: "Asset library"
				}),
				t && /* @__PURE__ */ f("button", {
					type: "button",
					className: "kt-btn",
					"aria-pressed": n,
					onClick: a,
					title: "Scroll automatically to the most active lane",
					children: "Follow"
				})
			]
		})]
	});
}
function $t({ run: e, onRole: t, api: n }) {
	return /* @__PURE__ */ p("div", {
		className: "kt-kpis is-task",
		role: "group",
		"aria-label": "Counters",
		children: [
			/* @__PURE__ */ f(tn, {
				run: e,
				onRole: t
			}),
			/* @__PURE__ */ f(nn, {
				run: e,
				onRole: t
			}),
			e.kpi === "film" ? /* @__PURE__ */ f(an, {
				run: e,
				api: n
			}) : /* @__PURE__ */ f(rn, { run: e }),
			/* @__PURE__ */ f(cn, { run: e }),
			e.cost && /* @__PURE__ */ f(sn, { run: e })
		]
	});
}
function en(e) {
	let t = (t) => k(e).filter((e) => t.includes(e.key)), n = e.roles.filter((e) => e.status !== "skipped"), r = n.filter((e) => A.has(e.status) || e.status === "queued" || e.gate === "pending" || e.gate === "discussing");
	if (r.length) return t(r.map((e) => e.phase));
	let i = n.find((e) => !O(e));
	return i ? t([i.phase]) : [];
}
function tn({ run: e, onRole: t }) {
	let n = e.roles.filter((e) => e.status !== "skipped"), r = n.filter((e) => M.has(e.status)).length, i = e.roles.length - n.length, a = en(e), o = !N(e.status);
	return /* @__PURE__ */ p("div", {
		className: "kt-kpi kt-kpi-progress",
		children: [
			/* @__PURE__ */ f("div", {
				className: "kt-kpi-label",
				children: "Progress"
			}),
			/* @__PURE__ */ p("div", {
				className: "kt-kpi-value",
				"data-testid": "kt-progress",
				"aria-label": `Roles done ${r}/${n.length}`,
				children: [/* @__PURE__ */ f("span", {
					className: "kt-kpi-big",
					children: r
				}), /* @__PURE__ */ p("span", {
					className: "kt-kpi-of",
					children: ["/", n.length]
				})]
			}),
			/* @__PURE__ */ p("div", {
				className: "kt-kpi-note",
				"data-testid": "kt-progress-phase",
				children: [o ? `Ended: ${D(e.status).label}` : a.length ? `Current phase ${a.map((e) => `${e.n ? `${e.n} ` : ""}${e.title}`).join(", ")}` : "Not started", i ? ` · ${i} sitting this run out` : ""]
			}),
			/* @__PURE__ */ f("div", {
				className: "kt-role-dots",
				children: n.map((e) => /* @__PURE__ */ f("button", {
					type: "button",
					className: `kt-role-dot tone-${T(e).tone}${j.has(e.status) ? " is-working" : ""}`,
					title: `${e.title}: ${T(e).label} (click to show only it)`,
					"aria-label": `${e.title}: ${T(e).label}`,
					onClick: () => t?.(e.key),
					children: /* @__PURE__ */ f(Z, {
						role: e.icon || e.key,
						size: 16
					})
				}, e.key))
			})
		]
	});
}
function nn({ run: e, onRole: t }) {
	let n = e.roles.filter((e) => e.status !== "skipped"), r = [
		{
			key: "gate",
			label: "Waiting for approval",
			tone: "approve",
			lanes: n.filter((e) => e.gate === "pending"),
			name: (e) => e.gate_label || e.title
		},
		{
			key: "talk",
			label: "In discussion",
			tone: "approve",
			lanes: n.filter((e) => e.gate === "discussing"),
			name: (e) => e.gate_label || e.title
		},
		{
			key: "failed",
			label: "Failed",
			tone: "bad",
			lanes: n.filter((e) => e.status === "failed")
		},
		{
			key: "stuck",
			label: "Stuck",
			tone: "warn",
			lanes: n.filter((e) => e.status === "stalled" || e.status === "awaiting_approval")
		},
		{
			key: "member",
			label: "Missing member",
			tone: "warn",
			lanes: n.filter((e) => e.status === "waiting" && !!e.awaiting_member),
			name: (e) => `${e.title} (${e.awaiting_member})`
		},
		{
			key: "run",
			label: "Running",
			tone: "run",
			lanes: n.filter((e) => j.has(e.status)),
			name: (e) => e.attempt > 1 ? `${e.title} (round ${e.attempt})` : e.title
		},
		{
			key: "queue",
			label: "Queued",
			tone: "queue",
			lanes: n.filter((e) => e.status === "queued")
		}
	].filter((e) => e.lanes.length > 0), i = r.find((e) => e.key === "gate")?.lanes.length ?? 0, a = i ? `${i} ${i === 1 ? "gate" : "gates"} waiting for your approval` : r[0] ? `${r[0].lanes.length} ${r[0].label.toLowerCase()}` : N(e.status) ? "Nothing running" : "Nothing waiting";
	return /* @__PURE__ */ p("div", {
		className: `kt-kpi kt-kpi-waiting${i ? " is-wait" : ""}`,
		children: [
			/* @__PURE__ */ f("div", {
				className: "kt-kpi-label",
				children: "Waiting on"
			}),
			/* @__PURE__ */ f("div", {
				className: "kt-kpi-value",
				"data-testid": "kt-waiting",
				children: /* @__PURE__ */ f("span", {
					className: "kt-kpi-mid",
					children: a
				})
			}),
			r.length > 0 && /* @__PURE__ */ f("ul", {
				className: "kt-waiting-rows",
				children: r.map((e) => /* @__PURE__ */ p("li", { children: [/* @__PURE__ */ f("b", {
					className: `tone-${e.tone}`,
					children: e.label
				}), e.lanes.map((n, r) => /* @__PURE__ */ p("span", { children: [r ? ", " : "", /* @__PURE__ */ f("button", {
					type: "button",
					className: "kt-chip-link",
					onClick: () => t?.(n.key),
					title: `Show only ${n.title}`,
					children: e.name ? e.name(n) : n.title
				})] }, n.key))] }, e.key))
			})
		]
	});
}
function rn({ run: e }) {
	let t = e.tests, n = t.total > 0 && t.failed === 0, r = e.roles.flatMap((e) => e.kinds).filter((e) => e === "fix").length, i = e.events.filter((e) => e.kind === "bounce" && e.from === "person").length;
	return /* @__PURE__ */ p("div", {
		className: `kt-kpi kt-kpi-tests${n ? " is-green" : ""}`,
		children: [
			/* @__PURE__ */ f("div", {
				className: "kt-kpi-label",
				children: "Checks"
			}),
			/* @__PURE__ */ f("div", {
				className: "kt-kpi-value",
				"data-testid": "kt-tests-counter",
				"aria-label": `Checks passed ${t.passed}/${t.total}`,
				children: t.total ? /* @__PURE__ */ p(d, { children: [/* @__PURE__ */ f("span", {
					className: "kt-kpi-big",
					children: t.passed
				}), /* @__PURE__ */ p("span", {
					className: "kt-kpi-of",
					children: ["/", t.total]
				})] }) : /* @__PURE__ */ f("span", {
					className: "kt-kpi-mid",
					children: "Not run yet"
				})
			}),
			/* @__PURE__ */ p("div", {
				className: "kt-gates-rows",
				children: [
					/* @__PURE__ */ p("span", {
						className: r ? "is-hit" : "",
						children: [
							"Sent back by checks ",
							/* @__PURE__ */ f("b", { children: r }),
							" ",
							r === 1 ? "time" : "times"
						]
					}),
					/* @__PURE__ */ p("span", {
						className: e.review_rounds ? "is-hit" : "",
						children: [
							"Sent back by review ",
							/* @__PURE__ */ f("b", { children: e.review_rounds }),
							" ",
							e.review_rounds === 1 ? "round" : "rounds"
						]
					}),
					/* @__PURE__ */ p("span", {
						className: i ? "is-hit" : "",
						children: [
							"Sent back by people ",
							/* @__PURE__ */ f("b", { children: i }),
							" ",
							i === 1 ? "time" : "times"
						]
					})
				]
			})
		]
	});
}
function an({ run: e, api: t }) {
	let n = e.film, r = e.roles.some((e) => e.gate === "approved" && e.key === "deliver");
	if (!n) return /* @__PURE__ */ p("div", {
		className: "kt-kpi kt-kpi-film",
		children: [
			/* @__PURE__ */ f("div", {
				className: "kt-kpi-label",
				children: "Final film"
			}),
			/* @__PURE__ */ f("div", {
				className: "kt-kpi-value",
				children: /* @__PURE__ */ f("span", {
					className: "kt-kpi-mid",
					children: "Shown once the film is made"
				})
			}),
			/* @__PURE__ */ f("div", {
				className: "kt-kpi-note",
				children: "Length, loudness, frame size, and whether the facts the narration cites have sources"
			})
		]
	});
	let i = n.film, a = n.facts, o = !i.over_cap && i.loudness_ok && i.peak_ok;
	return /* @__PURE__ */ p("div", {
		className: `kt-kpi kt-kpi-film${o ? " is-green" : ""}`,
		"data-testid": "kt-film",
		children: [
			/* @__PURE__ */ f("div", {
				className: "kt-kpi-label",
				children: "Final film"
			}),
			/* @__PURE__ */ p("div", {
				className: "kt-kpi-value",
				children: [/* @__PURE__ */ f("span", {
					className: "kt-kpi-big",
					children: i.duration_s
				}), /* @__PURE__ */ p("span", {
					className: "kt-kpi-of",
					children: ["s", i.cap_s ? ` / cap ${i.cap_s}` : ""]
				})]
			}),
			/* @__PURE__ */ p("div", {
				className: "kt-gates-rows",
				children: [
					/* @__PURE__ */ p("span", {
						className: i.over_cap ? "is-hit" : "",
						children: [
							i.over_cap ? "⚠ Over the length cap" : "✓ Within the length cap",
							" · ",
							i.aspect
						]
					}),
					/* @__PURE__ */ p("span", {
						className: i.loudness_ok && i.peak_ok ? "" : "is-hit",
						children: [
							i.loudness_ok && i.peak_ok ? "✓" : "⚠",
							" Loudness ",
							i.lufs ?? "—",
							" LUFS · peak ",
							i.true_peak ?? "—",
							" dBTP"
						]
					}),
					/* @__PURE__ */ f("span", {
						className: a.ok || a.cited_n === 0 ? "" : "is-hit",
						"data-testid": "kt-film-facts",
						children: a.cited_n === 0 ? "Fact sources: the narration marks no cited facts" : a.ok ? `✓ ${a.cited_n} facts cited, all with sources` : `⚠ ${a.cited_n} cited, ${[
							a.no_source.length && `${a.no_source.length} without a source`,
							a.banned.length && `${a.banned.length} that should not be on screen`,
							a.unknown.length && `${a.unknown.length} with IDs that do not match`
						].filter(Boolean).join(", ")}`
					}),
					t && /* @__PURE__ */ f(Yt, {
						api: t,
						run: e.id
					}),
					!r && n.unheard.length > 0 && /* @__PURE__ */ p("span", {
						className: "is-hit",
						children: ["For you to check: ", n.unheard.map((e) => e.split(/[（(]/)[0].trim()).join(", ")]
					})
				]
			})
		]
	});
}
var on = (e, t = "$") => e == null ? "—" : `${t}${Math.round(e).toLocaleString("en-US")}`;
function sn({ run: e }) {
	let t = e.cost;
	return /* @__PURE__ */ p("div", {
		className: "kt-kpi kt-kpi-cost",
		"data-testid": "kt-cost",
		title: t.note,
		children: [
			/* @__PURE__ */ f("div", {
				className: "kt-kpi-label",
				children: "Cost"
			}),
			/* @__PURE__ */ p("div", {
				className: "kt-kpi-value",
				children: [/* @__PURE__ */ f("span", {
					className: "kt-kpi-big",
					children: t.spend === null ? "—" : on(t.spend, t.currency)
				}), /* @__PURE__ */ f("span", {
					className: "kt-kpi-of",
					children: t.credits === null ? " credits not reported yet" : ` / ${t.credits} credits`
				})]
			}),
			/* @__PURE__ */ p("div", {
				className: "kt-gates-rows",
				children: [
					t.traditional !== null && /* @__PURE__ */ p("span", { children: [
						"Traditional production about ",
						on(t.traditional, t.currency),
						" (",
						t.minutes,
						" min, ",
						t.minutes_basis,
						")"
					] }),
					t.saved !== null && /* @__PURE__ */ p("span", {
						className: t.saved >= 0 ? "kt-ok" : "is-hit",
						"data-testid": "kt-cost-saved",
						children: [
							t.saved >= 0 ? "Saved" : "Over by",
							" ",
							on(Math.abs(t.saved), t.currency),
							t.saved_pct === null ? "" : ` (${Math.abs(t.saved_pct)}%)`
						]
					}),
					t.traditional_workdays ? /* @__PURE__ */ p("span", { children: [
						"Turnaround: traditional about ",
						t.traditional_workdays,
						" workdays; this time the machine took ",
						P(t.machine_s),
						t.wait_s > 60 ? `, waiting on you ${P(t.wait_s)}` : ""
					] }) : null,
					/* @__PURE__ */ f("span", {
						className: "kt-dim",
						children: "Based on assumptions you can change (knowledge/cost.json)"
					})
				]
			})
		]
	});
}
function cn({ run: e }) {
	let t = ot(), n = e.wall_s + (N(e.status) ? t : 0);
	return /* @__PURE__ */ p("div", {
		className: "kt-kpi kt-kpi-time",
		children: [
			/* @__PURE__ */ f("div", {
				className: "kt-kpi-label",
				children: "Time"
			}),
			/* @__PURE__ */ f("div", {
				className: "kt-kpi-value",
				"data-testid": "kt-time",
				children: /* @__PURE__ */ f("span", {
					className: "kt-kpi-big kt-mono",
					children: P(n)
				})
			}),
			/* @__PURE__ */ f("div", {
				className: "kt-kpi-note",
				children: e.credits === null ? "credits not reported yet" : `${B(e.credits)} credits`
			}),
			e.wait_s > 60 && /* @__PURE__ */ p("div", {
				className: "kt-kpi-note",
				"data-testid": "kt-time-split",
				children: [
					"Machine ",
					P(Math.max(0, n - e.wait_s)),
					" · waiting on you ",
					P(e.wait_s)
				]
			})
		]
	});
}
var ln = [
	{
		kind: "doc",
		label: "Materials document",
		accept: ".md,.txt,.pdf,.docx,.pptx,.csv,.json",
		hint: "AI reads it and extracts the core value"
	},
	{
		kind: "style",
		label: "Style reference image",
		accept: ".png,.jpg,.jpeg,.webp",
		hint: "AI analyzes color and texture"
	},
	{
		kind: "logo",
		label: "logo",
		accept: ".png,.svg,.jpg,.jpeg,.webp",
		hint: "Used in the film; a transparent background is best"
	}
], un = 4194304, dn = (e) => new Promise((t, n) => {
	let r = new FileReader();
	r.onload = () => t(String(r.result).split(",")[1] ?? ""), r.onerror = () => n(/* @__PURE__ */ Error(`Cannot read ${e.name}`)), r.readAsDataURL(e);
}), fn = [
	"[Write it like this for the best result]",
	"A [length] explainer film for [audience], to be played at [occasion]: explain what [product or method] is, what problem it solves, how it works, and what it is worth to the customer.",
	"After watching, people should be able to repeat it in one sentence: [one sentence].",
	"It must make clear: what it is → why it is needed → how it works → the value. Say the key numbers plainly: [numbers].",
	"No long story build-up; with narration, clear and restrained.",
	"",
	"Internal or private material (product documents, data, customer information) should not just be pasted here: upload files under \"Materials\" below, or give links.",
	"(Three full examples are below; click one to fill it in)"
].join("\n"), pn = [
	{
		id: "explain",
		name: "Explain a product or method",
		text: "A 2-minute explainer film for [customers' engineering leaders], played by [pre-sales architects and sales] in customer meetings: explain what [product or method name] is, what problem it solves, how it works, and what it is worth to the customer.\nAfter watching, people should be able to repeat it in one sentence: [the customer's biggest pain, and your answer to it].\nIt must make four things clear: what it is, why it is needed, how it works ([number of phases, steps, agents]), and the value. Carry all four with one concrete example the viewer can follow from the problem to the fix: [e.g. one wrong answer that the method catches and fixes].\nWhy it is needed: [the 4-6 pains customers actually hit, one line each], and one figure with its source: [e.g. a survey number, with who published it and when].\nHow it works: [the steps in your own words, and what the person decides at each step].\nThe value and the products: [which product delivers which part, and one result with its source].\nNo long story build-up and no lecture: let the viewer feel the problem in the first quarter, then show the method working on that same example; every number needs a source. With narration, clear and restrained. The film ends on the one sentence above.\nUpload your slide deck, specification or one-pager under Materials, plus your logo. The team reads them in full; the more of the real material it has, the closer the film gets."
	},
	{
		id: "brand",
		name: "Brand and emotion",
		text: "A 90-second film for [everyone at the company], to be played at [the opening of the annual meeting]: make people feel something about [a subject, e.g. how the team tackled hard problems together this year] and want to pass it on.\nThe one sentence to remember: [e.g. hard things cannot be finished by one person, but a group can].\nTell it through one specific person, one specific moment and one turn; do not write it as a work summary; within the first 5 seconds people should want to know \"and then?\".\nWith narration, warm and a little slow, with a moment of quiet before the key line; heartfelt in style.\nMaterial: [a few real moments or quotes, pasted here]"
	},
	{
		id: "training",
		name: "Training and self-study",
		text: "A 3-minute self-study film for [newly hired developers]: explain how to use [a process or tool, e.g. the three checks to pass before committing code].\nAfter watching, they should be able to do it once on their own: [what to do in step one, what in step two, who to ask when stuck].\nTell it as \"why do it → how to do it step by step → the three most common pitfalls\", with one on-screen action for each step; no story, no metaphors.\nWith narration at a moderate pace, and subtitles on the key steps.\nMaterials: [process document, screenshots, FAQ]"
	}
];
function mn(e, t) {
	if (e.length && !e.some((e) => t.some((t) => t.key === e.phase))) return [...new Set(e.map((e) => e.phase))].map((t) => {
		let n = e.filter((e) => e.phase === t), r = n.map((e) => /^(\d+)\./.exec(e.stage)?.[1]).find((e) => e !== void 0);
		return {
			key: t,
			n: "",
			title: r === void 0 ? "Other" : `Phase ${r}`,
			roles: n
		};
	});
	let n = t.map((t) => ({
		key: t.key,
		n: t.n,
		title: t.title,
		roles: e.filter((e) => e.phase === t.key)
	})), r = e.filter((e) => !t.some((t) => t.key === e.phase));
	return [...n, {
		key: "",
		n: "",
		title: "Other",
		roles: r
	}].filter((e) => e.roles.length);
}
function hn({ pick: e, phases: t = [], experts: n = [] }) {
	if (!e?.team) return /* @__PURE__ */ f("p", {
		className: "kt-pick is-empty",
		"data-testid": "kt-pick",
		children: "The orchestrator is putting a team together for the requirement…"
	});
	let r = e.team, i = r.roles.filter((e) => e.on_crew === !1), a = e.knowledge, o = mn(r.roles, t), s = [...new Set(r.roles.map((e) => e.member).filter(Boolean))].map((e) => ({
		key: e,
		name: n.find((t) => t.key === e)?.name ?? e
	}));
	return /* @__PURE__ */ p("section", {
		className: "kt-pick",
		"aria-label": "Team preview",
		"data-testid": "kt-pick",
		children: [
			/* @__PURE__ */ p("p", {
				className: "kt-pick-team",
				children: [
					/* @__PURE__ */ f("b", { children: r.name }),
					" · ",
					r.roles.length,
					" ",
					r.roles.length === 1 ? "role" : "roles",
					s.length ? ` · ${s.length} ${s.length === 1 ? "member" : "members"}` : ""
				]
			}),
			/* @__PURE__ */ f("ol", {
				className: "kt-pick-phases",
				"aria-label": "By phase",
				children: o.map((e) => /* @__PURE__ */ p("li", { children: [/* @__PURE__ */ p("span", {
					className: "kt-pick-phase",
					children: [e.n ? `${e.n} ` : "", e.title]
				}), e.roles.map((e) => /* @__PURE__ */ p("span", {
					className: `kt-pick-role${e.on_crew === !1 ? " is-absent" : ""}`,
					title: `${e.stage}${e.member ? ` · Crew member ${e.member}` : ""}`,
					children: [/* @__PURE__ */ f(Z, {
						role: e.icon || e.key,
						size: 16
					}), /* @__PURE__ */ p("span", { children: [
						e.title,
						e.gate ? /* @__PURE__ */ f("em", { children: " · person approves" }) : null,
						e.assignment && /* @__PURE__ */ f("small", { children: e.assignment })
					] })]
				}, e.key))] }, e.key || "other"))
			}),
			i.some((e) => e.optional) && /* @__PURE__ */ f("p", {
				className: "kt-warn",
				"data-testid": "kt-pick-unhired",
				children: /* @__PURE__ */ p("span", {
					title: "Optional post: if this member is not on Crew's Agents page when the work is handed to the team, it is left out of this team",
					children: [
						i.filter((e) => e.optional).map((e) => e.title).join(", "),
						" not added yet, sitting this run out (add ",
						i.filter((e) => e.optional).map((e) => e.member).join(", "),
						" on Crew's Agents page, then hand the work to the team again to bring them in)"
					]
				})
			}),
			i.some((e) => !e.optional) && /* @__PURE__ */ f("p", {
				className: "kt-warn",
				children: /* @__PURE__ */ p("span", {
					title: "If it is not added, the run stops and waits when its turn comes; once added, it starts automatically",
					children: [
						i.filter((e) => !e.optional).map((e) => e.title).join(", "),
						" not in the team yet (add ",
						i.filter((e) => !e.optional).map((e) => e.member).join(", "),
						" on Crew's Agents page; if not added, the run stops and waits when its turn comes)"
					]
				})
			}),
			a && /* @__PURE__ */ p("p", {
				className: a.present === !1 ? "kt-warn" : "kt-dim",
				children: [
					"Knowledge base \"",
					a.name,
					"\": ",
					a.present === !1 ? `not attached yet; add ${a.path ? a.path : "this source"} under "Knowledge base → Sources" in the Crew sidebar` : a.present === null ? "loading" : `${a.items ?? 0} ${(a.items ?? 0) === 1 ? "document" : "documents"}${a.status === "synced" ? " · synced" : " · indexing"}`
				]
			})
		]
	});
}
var gn = 5e3;
function _n({ onStart: e, onCancel: t, preview: n, refreshMs: r = gn, phases: a, experts: o, styles: c }) {
	let [l, u] = s(""), [m, h] = s(null), [g, _] = s(!1), [y, b] = s(""), [x, S] = s(0), [C, w] = s([]), [T, E] = s(""), [D, O] = s({}), k = (e) => O((t) => ({
		...t,
		...e
	})), A = (e, t) => {
		if (!t) return;
		let n = [...t].find((e) => e.size > un);
		if (n) return b(`${n.name} is too large (max ${un / 1024 / 1024} MB each)`);
		b(""), w((n) => [...n, ...[...t].map((t) => ({
			kind: e,
			file: t
		}))]);
	};
	return i(() => {
		if (!n) return;
		let e = setInterval(() => S((e) => e + 1), r);
		return () => clearInterval(e);
	}, [n, r]), i(() => {
		if (!n) return;
		let e = !0, t = setTimeout(() => {
			n(l).then((t) => e && h(t)).catch(() => e && h(null));
		}, 250);
		return () => {
			e = !1, clearTimeout(t);
		};
	}, [
		n,
		l,
		x
	]), /* @__PURE__ */ p("form", {
		className: "kt-start",
		onSubmit: async (t) => {
			if (t.preventDefault(), !g && l.trim()) {
				if (pn.some((e) => l.trim().split("\n")[0] === e.text.split("\n")[0])) {
					b("The first line is still the example: replace the [brackets] with your own content before handing it to the team");
					return;
				}
				_(!0), b("");
				try {
					let t = T.split(/\s+/).filter(Boolean), n = [...await Promise.all(C.map(async ({ kind: e, file: t }) => ({
						kind: e,
						name: t.name,
						data: await dn(t)
					}))), ...t.map((e) => ({
						kind: "link",
						url: e
					}))], r = Object.keys(D).length > 0;
					await (n.length || r ? e(l.trim(), n.length ? n : void 0, r ? D : void 0) : e(l.trim()));
				} catch (e) {
					b(Q(e));
				} finally {
					_(!1);
				}
			}
		},
		"aria-label": "Give the agent team a requirement",
		children: [
			/* @__PURE__ */ f("label", {
				htmlFor: "kt-req",
				children: "Requirement for the agent team"
			}),
			/* @__PURE__ */ p("p", {
				className: "kt-dim kt-req-hint",
				children: [
					"Say who it is for, what they should remember afterward, and what it must make clear (the grey text is an example). The team works phase by phase, and each gate waits for your approval before it goes on. ",
					/* @__PURE__ */ f("b", { children: "Private information (product documents, data, customer material): upload files or give links under \"Materials\" below" }),
					"; do not just paste it in the box."
				]
			}),
			/* @__PURE__ */ f("textarea", {
				id: "kt-req",
				value: l,
				rows: l.length > 200 ? 9 : 3,
				onChange: (e) => u(e.target.value),
				placeholder: fn
			}),
			/* @__PURE__ */ p("div", {
				className: "kt-examples",
				role: "group",
				"aria-label": "Examples of a good first paragraph",
				children: [/* @__PURE__ */ f("span", {
					className: "kt-dim",
					children: "A good first paragraph has five parts: who it is for, the one sentence to remember, the few things it must make clear, hard facts (numbers, names), and constraints. Examples (click to fill in, then replace the [brackets] with yours):"
				}), pn.map((e) => /* @__PURE__ */ f("button", {
					type: "button",
					className: "kt-btn is-small",
					onClick: () => u(e.text),
					title: e.text,
					children: e.name
				}, e.id))]
			}),
			c && c.styles.length > 0 && /* @__PURE__ */ p("fieldset", {
				className: "kt-settings",
				children: [
					/* @__PURE__ */ f("legend", { children: "Production settings (optional)" }),
					/* @__PURE__ */ f("p", {
						className: "kt-dim",
						children: "Each card shows the look of a style. If you pick none, the Director recommends one based on the story."
					}),
					/* @__PURE__ */ p("div", {
						className: "kt-style-cards",
						role: "radiogroup",
						"aria-label": "Style",
						children: [c.styles.map((e) => /* @__PURE__ */ p("label", {
							className: `kt-style-card${D.style === e.id ? " is-picked" : ""}`,
							children: [
								/* @__PURE__ */ f("input", {
									type: "radio",
									name: "kt-style",
									checked: D.style === e.id,
									onChange: () => k({ style: e.id }),
									"aria-label": `Style ${e.name}`
								}),
								e.poster !== !1 && /* @__PURE__ */ f("img", {
									src: v.style(e.id),
									alt: "",
									loading: "lazy"
								}),
								/* @__PURE__ */ f("b", { children: e.name }),
								/* @__PURE__ */ f("span", {
									className: "kt-dim",
									children: e.feel
								}),
								e.video && /* @__PURE__ */ f("a", {
									href: v.style(e.id, "video"),
									target: "_blank",
									rel: "noreferrer",
									onClick: (e) => e.stopPropagation(),
									children: "Watch sample"
								})
							]
						}, e.id)), /* @__PURE__ */ p("label", {
							className: `kt-style-card kt-style-auto${D.style === void 0 ? " is-picked" : ""}`,
							children: [
								/* @__PURE__ */ f("input", {
									type: "radio",
									name: "kt-style",
									checked: D.style === void 0,
									onChange: () => O(({ style: e, ...t }) => t),
									"aria-label": "Style Director's pick"
								}),
								/* @__PURE__ */ f("b", { children: "Director's pick" }),
								/* @__PURE__ */ f("span", {
									className: "kt-dim",
									children: "The style is decided after the story is seen, and offered to you at the Pick the story gate"
								})
							]
						})]
					}),
					c.purposes?.length > 0 && /* @__PURE__ */ f("div", {
						className: "kt-settings-row",
						children: /* @__PURE__ */ p("label", { children: ["Purpose (decides which of your preferences apply)", /* @__PURE__ */ p("select", {
							value: D.purpose ?? "",
							onChange: (e) => k({ purpose: e.target.value || void 0 }),
							"aria-label": "Purpose",
							children: [/* @__PURE__ */ f("option", {
								value: "",
								children: "None"
							}), c.purposes.map((e) => /* @__PURE__ */ f("option", {
								value: e.id,
								children: e.name
							}, e.id))]
						})] })
					}),
					/* @__PURE__ */ p("div", {
						className: "kt-settings-row",
						children: [
							/* @__PURE__ */ p("label", { children: ["Aspect ratio", /* @__PURE__ */ f("select", {
								value: D.aspect ?? "16:9",
								onChange: (e) => k({ aspect: e.target.value }),
								"aria-label": "Aspect ratio",
								children: c.aspects.map((e) => /* @__PURE__ */ f("option", {
									value: e,
									children: e
								}, e))
							})] }),
							/* @__PURE__ */ p("label", { children: ["Length cap (seconds)", /* @__PURE__ */ f("input", {
								type: "number",
								min: 15,
								max: 600,
								value: D.duration_cap_s ?? 120,
								onChange: (e) => k({ duration_cap_s: Number(e.target.value) }),
								"aria-label": "Length cap"
							})] }),
							/* @__PURE__ */ p("label", { children: [/* @__PURE__ */ f("input", {
								type: "checkbox",
								checked: D.narration ?? !0,
								onChange: (e) => k({ narration: e.target.checked }),
								"aria-label": "Narration"
							}), " Narration"] }),
							/* @__PURE__ */ p("label", { children: [/* @__PURE__ */ f("input", {
								type: "checkbox",
								checked: D.ai_visuals ?? !1,
								onChange: (e) => k({ ai_visuals: e.target.checked }),
								"aria-label": "Allow AI-generated visuals"
							}), " Allow AI-generated visuals (slow)"] })
						]
					}),
					(D.duration_cap_s ?? 0) > 180 && /* @__PURE__ */ p("p", {
						className: "kt-warn",
						role: "note",
						"data-testid": "kt-length-warn",
						children: ["⚠ Films longer than 3 minutes are untested (only 25–85 s films have been made): scenes and rendering will take very long and may time out.", (D.duration_cap_s ?? 0) > 300 && " Over 5 minutes, split it by chapter into several films of under 3 minutes each and make them separately; they are not joined automatically, so you join the final films yourself."]
					}),
					(D.narration ?? !0) && c.providers.length > 0 && (() => {
						let e = c.providers.find((e) => e.id === (D.voice_provider ?? c.providers[0].id)) ?? c.providers[0];
						return /* @__PURE__ */ p(d, { children: [/* @__PURE__ */ p("div", {
							className: "kt-settings-row",
							children: [/* @__PURE__ */ p("label", { children: ["Voiceover service", /* @__PURE__ */ f("select", {
								value: e.id,
								onChange: (e) => k({
									voice_provider: e.target.value,
									speaker: void 0
								}),
								"aria-label": "Voiceover service",
								children: c.providers.map((e) => /* @__PURE__ */ f("option", {
									value: e.id,
									children: e.name
								}, e.id))
							})] }), /* @__PURE__ */ p("label", { children: ["Voice", /* @__PURE__ */ p("select", {
								value: D.speaker ?? "",
								onChange: (e) => k({ speaker: e.target.value || void 0 }),
								"aria-label": "Voice",
								children: [/* @__PURE__ */ f("option", {
									value: "",
									children: "Default"
								}), e.voices.map((e) => /* @__PURE__ */ p("option", {
									value: e.speaker,
									children: [e.name, e.for ? ` (${e.for})` : ""]
								}, e.speaker))]
							})] })]
						}), /* @__PURE__ */ p("p", {
							className: "kt-warn",
							role: "note",
							"data-testid": "kt-egress",
							children: [
								"⚠ Data leaves this machine: ",
								e.egress,
								" ",
								/* @__PURE__ */ p("span", {
									className: "kt-dim",
									children: ["Needs: ", e.needs]
								})
							]
						})] });
					})()
				]
			}),
			/* @__PURE__ */ p("fieldset", {
				className: "kt-attach",
				children: [
					/* @__PURE__ */ f("legend", { children: "Materials (optional)" }),
					/* @__PURE__ */ f("p", {
						className: "kt-dim",
						children: "If the requirement takes more than one sentence to explain, give the team documents, links, style reference images and a logo together."
					}),
					ln.map((e) => /* @__PURE__ */ p("div", {
						className: "kt-attach-row",
						children: [
							/* @__PURE__ */ p("label", { children: [e.label, /* @__PURE__ */ f("input", {
								type: "file",
								multiple: !0,
								accept: e.accept,
								"aria-label": `Upload ${e.label}`,
								onChange: (t) => {
									A(e.kind, t.target.files), t.target.value = "";
								}
							})] }),
							/* @__PURE__ */ f("span", {
								className: "kt-dim",
								children: e.hint
							}),
							C.map((t, n) => t.kind === e.kind && /* @__PURE__ */ p("span", {
								className: "kt-chip",
								children: [t.file.name, /* @__PURE__ */ f("button", {
									type: "button",
									"aria-label": `Remove ${t.file.name}`,
									onClick: () => w((e) => e.filter((e, t) => t !== n)),
									children: "×"
								})]
							}, n))
						]
					}, e.kind)),
					/* @__PURE__ */ p("label", {
						className: "kt-attach-links",
						children: ["Links (one per line)", /* @__PURE__ */ f("textarea", {
							rows: 2,
							value: T,
							onChange: (e) => E(e.target.value),
							placeholder: "https://…"
						})]
					})
				]
			}),
			n && /* @__PURE__ */ f(hn, {
				pick: m,
				phases: a,
				experts: o
			}),
			/* @__PURE__ */ p("div", {
				className: "kt-start-actions",
				children: [/* @__PURE__ */ f("button", {
					type: "submit",
					className: "kt-btn is-primary",
					disabled: g || !l.trim(),
					children: g ? "Handing to the team…" : "Hand to the team"
				}), t && /* @__PURE__ */ f("button", {
					type: "button",
					className: "kt-btn",
					onClick: t,
					children: "Cancel"
				})]
			}),
			y && /* @__PURE__ */ f("p", {
				className: "kt-error",
				role: "alert",
				children: y
			})
		]
	});
}
function vn({ run: e, onConfirm: t, onCancel: n }) {
	let [r, i] = s(!1), [a, o] = s(""), c = e.roles.filter((e) => A.has(e.status) || e.status === "queued").length;
	return /* @__PURE__ */ p("div", {
		className: "kt-confirm",
		role: "alertdialog",
		"aria-labelledby": "kt-stop-title",
		"aria-describedby": "kt-stop-desc",
		children: [
			/* @__PURE__ */ p("strong", {
				id: "kt-stop-title",
				children: [
					"Stop \"",
					e.title,
					"\"?"
				]
			}),
			/* @__PURE__ */ f("span", {
				id: "kt-stop-desc",
				children: c ? `The ${c} running and queued ${c === 1 ? "agent" : "agents"} will be stopped, and roles that have not started will not be sent out.` : "Roles that have not started will not be sent out."
			}),
			/* @__PURE__ */ p("span", {
				className: "kt-confirm-actions",
				children: [/* @__PURE__ */ f("button", {
					type: "button",
					className: "kt-btn is-danger is-solid",
					onClick: async () => {
						i(!0), o("");
						try {
							await t();
						} catch (e) {
							o(Q(e)), i(!1);
						}
					},
					disabled: r,
					children: r ? "Stopping…" : "Confirm stop"
				}), /* @__PURE__ */ f("button", {
					type: "button",
					className: "kt-btn",
					onClick: n,
					autoFocus: !0,
					children: "Cancel"
				})]
			}),
			a && /* @__PURE__ */ f("p", {
				className: "kt-error",
				role: "alert",
				children: a
			})
		]
	});
}
function yn(e) {
	let t = (e.recommend || "").split(/[\s,，、/]+/).filter(Boolean);
	return e.options.map((e) => e.key).filter((e) => t.includes(e));
}
var bn = (e) => {
	if (e.multi) {
		let t = yn(e);
		return {
			choice: "",
			text: "",
			picks: t.length ? t : []
		};
	}
	return {
		choice: e.recommend || e.options[0]?.key || "",
		text: "",
		picks: []
	};
};
function xn(e, t) {
	return Object.fromEntries(e.map((e) => {
		let n = t[e.id] ?? bn(e);
		return [e.id, e.multi ? e.options.map((e) => e.key).filter((e) => n.picks.includes(e)) : {
			choice: n.choice,
			text: n.text
		}];
	}));
}
var Sn = (e) => e.label || `${e.key} ${e.text.slice(0, 8)}`.trim(), Cn = /* @__PURE__ */ new Map();
function wn({ draftKey: e, label: t, who: n = "", tip: r = "", decision: a, preset: o, split: c, skips: l, report: u, onReport: d, overrule: h = !1, questions: g = [], talk: _ = [], outputs: y = [], example: b = "", onConfirm: x, onCancel: S }) {
	let C = e ? Cn.get(e) : void 0, w = !!C && g.every((e) => C.answers[e.id]) && Object.keys(C.answers).length === g.length, [T, E] = s(() => w ? C.note : ""), [D, O] = s(() => w ? C.answers : Object.fromEntries(g.map((e) => [e.id, bn(e)])));
	i(() => {
		e && Cn.set(e, {
			note: T,
			answers: D
		});
	}, [
		e,
		T,
		D
	]);
	let [k, A] = s(!1), [j, M] = s(""), N = a === "approve", P = a === "discuss", F = N ? g.find((e) => e.multi && e.branch) : void 0, I = F ? D[F.id]?.picks.length ?? 0 : 0, L = N && g.length > 0, R = (e, t) => O((n) => ({
		...n,
		[e]: {
			...n[e],
			...t
		}
	})), z = (e, t) => O((n) => {
		let r = n[e]?.picks ?? [];
		return {
			...n,
			[e]: {
				...n[e],
				picks: r.includes(t) ? r.filter((e) => e !== t) : [...r, t]
			}
		};
	}), B = async () => {
		if (h && N && !T.trim()) {
			M("The review still says Needs changes: overruling it requires a reason");
			return;
		}
		if (P && !T.trim()) {
			M("Write what you want to ask or discuss");
			return;
		}
		if (!N && !P && !h && !T.trim()) {
			M("Say what to change");
			return;
		}
		let t = L ? g.find((e) => e.multi && !D[e.id]?.picks.length) : void 0;
		if (t) {
			M(`Decision ${t.id}: pick at least one`);
			return;
		}
		let n = L ? g.find((e) => !e.multi && D[e.id]?.choice === "other" && !D[e.id].text.trim()) : void 0;
		if (n) {
			M(`Decision ${n.id}: you chose "Other"; write your decision`);
			return;
		}
		A(!0), M("");
		try {
			await (L ? x(T.trim(), xn(g, D)) : x(T.trim())), e && Cn.delete(e);
		} catch (e) {
			M(Q(e)), A(!1);
		}
	}, ee = P ? `Discuss ${t}` : h ? N ? `Approve ${t} anyway` : `Send back ${t} for another round` : N ? `Approve ${t}` : `Send back ${t}`, te = P ? `Write what you want to ask or discuss. ${n || "It"} will answer and, if needed, change its own documents; the gate stays open until you approve or send back.` : h ? N ? "The review still says Needs changes and the rounds for sending back are used up. Approving overrules the review and lets the work through: give your reason; it is recorded on the sign-off sheet and the later roles carry on." : "One more round following the review: if you do not say who to send it back to, it goes back to the members the review named; your comment goes to them as well, and where it conflicts with the review, yours wins. After the changes the review looks again, then it comes back here." : u === void 0 ? N ? L ? g.some((e) => e.multi) ? "After approval, the orchestrator starts the next phase according to this division of work. Answer each item below by its type (pick one for a single-choice question, tick several for a multi-choice one; the default is its recommendation); your decisions and comment go to every agent after it." : "After approval, the orchestrator starts the next phase according to this division of work. Pick one answer for each item below (the default is its recommendation); your decisions and comment go to every agent after it." : "After approval, the orchestrator starts the next phase according to this division of work. You can write a comment here; it goes to every agent after it (optional)." : "Write what to change; it will rewrite following your comment, then hand it back to you for approval." : N ? "After approval, the later roles start. Your comment is recorded on the sign-off sheet." : `Say who to send it back to and what to change ("Send back: ${b || "role name"}"). After the changes the review looks again, then it comes back here.`;
	return /* @__PURE__ */ p("div", {
		className: `kt-confirm kt-gate-dialog${N ? " is-approve" : ""}${P ? " is-discuss" : ""}`,
		role: "dialog",
		"aria-labelledby": "kt-gate-title",
		"data-testid": "kt-gate-dialog",
		children: [
			/* @__PURE__ */ f("strong", {
				id: "kt-gate-title",
				children: ee
			}),
			/* @__PURE__ */ f("span", { children: te }),
			r && !P && /* @__PURE__ */ f("p", {
				className: "kt-gate-tip kt-dim",
				"data-testid": "kt-gate-tip",
				children: r
			}),
			y.length > 0 && /* @__PURE__ */ p("p", {
				className: "kt-gate-docs",
				"data-testid": "kt-gate-docs",
				children: [/* @__PURE__ */ f("span", {
					className: "kt-dim",
					children: "This phase's outputs:"
				}), y.map((e) => /* @__PURE__ */ p("button", {
					type: "button",
					className: "kt-chip-link",
					onClick: e.onOpen,
					children: [
						/* @__PURE__ */ f(Z, {
							role: e.icon || e.key,
							size: 13
						}),
						" ",
						e.title,
						" ↗"
					]
				}, e.key))]
			}),
			L && /* @__PURE__ */ f("div", {
				className: "kt-gate-questions",
				"data-testid": "kt-gate-questions",
				children: g.map((e) => {
					let t = D[e.id] ?? bn(e);
					if (e.multi) return /* @__PURE__ */ f(Tn, {
						q: e,
						picks: t.picks,
						onToggle: (t) => z(e.id, t)
					}, e.id);
					let n = !!e.recommend && t.choice !== e.recommend;
					return /* @__PURE__ */ p("fieldset", {
						className: "kt-gate-q",
						"aria-label": `Decision ${e.id}`,
						children: [
							/* @__PURE__ */ p("legend", { children: [
								/* @__PURE__ */ p("b", { children: ["Decision ", e.id] }),
								" ",
								e.q
							] }),
							e.options.map((n) => /* @__PURE__ */ p("label", {
								className: t.choice === n.key ? "is-picked" : void 0,
								children: [/* @__PURE__ */ f("input", {
									type: "radio",
									name: `q-${e.id}`,
									checked: t.choice === n.key,
									onChange: () => R(e.id, { choice: n.key })
								}), /* @__PURE__ */ p("span", { children: [
									n.sample && /* @__PURE__ */ f("img", {
										className: "kt-gate-thumb",
										src: v.sample(n.sample, "poster"),
										alt: `Sample: ${n.label || n.text}`,
										loading: "lazy"
									}),
									n.key,
									". ",
									n.text,
									n.key === e.recommend && /* @__PURE__ */ f("em", {
										className: "kt-gate-rec",
										children: "Recommended"
									})
								] })]
							}, n.key)),
							/* @__PURE__ */ p("label", {
								className: t.choice === "other" ? "is-picked" : void 0,
								children: [
									/* @__PURE__ */ f("input", {
										type: "radio",
										name: `q-${e.id}`,
										checked: t.choice === "other",
										onChange: () => R(e.id, { choice: "other" })
									}),
									/* @__PURE__ */ f("span", { children: "Other" }),
									t.choice === "other" && /* @__PURE__ */ f("input", {
										className: "kt-gate-other",
										"aria-label": `Decision ${e.id}, other answer`,
										value: t.text,
										maxLength: 300,
										onChange: (t) => R(e.id, { text: t.target.value }),
										placeholder: "Write your decision"
									})
								]
							}),
							(e.why || n) && /* @__PURE__ */ p("span", {
								className: "kt-dim",
								children: [e.why && `Reason for the recommendation: ${e.why}`, n && /* @__PURE__ */ p("b", {
									className: "kt-gate-differs",
									children: [
										e.why ? "; " : "",
										"differs from the recommendation (",
										e.recommend,
										")"
									]
								})]
							})
						]
					}, e.id);
				})
			}),
			_.length > 0 && /* @__PURE__ */ f("ol", {
				className: "kt-gate-talk",
				"aria-label": "Discussion record",
				"data-testid": "kt-gate-talk",
				children: _.map((e, t) => /* @__PURE__ */ p("li", {
					className: e.who === "person" ? "is-person" : "is-agent",
					children: [/* @__PURE__ */ f("b", { children: e.who === "person" ? "You" : n || "It" }), /* @__PURE__ */ p("div", {
						className: "kt-gate-talk-text",
						children: [e.who === "agent" ? /* @__PURE__ */ f(m, { content: e.text }) : e.text, e.changed ? /* @__PURE__ */ f("em", {
							className: "kt-dim",
							children: "(changed the document)"
						}) : null]
					})]
				}, t))
			}),
			u !== void 0 && !P && /* @__PURE__ */ p("div", {
				className: "kt-gate-report",
				children: [
					/* @__PURE__ */ f("b", { children: h ? "The review still says Needs changes: " : "Review verdict: " }),
					u || "(no verdict)",
					d && /* @__PURE__ */ f("button", {
						type: "button",
						className: "kt-btn",
						onClick: d,
						children: "See the full review report"
					})
				]
			}),
			c && c.length > 0 && !P && /* @__PURE__ */ f("ul", {
				className: "kt-gate-split",
				"aria-label": "Division of work proposal",
				children: c.map((e) => /* @__PURE__ */ p("li", { children: [
					/* @__PURE__ */ f(Z, {
						role: e.icon || e.key,
						size: 14
					}),
					" ",
					/* @__PURE__ */ f("b", { children: e.title }),
					" ",
					e.assignment
				] }, e.key))
			}),
			l && l.length > 0 && !P && /* @__PURE__ */ p("ul", {
				className: "kt-gate-split is-out",
				"aria-label": "Members left out this run",
				"data-testid": "kt-gate-skips",
				children: [l.map((e) => /* @__PURE__ */ p("li", { children: [
					/* @__PURE__ */ f(Z, {
						role: e.key,
						size: 14
					}),
					" ",
					/* @__PURE__ */ f("b", { children: e.title }),
					" left out this run: ",
					e.why
				] }, e.key)), /* @__PURE__ */ f("li", {
					className: "kt-dim",
					children: "After approval they sit this run out and the checks that belong to them are not run; to keep them, send it back and say whom you want."
				})]
			}),
			/* @__PURE__ */ f("textarea", {
				className: "kt-gate-note",
				rows: 3,
				value: T,
				onChange: (e) => E(e.target.value),
				placeholder: P ? "For example: why is B recommended for question 2? What would changing it to A affect?" : h && N ? "For example: I accept the risk, because…" : N ? "For example: add one more requirement" : "For example: replace the numbers in unit 4 with sourced ones",
				autoFocus: !0,
				"aria-label": P ? "Discussion" : "Comment"
			}),
			/* @__PURE__ */ p("span", {
				className: "kt-confirm-actions",
				children: [
					o && T !== o && !P && /* @__PURE__ */ f("button", {
						type: "button",
						className: "kt-btn",
						onClick: () => E(o),
						title: o,
						children: "Fill in the preset comment"
					}),
					/* @__PURE__ */ f("button", {
						type: "button",
						className: `kt-btn is-solid${N || P ? " is-primary" : " is-danger"}`,
						onClick: B,
						disabled: k,
						children: k ? "Submitting…" : P ? "Send" : h && N ? "Confirm overrule and approve" : N ? `Confirm approval${I ? ` (make ${I} ${I === 1 ? "film" : "films"})` : ""}` : "Confirm send back"
					}),
					/* @__PURE__ */ f("button", {
						type: "button",
						className: "kt-btn",
						onClick: S,
						children: "Cancel"
					})
				]
			}),
			j && /* @__PURE__ */ f("p", {
				className: "kt-error",
				role: "alert",
				children: j
			})
		]
	});
}
function Tn({ q: e, picks: t, onToggle: n }) {
	let r = yn(e), i = e.options.filter((e) => t.includes(e.key)), a = r.length > 0 && (i.length !== r.length || i.some((e) => !r.includes(e.key)));
	return /* @__PURE__ */ p("fieldset", {
		className: `kt-gate-q is-multi${e.branch ? " is-branch" : ""}`,
		"aria-label": `Decision ${e.id}`,
		children: [
			/* @__PURE__ */ p("legend", { children: [
				/* @__PURE__ */ p("b", { children: ["Decision ", e.id] }),
				" ",
				e.q,
				" ",
				/* @__PURE__ */ f("em", {
					className: "kt-dim",
					children: "(pick several)"
				})
			] }),
			e.branch && /* @__PURE__ */ f("span", {
				className: "kt-gate-branch-hint",
				children: "Tick several directions to open that many branches, made in parallel up to the animatic and then compared; tick one and the run goes on as usual"
			}),
			e.options.map((i) => /* @__PURE__ */ p("label", {
				className: t.includes(i.key) ? "is-picked" : void 0,
				children: [/* @__PURE__ */ f("input", {
					type: "checkbox",
					name: `q-${e.id}`,
					checked: t.includes(i.key),
					onChange: () => n(i.key)
				}), /* @__PURE__ */ p("span", { children: [
					i.key,
					". ",
					i.text,
					r.includes(i.key) && /* @__PURE__ */ f("em", {
						className: "kt-gate-rec",
						children: "Recommended"
					}),
					e.branch && /* @__PURE__ */ p("span", {
						className: "kt-tag kt-gate-chip-label",
						title: "When two or more are ticked, this branch has this name",
						children: ["Branch ", Sn(i)]
					}),
					i.form && /* @__PURE__ */ p("span", {
						className: "kt-tag kt-gate-chip-form",
						title: "The form written in this branch's project.json",
						children: ["Form ", i.form]
					})
				] })]
			}, i.key)),
			/* @__PURE__ */ p("span", {
				className: "kt-dim",
				"data-testid": "kt-gate-picks",
				children: [
					i.length === 0 ? "None ticked yet" : e.branch && i.length > 1 ? `${i.length} ticked: after approval it splits into ${i.length} branches (${i.map((e) => `Branch ${Sn(e)}`).join(", ")})` : `Ticked ${i.map((e) => e.key).join(", ")}`,
					e.why && `; reason for the recommendation: ${e.why}`,
					a && /* @__PURE__ */ p("b", {
						className: "kt-gate-differs",
						children: [
							"; differs from the recommendation (",
							r.join(", "),
							")"
						]
					})
				]
			})
		]
	});
}
function En({ onStart: e, preview: t, styles: n }) {
	return /* @__PURE__ */ p("section", {
		className: "kt-empty is-plain",
		"data-testid": "kt-empty",
		"aria-label": "No runs yet",
		children: [/* @__PURE__ */ f("p", {
			className: "kt-empty-line",
			children: "No runs yet. Write a requirement and hand it to the team."
		}), /* @__PURE__ */ f(_n, {
			onStart: e,
			preview: t,
			styles: n
		})]
	});
}
var Dn = {
	busy: {
		label: "Working",
		hint: "Its agent is working"
	},
	used: {
		label: "Called",
		hint: "The orchestrator has already given it work"
	},
	team: {
		label: "Standing by",
		hint: "This team has tasks for it; its turn has not come yet"
	},
	none: {
		label: "Sitting out",
		hint: "None of its roles take part this run"
	},
	absent: {
		label: "Not added",
		hint: "This team needs it, but Crew's Agents page does not have this member yet: add it from its template on the Agents page (until then the template of the same name stands in)"
	}
};
function On({ run: e }) {
	let t = e.experts ?? [];
	if (!t.length) return null;
	let n = e.crew_members ? new Set(e.crew_members) : null, r = (t) => e.roles.filter((e) => e.status !== "skipped" && K(e).includes(t)), i = (e.crew_members ?? []).filter((n) => !t.some((e) => e.key === n) && !e.roles.some((e) => e.member === n)), a = t.filter((e) => r(e.key).length > 0).length;
	return /* @__PURE__ */ p("section", {
		className: "kt-experts",
		"aria-label": "This team's experts",
		"data-testid": "kt-experts",
		children: [/* @__PURE__ */ p("span", {
			className: "kt-experts-title",
			children: [
				"This team's ",
				t.length,
				" ",
				t.length === 1 ? "expert" : "experts",
				" · ",
				a,
				" in use this run"
			]
		}), /* @__PURE__ */ p("ul", {
			className: "kt-experts-list",
			children: [t.map((e) => {
				let t = r(e.key), i = n !== null && t.some((e) => e.member && !n.has(e.member)), a = t.length ? t.some((e) => A.has(e.status) || e.status === "queued") ? "busy" : t.some((e) => e.status !== "waiting") ? "used" : i ? "absent" : "team" : "none", o = t.map((e) => e.title).join(", "), s = a === "none" ? "None of its roles take part this run" : Dn[a].hint;
				return /* @__PURE__ */ p("li", {
					className: `kt-expert is-${a}`,
					"data-state": a,
					title: `${e.name} (${e.key}): ${s}${o ? `; this run: ${o}` : ""}`,
					children: [/* @__PURE__ */ p("b", { children: [e.name, t.length > 1 ? ` ×${t.length}` : ""] }), /* @__PURE__ */ f("small", { children: Dn[a].label })]
				}, e.key);
			}), i.length > 0 && /* @__PURE__ */ p("li", {
				className: "kt-expert is-none is-custom is-joined",
				"data-state": "joined",
				title: `${i.join(", ")}: on Crew's Agents page, but this team has no task for ${i.length === 1 ? "it" : "them"}`,
				children: [/* @__PURE__ */ p("b", { children: [
					"+",
					i.length,
					" more ",
					i.length === 1 ? "member" : "members"
				] }), /* @__PURE__ */ f("small", { children: "Added, not used here" })]
			})]
		})]
	});
}
//#endregion
//#region src/board/Lanes.tsx
function kn(e) {
	let t = e.filter((e) => e.status !== "skipped"), n = new Map(t.filter((e) => e.status === "expanded").map((e) => [e.key, []]));
	for (let e of t) e.template && n.has(e.template) && n.get(e.template).push(e);
	let r = [];
	for (let e of t) {
		if (e.template && n.has(e.template)) continue;
		let t = n.get(e.key);
		if (t) {
			let n = e.instances ?? [];
			t.sort((e, t) => (n.indexOf(e.key) + 1 || 1e6) - (n.indexOf(t.key) + 1 || 1e6)), r.push({
				kind: "group",
				template: e,
				instances: t
			});
		} else r.push({
			kind: "lane",
			lane: e
		});
	}
	return r;
}
function An({ run: e, focus: t, follow: n, bumps: r, onRole: i, reducedMotion: a, onOutputs: o, onRetry: s, phase: c = null }) {
	let l = e.roles.filter((e) => e.status === "skipped"), u = (l) => /* @__PURE__ */ f(Fn, {
		lane: l,
		run: e,
		focused: t === l.key,
		dim: t ? t !== l.key : !!c && l.phase !== c,
		followed: n === l.key,
		bump: r[l.key] ?? 0,
		onRole: i,
		reducedMotion: a,
		onOutputs: o,
		onRetry: s
	}, l.key);
	return /* @__PURE__ */ p("section", {
		className: "kt-lanes",
		"aria-label": "Role lanes",
		"data-testid": "kt-lanes",
		children: [
			/* @__PURE__ */ f(Nn, { run: e }),
			kn(e.roles).map((e) => e.kind === "lane" ? u(e.lane) : /* @__PURE__ */ p("div", {
				className: `kt-lane-group${e.template.inherited ? " is-inherited" : ""}`,
				role: "group",
				"aria-label": `${b(e.template.title)} ×${e.instances.length}`,
				"data-testid": "kt-lane-group",
				"data-role": e.template.key,
				children: [/* @__PURE__ */ p("div", {
					className: "kt-lane-group-head",
					children: [
						/* @__PURE__ */ f("button", {
							type: "button",
							className: "kt-avatar is-small",
							onClick: () => i(e.template.key),
							"aria-label": `Show only ${b(e.template.title)}`,
							title: "Show only this node",
							children: /* @__PURE__ */ f(Z, {
								role: e.template.icon || e.template.key,
								size: 16
							})
						}),
						/* @__PURE__ */ p("b", { children: [
							b(e.template.title),
							" ×",
							e.instances.length
						] }),
						/* @__PURE__ */ p("span", {
							className: `kt-pill tone-${T(e.template).tone}`,
							title: T(e.template).hint,
							children: [/* @__PURE__ */ f("i", {
								"aria-hidden": "true",
								children: T(e.template).icon
							}), T(e.template).label]
						}),
						e.template.inherited && /* @__PURE__ */ f("span", {
							className: "kt-tag",
							title: "Done before the branch; carried over from the original run",
							children: "Inherited"
						}),
						/* @__PURE__ */ p("span", {
							className: "kt-dim",
							children: [e.template.summary || `Split into ${e.instances.length} ${e.instances.length === 1 ? "path" : "paths"} by the list upstream wrote`, e.instances.length ? ` · ${e.instances.filter(O).length}/${e.instances.length} done` : ""]
						})
					]
				}), e.instances.map(u)]
			}, e.template.key)),
			l.length > 0 && /* @__PURE__ */ p("p", {
				className: "kt-dim kt-lanes-out",
				"data-testid": "kt-lanes-out",
				children: ["Sitting this run out: ", l.map((e) => `${e.title} (${e.summary || "not needed in this project"})`).join(", ")]
			})
		]
	});
}
function jn(e, t, n) {
	let r = t.events.filter((t) => t.role === e.key && (t.kind === "spawned" || t.kind === "done" || t.kind === "failed" || t.kind === "merged")).sort((e, t) => e.at - t.at || e.seq - t.seq), i = [], a = null, o = 0;
	for (let t of r) {
		if (t.kind === "spawned") {
			a !== null && i.push({
				a,
				b: t.at,
				attempt: o,
				live: !1
			}), a = t.at, o++;
			continue;
		}
		a === null && !i.length && e.started_at !== null && (a = e.started_at, o = Math.max(o, 1)), a !== null && (i.push({
			a,
			b: t.at,
			attempt: o,
			live: !1
		}), a = null);
	}
	let s = A.has(e.status) || e.status === "queued";
	return a === null ? s && e.agent && !i.some((t) => t.b >= e.agent.started) && i.push({
		a: e.agent.started,
		b: n,
		attempt: e.attempt,
		live: !0
	}) : i.push({
		a,
		b: s ? n : e.done_at ?? n,
		attempt: o,
		live: s
	}), !i.length && e.started_at !== null && i.push({
		a: e.started_at,
		b: e.done_at ?? (s ? n : e.started_at),
		attempt: 1,
		live: s
	}), i;
}
function Mn(e) {
	let t = X(), n = e.started_at, r = Math.max(n + 1, e.ended_at ?? t);
	return {
		t0: n,
		t1: r,
		pct: (e) => Math.min(100, Math.max(0, (e - n) / (r - n) * 100))
	};
}
function Nn({ run: e }) {
	let { t0: t, t1: n } = Mn(e), r = n - t;
	return /* @__PURE__ */ p("div", {
		className: "kt-lane kt-lane-axis",
		"aria-hidden": "true",
		children: [/* @__PURE__ */ f("div", {
			className: "kt-axis-title",
			children: "Timeline (from the start of the run)"
		}), /* @__PURE__ */ f("div", {
			className: "kt-axis",
			children: [
				0,
				.25,
				.5,
				.75,
				1
			].map((e) => /* @__PURE__ */ f("span", {
				className: "kt-axis-tick",
				style: { left: `${e * 100}%` },
				children: P(e * r)
			}, e))
		})]
	});
}
function Pn({ lane: e, run: t }) {
	let n = X(), { pct: r } = Mn(t), i = jn(e, t, n), a = [
		...e.commits.map((e) => ({
			at: e.at,
			kind: "commit",
			title: `Commit ${e.sha}: ${e.subject}`
		})),
		...t.merges.filter((t) => t.role === e.key).map((e) => ({
			at: e.at,
			kind: e.status === "conflict" ? "conflict" : "merged",
			title: e.status === "conflict" ? `Merge conflict: ${e.note ?? ""}` : `Merged into the run branch ${e.sha}`
		})),
		...t.events.filter((t) => t.kind === "bounce" && (t.to === e.key || t.role === e.key) || t.kind === "violation" && t.role === e.key).map((e) => ({
			at: e.at,
			kind: e.kind,
			title: e.text
		}))
	];
	return /* @__PURE__ */ p("div", {
		className: "kt-track",
		role: "img",
		"aria-label": `${e.title} timeline: ${i.length ? i.map((e) => `round ${e.attempt} ${P(e.a - t.started_at)}–${e.live ? "now" : P(e.b - t.started_at)}`).join(", ") : "not started"}`,
		children: [
			/* @__PURE__ */ f("div", { className: "kt-track-line" }),
			i.map((e, n) => /* @__PURE__ */ f("span", {
				className: `kt-track-span${e.live ? " is-live" : ""}${e.attempt > 1 ? " is-fix" : ""}`,
				style: {
					left: `${r(e.a)}%`,
					width: `${Math.max(.6, r(e.b) - r(e.a))}%`
				},
				title: `Round ${e.attempt}: ${P(e.a - t.started_at)}–${e.live ? "now" : P(e.b - t.started_at)}`
			}, n)),
			a.map((e, t) => /* @__PURE__ */ f("span", {
				className: `kt-track-mark is-${e.kind}`,
				style: { left: `${r(e.at)}%` },
				title: e.title
			}, `m${t}`))
		]
	});
}
function Fn({ lane: e, run: t, focused: n, dim: r, followed: a, bump: s, onRole: c, reducedMotion: l, onOutputs: u, onRetry: d }) {
	let m = o(null);
	i(() => {
		a && m.current?.scrollIntoView?.({
			block: "nearest",
			behavior: l ? "auto" : "smooth"
		});
	}, [a, l]);
	let h = T(e), g = e.status === "waiting";
	return /* @__PURE__ */ p("article", {
		ref: m,
		className: `kt-lane is-${e.status} tone-${h.tone}${n ? " is-focus" : ""}${r ? " is-dim" : ""}${a ? " is-followed" : ""}${g ? " is-compact" : ""}${e.inherited ? " is-inherited" : ""}${e.template ? " is-instance" : ""}`,
		"data-testid": "kt-lane",
		"data-role": e.key,
		"data-status": e.status,
		"data-inherited": e.inherited ? "true" : void 0,
		"aria-label": `${e.title}: ${h.label}${e.inherited ? " (inherited)" : ""}`,
		children: [
			s > 0 && /* @__PURE__ */ f("span", {
				className: "kt-lane-bump",
				"aria-hidden": "true"
			}, s),
			/* @__PURE__ */ f(In, {
				lane: e,
				focused: n,
				onRole: c,
				onOutputs: u
			}),
			/* @__PURE__ */ p("div", {
				className: "kt-lane-live",
				children: [/* @__PURE__ */ f(Bn, {
					lane: e,
					run: t,
					onRole: c,
					onRetry: d
				}), !g && /* @__PURE__ */ f(Vn, {
					lane: e,
					reducedMotion: l
				})]
			}),
			/* @__PURE__ */ f("div", {
				className: "kt-lane-work",
				children: !g && /* @__PURE__ */ f(Un, {
					lane: e,
					run: t,
					followed: a,
					onOutputs: u
				})
			}),
			/* @__PURE__ */ f(Pn, {
				lane: e,
				run: t
			})
		]
	});
}
function In({ lane: e, focused: t, onRole: n, onOutputs: r }) {
	let i = T(e), a = e.agent, o = A.has(e.status) || e.status === "queued", s = e.credits ?? a?.credits ?? null, c = y(e);
	return /* @__PURE__ */ p("div", {
		className: "kt-lane-id",
		children: [
			/* @__PURE__ */ f("button", {
				type: "button",
				className: "kt-avatar",
				onClick: () => n(e.key),
				"aria-pressed": t,
				"aria-label": t ? `Stop showing only ${e.title}` : `Show only ${e.title}`,
				title: t ? "Click again to show all" : "Show only this role",
				children: /* @__PURE__ */ f(Z, {
					role: e.icon || e.key,
					size: 20
				})
			}),
			/* @__PURE__ */ p("div", {
				className: "kt-lane-who",
				children: [
					/* @__PURE__ */ p("div", {
						className: "kt-lane-name",
						children: [
							/* @__PURE__ */ f("span", { children: e.title }),
							e.attempt > 1 && /* @__PURE__ */ p("span", {
								className: "kt-badge tone-fix",
								children: ["Round ", e.attempt]
							}),
							c && /* @__PURE__ */ f("span", {
								className: "kt-tag kt-lane-kind",
								title: "Tool node: the app runs a command in the run's working folder; no agent, no credits",
								children: "Tool"
							}),
							e.inherited && /* @__PURE__ */ f("span", {
								className: "kt-tag kt-lane-kind",
								title: "Done before the branch and carried over from the original run: its rounds, time and credits are recorded on the original run",
								children: "Inherited"
							})
						]
					}),
					e.doing && /* @__PURE__ */ f("div", {
						className: `kt-lane-doing${e.doing === e.assignment ? "" : " is-sent-back"}`,
						children: e.doing
					}),
					/* @__PURE__ */ p("div", {
						className: "kt-lane-tag",
						children: [/* @__PURE__ */ p("span", {
							className: `kt-pill tone-${i.tone}`,
							title: i.hint,
							children: [/* @__PURE__ */ f("i", {
								"aria-hidden": "true",
								children: i.icon
							}), i.label]
						}), e.model && /* @__PURE__ */ f("span", {
							className: "kt-lane-model kt-mono",
							title: `Model ${e.model}`,
							children: e.model
						})]
					})
				]
			}),
			e.status !== "waiting" && /* @__PURE__ */ p("p", {
				className: "kt-lane-stats",
				children: [
					/* @__PURE__ */ p("span", {
						title: o ? "How long this round has been running" : "The time it spent working itself",
						children: [
							"⏱ ",
							/* @__PURE__ */ f("b", { children: o && a ? /* @__PURE__ */ f(Ln, { base: a.elapsed_s }) : P(e.active_s) }),
							o && a ? e.active_s > a.elapsed_s + 1 ? ` this round · total ${P(e.active_s)}` : " this round" : " time"
						]
					}),
					a && /* @__PURE__ */ p("span", { children: [
						/* @__PURE__ */ f("b", { children: a.turns }),
						" turns · ",
						/* @__PURE__ */ f("b", { children: a.tool_count }),
						" tool calls"
					] }),
					!c && (s !== null || o) && /* @__PURE__ */ p("span", { children: [
						/* @__PURE__ */ f("b", { children: B(s) }),
						" credits",
						o ? s === null ? " (this round not yet counted)" : " + this round not yet counted" : ""
					] })
				]
			}),
			e.status !== "waiting" && r && /* @__PURE__ */ p("button", {
				type: "button",
				className: "kt-out-btn",
				onClick: () => r(e.key),
				title: `What ${e.title} handed in: files, replies, tasks, every tool call`,
				children: [c ? "View outputs and log" : e.writable.length ? "View outputs" : "View review report", " ›"]
			})
		]
	});
}
function Ln({ base: e }) {
	let t = ot();
	return /* @__PURE__ */ f(d, { children: P(e + t) });
}
function Rn({ at: e }) {
	let t = X();
	return e ? /* @__PURE__ */ f(d, { children: I(t - e).replace(" ago", " idle") }) : null;
}
function zn({ at: e }) {
	let t = X();
	return e ? /* @__PURE__ */ f("time", { children: I(t - e) }) : null;
}
function Bn({ lane: e, run: t, onRole: n, onRetry: r }) {
	let i = e.agent;
	switch (e.status) {
		case "waiting": {
			if (e.awaiting_member) return /* @__PURE__ */ p("div", {
				className: "kt-situation tone-warn",
				children: [/* @__PURE__ */ p("strong", { children: [
					"⏸ Not started: Kiro Crew's Agents page has no member ",
					e.awaiting_member,
					" yet"
				] }), /* @__PURE__ */ f("span", {
					className: "kt-deps",
					children: "Add it under Agents → Add team member (pick the template of the same name); once added, it starts automatically"
				})]
			});
			let r = ee(e, t.roles);
			return /* @__PURE__ */ p("div", {
				className: "kt-situation tone-idle",
				children: [/* @__PURE__ */ f("strong", { children: te(e, t.roles) }), r.length > 0 && /* @__PURE__ */ f("span", {
					className: "kt-deps",
					children: r.map((e) => /* @__PURE__ */ p("button", {
						type: "button",
						className: `kt-chip-role tone-${T(e).tone}`,
						onClick: () => n(e.key),
						title: `Show only ${e.title}`,
						children: [
							/* @__PURE__ */ f(Z, {
								role: e.icon || e.key,
								size: 13
							}),
							" ",
							e.title,
							" · ",
							T(e).label
						]
					}, e.key))
				})]
			});
		}
		case "queued": return /* @__PURE__ */ p("div", {
			className: "kt-situation tone-queue",
			children: [/* @__PURE__ */ f("strong", { children: "⏸ Queued:" }), i?.queued_reason ?? "KiroCrew has not started it yet"]
		});
		case "stalled": return /* @__PURE__ */ p("div", {
			className: "kt-situation tone-warn",
			children: [
				/* @__PURE__ */ f("strong", { children: "⚠ Stuck:" }),
				"KiroCrew marked it as stuck",
				i?.last_activity ? /* @__PURE__ */ p(d, { children: [", ", /* @__PURE__ */ f(Rn, { at: i.last_activity })] }) : null,
				i?.last_tool ? `; last in ${i.last_tool}` : ""
			]
		});
		case "awaiting_approval": return /* @__PURE__ */ p("div", {
			className: "kt-situation tone-approve",
			children: [
				/* @__PURE__ */ f("strong", { children: "✋ Awaiting your approval:" }),
				i?.last_tool ?? "A tool call",
				" (handle it in KiroCrew's approvals)"
			]
		});
		case "failed": return /* @__PURE__ */ p("div", {
			className: "kt-situation tone-bad",
			children: [
				/* @__PURE__ */ f("strong", { children: "✕ Failed:" }),
				i?.error ?? "No explanation given",
				r && /* @__PURE__ */ f("button", {
					type: "button",
					className: "kt-btn is-small is-danger kt-retry-btn",
					onClick: () => r(e.key),
					title: "Give it another round: if it was not merged, it starts over; if it failed after merging, it carries on fixing",
					children: "↻ Retry"
				})
			]
		});
		case "done": return e.writable.length ? /* @__PURE__ */ p("div", {
			className: "kt-situation tone-done",
			children: [/* @__PURE__ */ f("strong", { children: "✓ Done, waiting to be merged into the run branch" }), e.summary ? /* @__PURE__ */ f("span", {
				className: "kt-summary",
				children: e.summary
			}) : null]
		}) : /* @__PURE__ */ p("div", {
			className: "kt-situation tone-ok",
			children: [/* @__PURE__ */ f("strong", { children: "✔ Done" }), /* @__PURE__ */ f("span", {
				className: "kt-summary",
				children: e.summary ?? "Read-only role; changes no files"
			})]
		});
		case "merged": return /* @__PURE__ */ p("div", {
			className: "kt-situation tone-ok",
			children: [/* @__PURE__ */ f("strong", { children: "✔ Delivered" }), /* @__PURE__ */ f("span", {
				className: "kt-summary",
				children: e.summary ?? "Branch merged into the run branch"
			})]
		});
		default: return null;
	}
}
function Vn({ lane: e, reducedMotion: t }) {
	let n = e.agent, r = A.has(e.status), i = j.has(e.status), a = ct(r ? n?.text_tail ?? null : null, t);
	return /* @__PURE__ */ p(d, { children: [
		e.violations.map((e) => /* @__PURE__ */ p("div", {
			className: "kt-violation",
			role: "alert",
			children: [
				"🚫 Changed ",
				/* @__PURE__ */ f("code", { children: e }),
				", which is not its to change"
			]
		}, e)),
		r && n?.last_tool && /* @__PURE__ */ p("div", {
			className: `kt-ticker${i ? " is-working" : ""}`,
			title: "Most recent tool call",
			children: [
				/* @__PURE__ */ f("span", {
					className: "kt-ticker-arrow",
					"aria-hidden": "true",
					children: "▸"
				}),
				/* @__PURE__ */ f("span", {
					className: "kt-ticker-text kt-mono",
					children: n.last_tool
				}, n.last_tool),
				i && /* @__PURE__ */ f("span", {
					className: "kt-caret",
					"aria-hidden": "true"
				})
			]
		}),
		r && a.shown && /* @__PURE__ */ f("p", {
			className: `kt-tail${a.fresh ? " is-fresh" : ""}`,
			title: "What the agent is writing (about the last 300 characters)",
			children: /* @__PURE__ */ p("span", { children: [a.shown, a.typing && /* @__PURE__ */ f("span", {
				className: "kt-caret",
				"aria-hidden": "true"
			})] })
		}),
		r && n && n.recent_tools.length > 0 && /* @__PURE__ */ f("ol", {
			className: "kt-tools",
			"aria-label": "Recent tool calls",
			children: n.recent_tools.map((e, t) => /* @__PURE__ */ p("li", {
				className: t === n.recent_tools.length - 1 ? "is-last" : "",
				title: `${e.tool}${e.detail ? `: ${e.detail}` : ""}`,
				children: [
					/* @__PURE__ */ f("span", {
						"aria-hidden": "true",
						children: U(e.kind, e.tool)
					}),
					/* @__PURE__ */ f("span", {
						className: "kt-mono",
						children: e.detail ? /\s/.test(e.detail) ? e.detail : ie(e.detail) : e.tool
					}),
					/* @__PURE__ */ f(zn, { at: e.at })
				]
			}, `${e.at}-${t}`))
		}),
		!r && e.status !== "merged" && e.status !== "done" && e.summary && /* @__PURE__ */ f("p", {
			className: "kt-summary",
			children: e.summary
		})
	] });
}
function Hn(e) {
	let t = /* @__PURE__ */ new Map();
	for (let n of e) {
		let e = n.ac ?? n.name, r = t.get(e) ?? {
			key: e,
			status: "pass",
			count: 0,
			titles: []
		};
		r.count += 1, r.titles.push(`${n.status === "fail" ? "✗" : n.status === "skip" ? "–" : "✓"} ${n.name}${n.message ? `: ${n.message}` : ""}`), (n.status === "fail" || n.status === "skip" && r.status === "pass") && (r.status = n.status), t.set(e, r);
	}
	return [...t.values()];
}
function Un({ lane: e, run: t, followed: n, onOutputs: r }) {
	let i = e.files.slice().sort((e, t) => t.added + t.removed - (e.added + e.removed)), a = Math.max(1, ...i.map((e) => e.added + e.removed)), o = n ? i : i.slice(0, 5), s = new Set(e.violations), c = new Map(t.tests.cases.map((e) => [e.id, e])), l = Hn(e.owns_tests.map((e) => c.get(e)).filter((e) => !!e)), u = e.commits.slice().reverse();
	return !e.files.length && !u.length && !l.length ? /* @__PURE__ */ f("p", {
		className: "kt-dim kt-nothing",
		children: "No changes yet"
	}) : /* @__PURE__ */ p(d, { children: [
		e.files.length > 0 && /* @__PURE__ */ p("div", {
			className: "kt-files-head",
			children: [
				/* @__PURE__ */ f("span", { children: "Changes" }),
				/* @__PURE__ */ p("span", {
					className: "kt-add",
					children: ["+", e.lines.added]
				}),
				/* @__PURE__ */ p("span", {
					className: "kt-del",
					children: ["−", e.lines.removed]
				}),
				/* @__PURE__ */ p("span", {
					className: "kt-dim",
					children: [
						e.files.length,
						" ",
						e.files.length === 1 ? "file" : "files"
					]
				})
			]
		}),
		/* @__PURE__ */ p("ul", {
			className: "kt-files",
			children: [o.map((t) => /* @__PURE__ */ p("li", {
				className: s.has(t.path) ? "is-violation" : "",
				title: `${t.path}  +${t.added} −${t.removed}${s.has(t.path) ? " (out-of-scope change: not in a folder it may write to)" : ""}`,
				children: [
					/* @__PURE__ */ f("span", {
						className: `kt-file-st is-${t.status}`,
						children: t.status
					}),
					r && t.status !== "D" ? /* @__PURE__ */ f("button", {
						type: "button",
						className: "kt-file-path kt-file-open kt-mono",
						onClick: () => r(e.key, t.path),
						title: `Open ${t.path}`,
						children: t.path
					}) : /* @__PURE__ */ f("span", {
						className: "kt-file-path kt-mono",
						children: t.path
					}),
					/* @__PURE__ */ p("span", {
						className: "kt-file-bar",
						"aria-hidden": "true",
						children: [/* @__PURE__ */ f("i", {
							className: "kt-bar-add",
							style: { width: `${t.added / a * 100}%` }
						}), /* @__PURE__ */ f("i", {
							className: "kt-bar-del",
							style: { width: `${t.removed / a * 100}%` }
						})]
					}),
					/* @__PURE__ */ p("span", {
						className: "kt-file-num kt-mono",
						children: [/* @__PURE__ */ p("span", {
							className: "kt-add",
							children: ["+", t.added]
						}), t.removed > 0 && /* @__PURE__ */ p("span", {
							className: "kt-del",
							children: [" −", t.removed]
						})]
					})
				]
			}, t.path)), e.files.length > o.length && /* @__PURE__ */ p("li", {
				className: "kt-more kt-dim",
				children: [
					e.files.length - o.length,
					" more ",
					e.files.length - o.length === 1 ? "file" : "files"
				]
			})]
		}),
		u.length > 0 && /* @__PURE__ */ f("ul", {
			className: "kt-commits",
			"aria-label": "Commits",
			children: u.slice(0, n ? 8 : 2).map((e) => /* @__PURE__ */ p("li", { children: [/* @__PURE__ */ f("code", { children: e.sha }), /* @__PURE__ */ f("span", { children: e.subject })] }, e.sha))
		}),
		l.length > 0 && /* @__PURE__ */ p("div", {
			className: "kt-owned",
			"aria-label": "The checks it must turn green",
			children: [/* @__PURE__ */ f("span", {
				className: "kt-dim",
				children: "Checks it owns"
			}), l.map((e) => /* @__PURE__ */ p("span", {
				className: `kt-owned-case is-${e.status}`,
				title: e.titles.join("\n"),
				children: [
					e.key,
					" ",
					E(e.status).glyph,
					e.count > 1 && /* @__PURE__ */ p("sub", { children: ["×", e.count] })
				]
			}, e.key))]
		})
	] });
}
var Wn = `
.kt-root {
  --kt-run: #3cc4ff; --kt-fix: #ff9f43; --kt-ok: #3ee08f; --kt-ok-solid: #0b7a4b; --kt-done: #7fe3b8;
  --kt-queue: #9ba6ff; --kt-warn: #ffc53d; --kt-approve: #ff6ec7; --kt-bad: #ff5d6c; --kt-bad-solid: #c4253a;
  --kt-handoff: #b48cff; --kt-info: #8fb8ff; --kt-idle: var(--muted, #938f9b);
  --kt-on: #16121b; --kt-seg-l: .74; --kt-seg-c: .12; --kt-glass: color-mix(in srgb, var(--text, #dcdadf) 4%, transparent);
  color: var(--text); font-family: var(--font-body, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif); font-size: 14px; line-height: 1.45;
  display: flex; flex-direction: column; gap: 14px; padding: 16px 20px 28px; min-height: 100%; box-sizing: border-box;
}
:root[data-mode="light"] .kt-root {
  --kt-run: #0a6db5; --kt-fix: #c05200; --kt-ok: #0a7d45; --kt-ok-solid: #0a7d45; --kt-done: #0a7d45;
  --kt-queue: #4a4fd1; --kt-warn: #946200; --kt-approve: #b8237a; --kt-bad: #c8243b; --kt-bad-solid: #c8243b;
  --kt-handoff: #7b3fe4; --kt-info: #285092; --kt-on: #fff; --kt-seg-l: .62; --kt-seg-c: .13;
}
.kt-root *, .kt-root *::before, .kt-root *::after { box-sizing: border-box; }
${[
	"run",
	"fix",
	"ok",
	"done",
	"queue",
	"warn",
	"approve",
	"bad",
	"idle",
	"handoff",
	"info"
].map((e) => `.kt-root .tone-${e} { --kt-tone: var(--kt-${e}); }`).join("\n")}
.kt-root :is(span, strong, b, em, time)[class*="tone-"] { color: var(--kt-tone); }
.kt-mono { font-family: var(--mono, ui-monospace, SFMono-Regular, Menlo, monospace); }
.kt-dim { color: var(--muted); }
.kt-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); clip-path: inset(50%); white-space: nowrap; }
.kt-root :is(button, select, textarea, summary, input):focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.kt-root code { font-family: var(--mono, ui-monospace, monospace); font-size: .92em; }
.kt-loading { color: var(--muted); margin: 24px 0; }

/* ---------- buttons, pills, banners ---------- */
.kt-btn { appearance: none; font: inherit; font-size: .93em; font-weight: 650; padding: 7px 14px; border-radius: 10px; cursor: pointer;
  border: 1px solid var(--border-strong, var(--border)); background: var(--card); color: var(--text); transition: border-color .15s, background .15s; white-space: nowrap; }
.kt-btn:hover { border-color: var(--accent); }
.kt-btn:disabled { opacity: .6; cursor: progress; }
.kt-btn.is-primary { background: var(--accent); border-color: var(--accent); color: var(--accent-fg, #fff); }
.kt-btn.is-primary:hover { filter: brightness(1.08); }
.kt-btn.is-danger { color: var(--kt-bad); border-color: color-mix(in srgb, var(--kt-bad) 55%, var(--border)); }
.kt-btn.is-danger.is-solid { background: var(--kt-bad-solid); border-color: var(--kt-bad-solid); color: #fff; }
.kt-btn[aria-pressed="true"], .kt-btn.is-on { border-color: var(--accent); background: color-mix(in srgb, var(--accent) 18%, var(--card)); color: var(--text-strong); }
.kt-select { font: inherit; font-size: .93em; padding: 7px 10px; border-radius: 10px; border: 1px solid var(--border-strong, var(--border)); background: var(--card); color: var(--text); max-width: 360px; }
.kt-pill { display: inline-flex; align-items: center; gap: 5px; padding: 2px 10px; border-radius: 999px; font-size: .86em; font-weight: 750; white-space: nowrap;
  color: var(--kt-tone); background: color-mix(in srgb, var(--kt-tone) 14%, transparent); border: 1px solid color-mix(in srgb, var(--kt-tone) 42%, transparent); }
.kt-pill i { font-style: normal; font-size: .9em; }
.kt-pill.is-live i { animation: kt-blink 1.6s ease-in-out infinite; }
.kt-root span.kt-badge { display: inline-flex; align-items: center; padding: 1px 8px; border-radius: 999px; font-size: .74em; font-weight: 800; background: var(--kt-tone); color: var(--kt-on); white-space: nowrap; }
.kt-banner { padding: 8px 12px; border-radius: 10px; border: 1px solid color-mix(in srgb, var(--kt-warn) 55%, var(--border)); background: color-mix(in srgb, var(--kt-warn) 10%, var(--card)); }
.kt-banner.is-error { border-color: color-mix(in srgb, var(--kt-bad) 60%, var(--border)); background: color-mix(in srgb, var(--kt-bad) 10%, var(--card)); }
.kt-replay { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; padding: 8px 12px; border-radius: 12px;
  border: 1px solid color-mix(in srgb, var(--kt-info, #60a5fa) 45%, var(--border)); background: color-mix(in srgb, var(--kt-info, #60a5fa) 8%, var(--card)); }
.kt-replay-scrub { flex: 1 1 240px; min-width: 160px; accent-color: var(--kt-info, #60a5fa); }
.kt-replay-time { font-size: .93em; min-width: 9ch; }
.kt-replay-speeds { display: inline-flex; gap: 4px; }
.kt-replay-speeds .kt-btn { padding: 4px 9px; font-size: .85em; }
.kt-replay-note { font-size: .86em; }
.kt-error { margin: 0; color: var(--kt-bad); font-weight: 650; }
.kt-focusbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 6px 8px 6px 14px; border-radius: 12px;
  border: 1px solid var(--accent); background: color-mix(in srgb, var(--accent) 10%, var(--card)); }

/* ---------- top bar ---------- */
.kt-top { display: flex; align-items: center; gap: 10px 16px; flex-wrap: wrap; }
.kt-title { display: flex; align-items: center; gap: 8px 12px; flex-wrap: wrap; min-width: 0; flex: 1 1 480px; } /* a laptop-wide window: the buttons go to the next line, not the title into a column */
.kt-title h1 { margin: 0; font-size: 1em; font-weight: 700; color: var(--muted); letter-spacing: .04em; }
.kt-run-title { font-size: 1.65em; font-weight: 800; color: var(--text-strong); letter-spacing: -.01em; }
.kt-run-meta { font-size: .82em; color: var(--muted); }
.kt-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.kt-start { display: grid; gap: 8px; padding: 14px 16px; border: 1px solid var(--border); border-radius: 16px; background: var(--card); }
.kt-start label { font-weight: 750; color: var(--text-strong); }
.kt-start textarea { font: inherit; resize: vertical; min-height: 86px; padding: 10px 12px; border-radius: 12px; border: 1px solid var(--border-strong, var(--border)); background: var(--bg); color: var(--text); }
.kt-start-actions, .kt-confirm-actions { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.kt-pick { display: grid; gap: 6px; padding: 10px 12px; border-radius: 12px; border: 1px dashed var(--border-strong, var(--border)); background: var(--bg); font-size: .92em; }
.kt-pick.is-empty { color: var(--muted); }
.kt-pick p { margin: 0; }
.kt-pick-why b, .kt-pick-team b { color: var(--text-strong); }
.kt-pick-phases { list-style: none; margin: 2px 0; padding: 0; display: grid; gap: 4px; }
.kt-pick-phases li { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.kt-pick-phase { min-width: 6.5em; font-weight: 700; color: var(--muted); }
.kt-pick-role { display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 999px; background: var(--card); border: 1px solid var(--border); }
.kt-pick-role em { font-style: normal; color: var(--kt-approve); font-weight: 700; }
.kt-pick-roster { display: flex; flex-wrap: wrap; gap: 4px; }
.kt-pick-agent { padding: 1px 7px; border-radius: 6px; font-size: .86em; color: var(--muted); opacity: .45; border: 1px solid var(--border); }
.kt-pick-agent.is-used { opacity: 1; color: var(--text-strong); border-color: var(--kt-ok, var(--border-strong)); font-weight: 700; }
.kt-warn { color: var(--kt-warn); font-weight: 700; }
.kt-cleanup-msg { margin: 0; cursor: pointer; }
.kt-pick-role > span { display: inline-flex; flex-direction: column; line-height: 1.25; }
.kt-pick-role small { font-size: .82em; color: var(--muted); font-weight: 500; }
.kt-pick-role.is-absent { border-style: dashed; border-color: var(--kt-warn); }
.kt-pick-std { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 6px 0; }
.kt-kb { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); gap: 14px; } /* frame: kit.ts */
.kt-kb-col { min-width: 0; }
.kt-kb-head { display: flex; align-items: baseline; gap: 10px; margin: 0 0 6px; flex-wrap: wrap; }
.kt-kb-chips { display: flex; flex-wrap: wrap; gap: 6px; list-style: none; margin: 0; padding: 0; }
.kt-kb-chip { display: inline-flex; align-items: baseline; gap: 6px; padding: 4px 10px; border-radius: 10px; border: 1px solid color-mix(in srgb, var(--kt-info) 55%, var(--border)); background: color-mix(in srgb, var(--kt-info) 10%, transparent); }
.kt-kb-chip.is-data { border-style: dashed; border-color: color-mix(in srgb, var(--kt-handoff) 60%, var(--border)); background: color-mix(in srgb, var(--kt-handoff) 9%, transparent); }
.kt-kb-chip small { color: var(--muted); font-size: .8em; }
.kt-kb-chip .kt-mono { font-size: .82em; color: var(--muted); }
.kt-kb-hits { list-style: none; margin: 0; padding: 0; display: grid; gap: 3px; max-height: 132px; overflow: auto; }
.kt-kb-hits li { display: flex; align-items: baseline; gap: 8px; font-size: .92em; white-space: nowrap; }
.kt-kb-hits li.is-data .kt-kb-what { color: var(--kt-handoff); }
.kt-kb-what { overflow: hidden; text-overflow: ellipsis; min-width: 0; flex: 1; }
.kt-kb-who { all: unset; cursor: pointer; display: inline-flex; align-items: center; gap: 4px; font-weight: 700; color: var(--text-strong); }
.kt-kb-empty { margin: 4px 0; }
.kt-gate-split { list-style: none; margin: 6px 0 8px; padding: 8px 10px; border-radius: 10px; background: color-mix(in srgb, var(--kt-handoff) 8%, transparent); display: grid; gap: 3px; font-size: .92em; }
.kt-gate-split b { margin-right: 6px; }
.kt-gate-split.is-out { background: color-mix(in srgb, var(--kt-warn) 10%, transparent); }
.kt-focuschip { position: sticky; top: 8px; z-index: 3; margin: -6px 0 6px auto; width: max-content; display: inline-flex; align-items: center; gap: 6px; padding: 4px 6px 4px 10px; border-radius: 999px; border: 1px solid var(--kt-on, var(--border)); background: var(--card); font-size: .9em; font-weight: 700; }
.kt-focuschip button { all: unset; cursor: pointer; padding: 0 6px; border-radius: 999px; color: var(--muted); }
.kt-focuschip button:hover { color: var(--text-strong); }
.kt-wall-src { font-size: .85em; color: var(--muted); }
.kt-req-hint { margin: 2px 0 6px; font-size: .88em; }
.kt-settings { margin: 10px 0; padding: 8px 12px; border: 1px solid var(--kt-line, #d9dde3); border-radius: 8px; }
.kt-settings .kt-warn { color: var(--kt-warn); margin: 6px 0; font-size: .9em; }
.kt-settings legend { padding: 0 6px; font-size: .9em; }
.kt-style-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(168px, 1fr)); gap: 10px; margin: 8px 0; }
.kt-style-card { position: relative; display: flex; flex-direction: column; gap: 4px; padding: 8px; border: 2px solid var(--kt-line, #d9dde3); border-radius: 8px; cursor: pointer; font-size: .85em; }
.kt-style-card.is-picked { border-color: var(--kt-accent, #3b6fd4); background: rgba(59, 111, 212, .06); }
.kt-style-card input { position: absolute; top: 8px; left: 8px; }
.kt-style-card img { width: 100%; aspect-ratio: 16 / 9; object-fit: cover; border-radius: 4px; }
.kt-style-auto { justify-content: center; text-align: center; }
.kt-settings-row { display: flex; flex-wrap: wrap; gap: 14px; align-items: center; margin: 6px 0; }
.kt-settings-row input[type=number] { width: 72px; }
.kt-gate-thumb { display: block; width: 168px; aspect-ratio: 16 / 9; object-fit: cover; border-radius: 4px; margin: 4px 0; }
.kt-examples { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 6px 0; font-size: .88em; }
.kt-attach { margin: 10px 0; padding: 8px 12px; border: 1px solid var(--kt-line, #d9dde3); border-radius: 8px; }
.kt-attach legend { padding: 0 6px; font-size: .9em; }
.kt-attach input[type=file]::file-selector-button { margin: 0 8px 0 6px; padding: 4px 12px; border: 1.5px solid var(--kt-accent, #3b6fd4); border-radius: 6px; background: #fff; color: var(--kt-accent, #3b6fd4); font-weight: 600; cursor: pointer; }
.kt-attach input[type=file]::file-selector-button:hover { background: rgba(59, 111, 212, .08); }
.kt-attach-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 6px 0; }
.kt-attach-row label { display: flex; align-items: center; gap: 6px; font-weight: 600; }
.kt-attach-links { display: block; margin-top: 6px; font-weight: 600; }
.kt-attach-links textarea { width: 100%; margin-top: 4px; }
.kt-chip { display: inline-flex; align-items: center; gap: 4px; padding: 1px 8px; border-radius: 10px; background: #eef1f5; font-size: .85em; }
.kt-chip button { border: 0; background: none; cursor: pointer; }
.kt-btn-icon { padding-left: 9px; padding-right: 9px; }
.kt-expert.is-joined { opacity: .75; border-style: dashed; }
.kt-ncard { position: absolute; z-index: 6; width: 300px; max-width: 34%; max-height: calc(100% - 8px); overflow-y: auto; padding: 10px 12px; border-radius: 14px; border: 1px solid var(--border-strong, var(--border)); background: var(--card); box-shadow: 0 14px 40px rgba(0,0,0,.35); font-size: 13px; }
.kt-ncard-body p { margin: 0 0 6px; }
.kt-ncard-head { display: flex; align-items: center; gap: 6px; font-size: 14px; }
.kt-ncard-head .kt-pill { margin-left: auto; }
.kt-ncard-task .kt-dim { margin-right: 4px; }
.kt-ncard-back { color: var(--kt-fix); font-weight: 650; }
.kt-ncard-did { color: var(--text); line-height: 1.45; max-height: 6.2em; overflow: hidden; }
.kt-ncard-facts { list-style: none; margin: 0 0 8px; padding: 0; display: grid; gap: 2px; color: var(--muted); }
.kt-ncard-actions { display: flex; gap: 6px; flex-wrap: wrap; margin: 0 0 8px; }
.kt-ncard-actions .kt-btn { font-size: 12px; padding: 4px 10px; }
.kt-gate-report { margin: 6px 0 8px; padding: 8px 10px; border-radius: 10px; background: color-mix(in srgb, var(--kt-info) 9%, transparent); display: flex; gap: 8px; align-items: baseline; flex-wrap: wrap; font-size: .94em; }
.kt-gate-report .kt-btn { margin-left: auto; font-size: 12px; padding: 3px 9px; }
.kt-sign-back { color: var(--kt-fix); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
/* .kt-sign: framed by kit.ts (a border for its state: magenta waiting, green signed) */

.kt-sign-head { display: flex; align-items: baseline; gap: 14px; flex-wrap: wrap; }
.kt-sign-head h2 { margin: 0; font-size: 1.25em; }
.kt-sign-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px 18px; margin: 10px 0; }
.kt-sign-grid dt { font-size: .82em; color: var(--muted); font-weight: 700; }
.kt-sign-grid dd { margin: 2px 0 0; }
.kt-sign-grid ul { margin: 0; padding-left: 1.1em; }
.kt-sign-groups { display: flex; flex-wrap: wrap; gap: 4px 10px; list-style: none; padding: 0 !important; margin-top: 2px !important; font-size: .88em; }
.kt-sign-groups .is-ok { color: var(--kt-ok); }
.kt-sign-groups .is-bad { color: var(--kt-bad); }
.kt-sign-form { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
.kt-sign-form input { padding: 7px 10px; border-radius: 8px; border: 1px solid var(--border); background: var(--card); color: var(--text); font: inherit; }
.kt-sign-form input:first-child { width: 10em; }
.kt-sign-form input:nth-child(2) { flex: 1; min-width: 16em; }
.kt-sign-done { margin: 4px 0 0; font-size: 1.05em; }
.kt-sign-blocked { margin: 10px 0 0; padding: 8px 12px; border-radius: 10px; border: 1px dashed color-mix(in srgb, var(--kt-warn) 55%, var(--border)); color: var(--muted); }
.kt-ok { color: var(--kt-ok); }
.kt-bad { color: var(--kt-bad); }
.kt-lane-doing, .kt-node-task { }
.kt-experts { display: flex; align-items: center; gap: 10px 14px; flex-wrap: wrap; } /* frame: kit.ts */
.kt-experts-title { font-weight: 800; color: var(--text-strong); white-space: nowrap; }
.kt-experts-list { display: flex; flex-wrap: wrap; gap: 6px; list-style: none; margin: 0; padding: 0; }
.kt-expert { display: inline-flex; align-items: baseline; gap: 6px; padding: 3px 10px; border-radius: 999px; border: 1px solid var(--border); font-size: .9em; }
.kt-expert small { font-size: .82em; font-weight: 700; }
.kt-expert.is-busy { border-color: var(--kt-run); background: color-mix(in srgb, var(--kt-run) 16%, transparent); box-shadow: 0 0 0 2px color-mix(in srgb, var(--kt-run) 25%, transparent); }
.kt-expert.is-busy small { color: var(--kt-run); }
.kt-expert.is-used { border-color: color-mix(in srgb, var(--kt-ok) 60%, transparent); background: color-mix(in srgb, var(--kt-ok) 12%, transparent); }
.kt-expert.is-used small { color: var(--kt-ok); }
.kt-expert.is-team { border-style: dashed; color: var(--muted); }
.kt-expert.is-none { color: var(--muted); opacity: .45; }
.kt-expert.is-absent { border-style: dashed; border-color: var(--kt-warn); color: var(--kt-warn); }
.kt-expert.is-custom b::after { content: ' ★'; font-size: .8em; color: var(--kt-approve); }
.kt-confirm { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px; padding: 12px 16px; border-radius: 14px;
  border: 1px solid var(--kt-bad); background: color-mix(in srgb, var(--kt-bad) 9%, var(--card)); }
.kt-confirm strong { color: var(--text-strong); }
.kt-gate-dialog { border-color: var(--kt-approve); background: color-mix(in srgb, var(--kt-approve) 9%, var(--card)); }
.kt-gate-docs, .kt-gate-talk, .kt-gate-questions, .kt-gate-split, .kt-gate-report, .kt-gate-risk { flex: 1 1 100%; }
.kt-gate-docs { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; margin: 6px 0; font-size: .93em; }
.kt-gate-docs .kt-chip-link { display: inline-flex; align-items: center; gap: 4px; }
.kt-gate-talk { list-style: none; margin: 6px 0 8px; padding: 8px 10px; border-radius: 10px; background: var(--kt-glass); display: grid; gap: 6px; max-height: 260px; overflow: auto; font-size: .93em; }
.kt-gate-talk li { display: grid; grid-template-columns: 4.5em 1fr; gap: 8px; }
.kt-gate-talk li.is-person .kt-gate-talk-text { white-space: pre-wrap; }
.kt-gate-talk-text p { margin: 0 0 4px; }
.kt-gate-talk-text ul, .kt-gate-talk-text ol { margin: 0 0 4px; padding-left: 1.3em; }
.kt-gate-dialog.is-approve .kt-gate-talk { max-height: 180px; }
.kt-gate-talk li.is-person > b { color: var(--kt-approve); }
.kt-gate-questions { display: grid; gap: 8px; margin: 6px 0 8px; }
.kt-gate-q { margin: 0; padding: 8px 10px; border-radius: 10px; border: 1px solid var(--border); background: var(--kt-glass); display: grid; gap: 4px; }
.kt-gate-q legend { padding: 0 4px; font-size: .95em; }
.kt-gate-q label { display: flex; align-items: baseline; gap: 6px; flex-wrap: wrap; font-size: .93em; cursor: pointer; }
.kt-gate-q label.is-picked > span { font-weight: 650; color: var(--text-strong); }
.kt-gate-rec { margin-left: 6px; padding: 0 6px; border-radius: 999px; font-style: normal; font-size: .85em; color: var(--kt-ok); border: 1px solid color-mix(in srgb, var(--kt-ok) 55%, var(--border)); }
.kt-gate-other { flex: 1 1 16em; font: inherit; padding: 3px 8px; border-radius: 8px; border: 1px solid var(--border-strong, var(--border)); background: var(--card); color: var(--text); }
.kt-gate-differs { color: var(--kt-warn); font-weight: 650; }
.kt-gate-note { flex: 1 1 100%; min-height: 64px; padding: 8px 10px; border-radius: 10px; border: 1px solid var(--border-strong, var(--border)); background: var(--bg); color: var(--text); font: inherit; resize: vertical; }

/* ---------- the counters ---------- */
.kt-kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 12px; }
.kt-kpi-cost .kt-ok { font-weight: 700; }
@media (max-width: 1240px) { .kt-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
.kt-kpi { display: flex; flex-direction: column; gap: 5px; min-width: 0; } /* frame, glass, label and number: kit.ts */

.kt-kpi-label { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } /* type: kit.ts */
.kt-kpi-value { display: flex; align-items: baseline; flex-wrap: wrap; gap: 4px 8px; color: var(--text-strong); font-weight: 750; font-variant-numeric: tabular-nums; }
.kt-kpi-big { display: inline-block; } /* type: kit.ts */
.kt-kpi-big.is-pop { animation: kt-pop .7s cubic-bezier(.2,1.6,.4,1) 1; }

.kt-kpi-mid { font-size: 1.5em; font-weight: 800; color: var(--muted); }
.kt-kpi-note { font-size: .84em; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.kt-kpi-tests.is-green .kt-kpi-big { color: var(--kt-ok); }
.kt-segs { display: flex; gap: 3px; margin-top: 2px; }
.kt-segs i { flex: 1; height: 9px; border-radius: 3px; background: color-mix(in srgb, var(--muted) 30%, transparent); transition: background .4s; }
.kt-segs i.is-pass { background: var(--kt-ok); box-shadow: 0 0 8px color-mix(in srgb, var(--kt-ok) 55%, transparent); }
.kt-segs i.is-fail { background: var(--kt-bad); }

.kt-role-dots { display: flex; gap: 4px; flex-wrap: wrap; }
.kt-role-dot { width: 26px; height: 26px; padding: 0; display: grid; place-items: center; border-radius: 8px; font: inherit; font-size: 14px; line-height: 1; cursor: pointer; border: 2px solid var(--kt-tone); background: color-mix(in srgb, var(--kt-tone) 14%, transparent); }
.kt-role-dot:hover { transform: translateY(-1px); }
.kt-role-dot.tone-idle { border-style: dashed; filter: grayscale(.9); opacity: .55; }
.kt-role-dot.tone-ok { background: var(--kt-ok-solid); border-color: var(--kt-ok-solid); }
.kt-role-dot.is-working { box-shadow: 0 0 0 3px color-mix(in srgb, var(--kt-tone) 22%, transparent), 0 0 14px color-mix(in srgb, var(--kt-tone) 60%, transparent); animation: kt-glow 2.4s ease-in-out infinite; }
.kt-slots { display: flex; gap: 5px; flex-wrap: wrap; }
.kt-slots i { width: 22px; height: 22px; border-radius: 6px; border: 2px dashed var(--border-strong, var(--border)); }
.kt-slots i.is-on { border: 2px solid var(--kt-run); background: color-mix(in srgb, var(--kt-run) 32%, transparent); box-shadow: 0 0 10px color-mix(in srgb, var(--kt-run) 50%, transparent); }
.kt-slots i.is-queued { border: 2px dashed var(--kt-queue); background: color-mix(in srgb, var(--kt-queue) 20%, transparent); }
.kt-kpi-cap.is-queued { border-color: color-mix(in srgb, var(--kt-queue) 55%, var(--border)); }

.kt-gates-rows { display: flex; flex-wrap: wrap; gap: 6px 16px; margin-top: 8px; font-size: 13.5px; color: var(--muted); }
.kt-gates-rows b { color: var(--text-strong); font-size: 18px; margin: 0 2px; }
.kt-gates-rows .is-hit b { color: var(--kt-bad); }

/* ---------- the team graph ---------- */
.kt-graph { position: relative; overflow: hidden; /* border, radius: kit.ts */
  background: radial-gradient(110% 80% at 50% -12%, color-mix(in srgb, var(--accent) 15%, transparent), transparent 62%),
    radial-gradient(60% 50% at 100% 100%, color-mix(in srgb, var(--kt-ok) 7%, transparent), transparent 70%), var(--card); }
.kt-graph-stage { position: relative; }
.kt-graph-svg { display: block; width: 100%; height: auto; user-select: none; overflow: visible; }
.kt-g-dot { fill: color-mix(in srgb, var(--muted) 30%, transparent); }
.kt-stage-band { fill: color-mix(in srgb, var(--text) 2.5%, transparent); stroke: color-mix(in srgb, var(--muted) 22%, transparent); stroke-dasharray: 2 6; transition: fill .6s, stroke .6s; }
.kt-stage.is-live .kt-stage-band { fill: color-mix(in srgb, var(--kt-run) 5%, transparent); stroke: color-mix(in srgb, var(--kt-run) 40%, transparent); stroke-dasharray: none; }
.kt-stage-title { fill: var(--muted); font-size: 15px; font-weight: 750; letter-spacing: .02em; }
.kt-stage.is-live .kt-stage-title { fill: var(--text-strong); }
.kt-phase-band { fill: color-mix(in srgb, var(--text) 2.5%, transparent); stroke: color-mix(in srgb, var(--muted) 26%, transparent); stroke-dasharray: 2 6; transition: fill .6s, stroke .6s; }
.kt-phase.is-live .kt-phase-band { fill: color-mix(in srgb, var(--kt-run) 5%, transparent); stroke: color-mix(in srgb, var(--kt-run) 45%, transparent); stroke-dasharray: none; }
.kt-phase.is-done .kt-phase-band { stroke: color-mix(in srgb, var(--kt-ok) 45%, transparent); stroke-dasharray: none; }
.kt-phase-title { fill: var(--muted); font-size: 16px; font-weight: 800; letter-spacing: .02em; }
.kt-phase-title.is-pick { cursor: pointer; }
.kt-phase-title.is-pick:hover { fill: var(--accent); text-decoration: underline; }
.kt-phase.is-focus .kt-phase-band { fill: color-mix(in srgb, var(--accent) 8%, transparent); stroke: var(--accent); stroke-width: 2; stroke-dasharray: none; }
.kt-phase.is-focus .kt-phase-title { fill: var(--accent); }
.kt-phase.is-off { opacity: .55; }
.kt-run-link { border: 0; background: transparent; padding: 0; font: inherit; cursor: pointer; text-align: left; }
.kt-run-link:hover { color: var(--accent); text-decoration: underline; text-underline-offset: 4px; }
.kt-pill-btn { cursor: pointer; font: inherit; }
.kt-focuschip .kt-chip-link { border: 0; background: transparent; color: var(--accent); cursor: pointer; font: inherit; padding: 0 4px; }
.kt-phase.is-live .kt-phase-title, .kt-phase.is-done .kt-phase-title { fill: var(--text-strong); }
.kt-phase-en { font-size: 12px; font-weight: 600; fill-opacity: .7; }
.kt-phase.is-unused .kt-phase-band { fill: none; stroke: color-mix(in srgb, var(--muted) 30%, transparent); stroke-dasharray: 4 6; }
.kt-phase.is-unused .kt-phase-title { fill: color-mix(in srgb, var(--muted) 70%, transparent); }
.kt-phase-note { fill: color-mix(in srgb, var(--muted) 75%, transparent); font-size: 13px; font-weight: 650; }
.kt-orch-body { fill: color-mix(in srgb, var(--kt-run) 10%, var(--card)); stroke: color-mix(in srgb, var(--kt-run) 55%, transparent); stroke-width: 2; }
.kt-orch.is-active .kt-orch-body { stroke: var(--kt-run); }
.kt-orch-title { fill: var(--text-strong); font-size: 15px; font-weight: 850; letter-spacing: .02em; }
.kt-orch-cn { fill: var(--text-strong); font-size: 14px; font-weight: 700; }
.kt-orch-sub { fill: var(--muted); font-size: 11px; font-weight: 600; }
.kt-phase-stages { fill: var(--muted); font-size: 11.5px; font-weight: 600; }
.kt-cmd { fill: none; stroke: var(--kt-run); stroke-width: 2.4; stroke-linecap: round; stroke-dasharray: 7 7; opacity: .9; animation: kt-cmd-flow 1.1s linear infinite; }
.kt-cmd.is-fixing { stroke: var(--kt-fix); }
.kt-cmd.is-queued { stroke: var(--kt-queue); opacity: .55; animation: none; }
.kt-cmd.is-awaiting_approval, .kt-cmd.is-stalled { stroke: var(--kt-approve); }
@keyframes kt-cmd-flow { to { stroke-dashoffset: -28; } }
@media (prefers-reduced-motion: reduce) { .kt-cmd { animation: none; } }
.kt-roster-title { fill: var(--muted); font-size: 11.5px; font-weight: 750; }
.kt-roster-group { fill: var(--muted); font-size: 10.5px; font-weight: 750; letter-spacing: .02em; }
.kt-roster-item.is-busy rect { stroke: var(--kt-run); fill: color-mix(in srgb, var(--kt-run) 16%, transparent); }
.kt-roster-item.is-busy circle { fill: var(--kt-run); }
.kt-roster-item rect { fill: color-mix(in srgb, var(--muted) 8%, transparent); stroke: color-mix(in srgb, var(--muted) 25%, transparent); }
.kt-roster-item circle { fill: color-mix(in srgb, var(--muted) 45%, transparent); }
.kt-roster-item text { fill: color-mix(in srgb, var(--muted) 75%, transparent); font-size: 11.5px; font-weight: 600; }
.kt-roster-item.is-team rect { stroke: color-mix(in srgb, var(--kt-ok) 45%, transparent); stroke-dasharray: 3 3; }
.kt-roster-item.is-team text { fill: var(--text); }
.kt-roster-item.is-team circle { fill: var(--kt-ok); }
.kt-roster-item.is-team rect { stroke: color-mix(in srgb, var(--kt-ok) 70%, transparent); }
.kt-roster-item.is-bench text { fill: var(--muted); }
.kt-roster-item:not(.is-team) { opacity: .38; }
.kt-roster-item:not(.is-team) rect { stroke-dasharray: none; fill: transparent; }
.kt-roster-state { font-size: 10px !important; font-weight: 700 !important; }
.kt-roster-item.is-team:not(.is-used) .kt-roster-state { fill: var(--muted) !important; }
.kt-roster-item.is-used .kt-roster-state { fill: var(--kt-ok) !important; }
.kt-roster-item.is-busy .kt-roster-state { fill: var(--kt-run) !important; }
.kt-roster-item.is-used rect { fill: color-mix(in srgb, var(--kt-ok) 14%, transparent); stroke: color-mix(in srgb, var(--kt-ok) 60%, transparent); stroke-dasharray: none; }
.kt-roster-item.is-used circle { fill: var(--kt-ok); }
.kt-roster-item.is-used text { fill: var(--text-strong); }
.kt-roster-item.is-busy rect { fill: color-mix(in srgb, var(--kt-run) 22%, transparent); stroke: var(--kt-run); }
.kt-roster-item.is-busy circle { fill: var(--kt-run); filter: drop-shadow(0 0 4px var(--kt-run)); }
.kt-node.is-skipped { opacity: .45; }
.kt-node.is-skipped .kt-node-body { fill: none; stroke: color-mix(in srgb, var(--muted) 55%, transparent); stroke-dasharray: 3 5; }
.kt-node.is-skipped .kt-node-emoji { filter: grayscale(1); opacity: .5; }
.kt-node.is-skipped .kt-node-title { fill: var(--muted); }
.kt-gate-chip { cursor: pointer; }
.kt-gate-chip.is-static { cursor: default; }
.kt-gate-chip rect { fill: var(--kt-approve); stroke: color-mix(in srgb, #fff 40%, transparent); stroke-width: 1; }
.kt-gate-chip.is-revise rect { fill: var(--card); stroke: var(--kt-approve); }
.kt-gate-chip text { fill: #fff; font-size: 12.5px; font-weight: 800; }
.kt-gate-chip.is-revise text { fill: var(--kt-approve); }
.kt-gate-chip.is-discuss rect { fill: var(--card); stroke: var(--kt-approve); stroke-dasharray: 3 2; }
.kt-gate-chip.is-discuss text { fill: var(--kt-approve); }
.kt-gate-chip.is-talking rect { fill: color-mix(in srgb, var(--kt-approve) 14%, var(--card)); stroke: var(--kt-approve); }
.kt-gate-chip.is-talking text { fill: var(--kt-approve); font-weight: 700; }
.kt-gate-chip:hover rect, .kt-gate-chip:focus-visible rect { filter: brightness(1.12); stroke-width: 2; }
.kt-par rect { fill: color-mix(in srgb, var(--kt-run) 16%, var(--card)); stroke: var(--kt-run); stroke-width: 1.3; }
.kt-par text { fill: var(--kt-run); font-size: 13px; font-weight: 800; }
.kt-par-dot { fill: var(--kt-run); animation: kt-blink 2.4s ease-in-out infinite; }
.kt-edge { fill: none; stroke-width: 2.2; stroke-linecap: round; transition: opacity .3s, stroke-width .3s; }
.kt-edge.is-pending { stroke: var(--muted); opacity: .38; stroke-dasharray: 5 6; }
.kt-graph.is-phased .kt-edge:not(.is-hot) { opacity: .2; }
.kt-edge.is-ready { stroke: var(--kt-handoff); opacity: .5; }
.kt-edge.is-used { stroke: var(--kt-handoff); opacity: .78; }
.kt-edge.is-dim { opacity: .08; }
.kt-edge.is-hot { opacity: 1; stroke-width: 3.2; }
.kt-arrow.is-pending { fill: var(--muted); }
.kt-arrow.is-ready, .kt-arrow.is-used { fill: var(--kt-handoff); }

.kt-node { cursor: pointer; outline: none; transition: opacity .3s; }
.kt-node.is-dim { opacity: .26; }
.kt-node-body { fill: var(--bg-elevated, var(--card)); stroke: var(--border-strong, var(--muted)); stroke-width: 2; transition: fill .5s, stroke .5s; }
.kt-node-avatar { fill: color-mix(in srgb, var(--text) 7%, var(--card)); stroke: color-mix(in srgb, var(--muted) 40%, transparent); stroke-width: 1.5; }
.kt-node-emoji { color: var(--text-strong); }
.kt-node-title { fill: var(--text-strong); font-size: 18.5px; font-weight: 800; }
.kt-node-agent { font-size: 12px; font-weight: 600; fill-opacity: 0.7; letter-spacing: 0.02em; }
.kt-node-title.is-long { font-size: 15.5px; }
.kt-node-title.is-long .kt-node-agent { font-size: 10.5px; }
.kt-node-sub { fill: var(--muted); font-size: 13.5px; font-weight: 650; font-variant-numeric: tabular-nums; }
.kt-node-task { fill: var(--text); fill-opacity: 0.78; font-size: 12px; font-weight: 600; }
.kt-node-task.is-sent-back { fill: var(--kt-fix); fill-opacity: 1; }
.kt-node.is-waiting .kt-node-task, .kt-node.is-skipped .kt-node-task { fill: var(--muted); }
.kt-node-ticker { fill: var(--kt-run); font-size: 12.5px; font-weight: 600; font-family: var(--mono, ui-monospace, monospace); }
.kt-node.is-fixing .kt-node-ticker { fill: var(--kt-fix); }
.kt-node.is-stalled .kt-node-ticker { fill: var(--kt-warn); }
.kt-node.is-awaiting_approval .kt-node-ticker { fill: var(--kt-approve); }
.kt-node-focus { fill: none; stroke: var(--accent); stroke-width: 3; opacity: 0; }
.kt-node:focus-visible .kt-node-focus, .kt-node.is-focus .kt-node-focus { opacity: 1; }
.kt-node-halo { fill: none; stroke-width: 12; opacity: .4; filter: blur(6px); transform-box: fill-box; transform-origin: center; animation: kt-halo 2.4s ease-in-out infinite; }
.kt-node-spin { fill: none; stroke-width: 3; stroke-linecap: round; stroke-dasharray: 30 130; transform-box: fill-box; transform-origin: center; animation: kt-spin 1.5s linear infinite; }
.kt-node.is-waiting .kt-node-body { fill: color-mix(in srgb, var(--card) 65%, transparent); stroke: color-mix(in srgb, var(--muted) 55%, transparent); stroke-dasharray: 6 5; }
.kt-node.is-waiting .kt-node-emoji { filter: grayscale(1); opacity: .5; }
.kt-graph.is-phased .kt-node.is-waiting { opacity: .5; }
.kt-node.is-waiting .kt-node-title { fill: var(--muted); }
.kt-node.is-running .kt-node-body { stroke: var(--kt-run); stroke-width: 3; fill: color-mix(in srgb, var(--kt-run) 11%, var(--card)); }
.kt-node.is-running .kt-node-sub { fill: var(--kt-run); }
.kt-node.is-running :is(.kt-node-halo, .kt-node-spin) { stroke: var(--kt-run); }
.kt-node.is-fixing .kt-node-body { stroke: var(--kt-fix); stroke-width: 3; fill: color-mix(in srgb, var(--kt-fix) 12%, var(--card)); }
.kt-node.is-fixing .kt-node-sub { fill: var(--kt-fix); }
.kt-node.is-fixing :is(.kt-node-halo, .kt-node-spin) { stroke: var(--kt-fix); }
.kt-node.is-queued .kt-node-body { stroke: color-mix(in srgb, var(--kt-queue) 50%, transparent); stroke-width: 1.5; fill: color-mix(in srgb, var(--kt-queue) 9%, var(--card)); }
.kt-node.is-queued .kt-node-sub { fill: var(--kt-queue); }
.kt-node-ants { fill: none; stroke: var(--kt-queue); stroke-width: 3; stroke-dasharray: 10 8; animation: kt-ants .9s linear infinite; }
.kt-node.is-stalled .kt-node-body { stroke: var(--kt-warn); stroke-width: 3.5; fill: color-mix(in srgb, var(--kt-warn) 10%, var(--card)); }
.kt-node.is-stalled .kt-node-sub { fill: var(--kt-warn); font-weight: 800; }
.kt-node-hatch { pointer-events: none; }
.kt-hatch-line { fill: color-mix(in srgb, var(--kt-warn) 15%, transparent); }
.kt-node.is-awaiting_approval .kt-node-body { stroke: var(--kt-approve); stroke-width: 3.5; fill: color-mix(in srgb, var(--kt-approve) 13%, var(--card)); }
.kt-node.is-awaiting_approval .kt-node-sub { fill: var(--kt-approve); font-weight: 800; }
.kt-node.is-awaiting_approval .kt-node-halo { stroke: var(--kt-approve); animation: kt-beacon 1.1s ease-in-out infinite; }
.kt-node.is-failed .kt-node-body { fill: var(--kt-bad-solid); stroke: var(--kt-bad); stroke-width: 3; }
.kt-node.is-failed :is(.kt-node-title, .kt-node-sub) { fill: #fff; }
.kt-node.is-failed .kt-node-avatar { fill: color-mix(in srgb, #fff 18%, transparent); stroke: none; }
.kt-node.is-done .kt-node-body { stroke: var(--kt-ok); stroke-width: 3; fill: color-mix(in srgb, var(--kt-ok) 9%, var(--card)); }
.kt-node.is-done .kt-node-sub { fill: var(--kt-ok); }
.kt-node:is(.is-merged, .is-final) .kt-node-body { fill: var(--kt-ok-solid); stroke: color-mix(in srgb, var(--kt-ok) 70%, #fff); stroke-width: 1.5; }
.kt-node:is(.is-merged, .is-final) .kt-node-title { fill: #fff; }
.kt-node:is(.is-merged, .is-final) .kt-node-sub { fill: #fff; opacity: .85; }
.kt-node:is(.is-merged, .is-final) .kt-node-avatar { fill: color-mix(in srgb, #fff 17%, transparent); stroke: color-mix(in srgb, #fff 30%, transparent); }
.kt-node-check circle { fill: #fff; }
.kt-node-check path { fill: none; stroke: var(--kt-ok-solid); stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
.kt-node-retry { cursor: pointer; }
.kt-node-retry rect { fill: var(--kt-bad-solid); stroke: color-mix(in srgb, #fff 40%, transparent); stroke-width: 1; }
.kt-node-retry text { fill: #fff; font-size: 12.5px; font-weight: 800; }
.kt-node-retry:hover rect, .kt-node-retry:focus-visible rect { filter: brightness(1.15); stroke: #fff; stroke-width: 2; }
.kt-retry-btn { margin-left: 8px; }
.kt-node-badge rect { fill: var(--kt-badge, var(--muted)); }
.kt-node-badge text { fill: var(--kt-on); font-size: 12px; font-weight: 800; }
.kt-node-badge.is-fix { --kt-badge: var(--kt-fix); }
.kt-node-badge.is-bad { --kt-badge: var(--kt-bad); }
.kt-node-badge.is-queue { --kt-badge: var(--kt-queue); }
.kt-node-badge.is-warn { --kt-badge: var(--kt-warn); }
.kt-node-badge.is-approve { --kt-badge: var(--kt-approve); }
.kt-node-badge.is-gate { --kt-badge: var(--kt-approve); }
.kt-node-flash { stroke-width: 6; opacity: 0; transform-box: fill-box; transform-origin: center; pointer-events: none; animation: kt-flash 1.4s ease-out 1 forwards; }
.kt-node-flash.is-bad { stroke: var(--kt-bad); fill: color-mix(in srgb, var(--kt-bad) 30%, transparent); }
.kt-node-flash.is-ok { stroke: var(--kt-ok); fill: color-mix(in srgb, var(--kt-ok) 25%, transparent); }

.kt-rail-base { stroke: color-mix(in srgb, var(--muted) 45%, transparent); stroke-width: 6; stroke-linecap: round; stroke-dasharray: 1 9; }
.kt-rail-fill { stroke: var(--kt-ok); stroke-width: 6; stroke-linecap: round; filter: drop-shadow(0 0 5px color-mix(in srgb, var(--kt-ok) 60%, transparent)); transition: x2 .8s; }
.kt-rail-label { fill: var(--text-strong); font-size: 14.5px; font-weight: 800; }
.kt-rail-sub { fill: var(--muted); font-size: 13px; font-weight: 600; }
.kt-rail-label .kt-mono, .kt-rail-sub .kt-mono { font-weight: 500; fill: var(--muted); }
.kt-rail-dot circle { fill: var(--kt-ok-solid); stroke: var(--card); stroke-width: 2.5; }
.kt-rail-dot text { fill: #fff; font-size: 11px; font-weight: 800; }
.kt-rail-dot.is-conflict circle { fill: var(--kt-bad-solid); stroke: var(--kt-bad); }
.kt-rail-dot.is-dim { opacity: .3; }
.kt-rail-flash { fill: none; stroke-width: 4; transform-box: fill-box; transform-origin: center; animation: kt-flash 1.4s ease-out 1 forwards; }
.kt-rail-flash.is-bad { stroke: var(--kt-bad); }
.kt-rail-flash.is-ok { stroke: var(--kt-ok); }
.kt-station-bg { fill: var(--bg-elevated, var(--card)); stroke: var(--border-strong, var(--muted)); stroke-width: 2.5; transition: fill .5s, stroke .5s; }
.kt-station-track { fill: none; stroke: color-mix(in srgb, var(--muted) 28%, transparent); stroke-width: 6; }
.kt-station-pass { fill: none; stroke: var(--kt-ok); stroke-width: 6; transition: stroke-dasharray .8s; }
.kt-station-fail { fill: none; stroke: var(--kt-bad); stroke-width: 6; transition: stroke-dasharray .8s, stroke-dashoffset .8s; }
.kt-station-num { fill: var(--text-strong); font-size: 15px; font-weight: 850; font-variant-numeric: tabular-nums; }
.kt-station-label { fill: var(--text-strong); font-size: 13.5px; font-weight: 800; }
.kt-station.is-pass .kt-station-bg { fill: color-mix(in srgb, var(--kt-ok) 16%, var(--card)); stroke: var(--kt-ok); }
.kt-station.is-fail .kt-station-bg { stroke: color-mix(in srgb, var(--kt-bad) 70%, transparent); }
.kt-station-flash { fill: none; stroke-width: 6; transform-box: fill-box; transform-origin: center; animation: kt-flash 1.6s ease-out 1 forwards; }
.kt-station-flash.is-ok { stroke: var(--kt-ok); fill: color-mix(in srgb, var(--kt-ok) 22%, transparent); }
.kt-station-flash.is-bad { stroke: var(--kt-bad); }

.kt-particles { pointer-events: none; }
.kt-p { color: var(--kt-info); }
.kt-p.is-handoff { color: var(--kt-handoff); }
.kt-p:is(.is-merge, .is-pass, .is-ok) { color: var(--kt-ok); }
.kt-p:is(.is-fail, .is-bounce, .is-danger) { color: var(--kt-bad); }
.kt-p:is(.is-run, .is-tool) { color: var(--kt-run); }
.kt-p-halo { fill: currentColor; opacity: .22; }
.kt-p-tail-glow { fill: none; stroke: currentColor; stroke-linecap: round; stroke-linejoin: round; opacity: .16; }
.kt-p-tail { fill: none; stroke: currentColor; stroke-linecap: round; stroke-linejoin: round; opacity: .62; }
.kt-p-head { fill: color-mix(in srgb, currentColor 40%, #fff); stroke: currentColor; stroke-width: 2.2; }
.kt-p-ring { fill: none; stroke: currentColor; }
.kt-p.is-tool .kt-p-ring { opacity: .7; }
.kt-p-cross, .kt-p-check { fill: none; stroke: currentColor; stroke-width: 3.2; stroke-linecap: round; stroke-linejoin: round; }
.kt-p-label { fill: currentColor; font-size: 13px; font-weight: 800; paint-order: stroke; stroke: var(--card); stroke-width: 4px; stroke-linejoin: round; }

.kt-legend { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 14px; padding: 8px 16px 10px; font-size: 12px; color: var(--muted);
  border-top: 1px solid color-mix(in srgb, var(--border) 70%, transparent); background: color-mix(in srgb, var(--bg) 35%, transparent); }
.kt-legend-item { display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; }
.kt-legend-item i { width: 18px; height: 11px; border-radius: 4px; border: 2px solid var(--border-strong, var(--muted)); }
${Object.entries({
	waiting: "idle",
	queued: "queue",
	running: "run",
	stalled: "warn",
	awaiting_approval: "approve",
	done: "done",
	merged: "ok",
	fixing: "fix",
	failed: "bad"
}).map(([e, t]) => `.kt-legend-item.is-${e} i { border-color: var(--kt-${t}); background: color-mix(in srgb, var(--kt-${t}) 16%, transparent); }`).join("\n")}
.kt-legend-item.is-waiting i { border-style: dashed; background: none; }
.kt-legend-item.is-skipped i { border-style: dotted; background: none; opacity: .6; }
.kt-legend-item.is-queued i { border-style: dashed; }
.kt-legend-item.is-merged i, .kt-legend-item.is-failed i { background: var(--kt-ok-solid); }
.kt-legend-item.is-failed i { background: var(--kt-bad-solid); }
.kt-legend-item b { width: 9px; height: 9px; border-radius: 50%; background: var(--kt-info); box-shadow: 0 0 8px currentColor; }
.kt-legend-item.is-p-handoff b { background: var(--kt-handoff); color: var(--kt-handoff); }
.kt-legend-item:is(.is-p-merge, .is-p-pass) b { background: var(--kt-ok); color: var(--kt-ok); }
.kt-legend-item.is-p-fail b { background: var(--kt-bad); color: var(--kt-bad); }
.kt-legend-sep { width: 1px; height: 14px; background: var(--border); }
.kt-legend-note { margin-left: auto; font-style: italic; }

/* ---------- cards: conveyor, wall, feed ---------- */
.kt-card { min-width: 0; } /* frame: kit.ts */
.kt-card-head { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 10px; margin-bottom: 10px; }

.kt-belt { list-style: none; margin: 0; padding: 4px 2px 6px; display: flex; align-items: center; gap: 10px; overflow-x: auto; position: relative; scrollbar-width: thin; scroll-behavior: smooth; }
.kt-belt::before { content: ''; position: absolute; left: 8px; right: 8px; top: 50%; height: 4px; margin-top: -2px; border-radius: 2px;
  background: repeating-linear-gradient(90deg, color-mix(in srgb, var(--muted) 38%, transparent) 0 10px, transparent 10px 17px); }
.kt-belt > li { position: relative; z-index: 1; flex: none; }
.kt-belt.has-older { -webkit-mask-image: linear-gradient(90deg, transparent 0, #000 56px); mask-image: linear-gradient(90deg, transparent 0, #000 56px); }
.kt-belt-end { display: flex; align-items: center; gap: 6px; padding: 7px 12px; border-radius: 10px; font-size: .86em; font-weight: 750; border: 1px solid var(--border-strong, var(--border)); background: var(--bg-elevated, var(--card)); color: var(--muted); }
.kt-belt-end.is-head { margin-left: auto; color: var(--kt-ok); border-color: var(--kt-ok); background: color-mix(in srgb, var(--kt-ok) 10%, var(--card)); box-shadow: 0 0 20px -6px var(--kt-ok); }
.kt-belt-chip { display: flex; flex-direction: column; gap: 1px; padding: 5px 11px 6px; border-radius: 12px; transition: opacity .3s;
  border: 1px solid color-mix(in srgb, var(--kt-ok) 50%, var(--border)); background: color-mix(in srgb, var(--kt-ok) 10%, var(--card)); }
.kt-belt-chip.is-conflict { border: 2px solid var(--kt-bad); background: color-mix(in srgb, var(--kt-bad) 14%, var(--card)); }
.kt-belt-chip.is-pending { border: 1px dashed var(--border-strong, var(--muted)); background: var(--card); }
.kt-belt-chip.is-new { animation: kt-slide-in 1s cubic-bezier(.2,.8,.2,1) 1; }
.kt-belt-chip.is-dim { opacity: .3; }
.kt-belt-role { appearance: none; border: 0; background: none; padding: 0; font: inherit; font-weight: 800; color: var(--text-strong); cursor: pointer; text-align: left; white-space: nowrap; }
.kt-belt-meta { font-size: .78em; color: var(--muted); white-space: nowrap; }
.kt-belt-meta code { color: var(--text); }
.kt-belt-note { font-size: .82em; font-weight: 800; color: var(--kt-bad); white-space: nowrap; }

.kt-body { display: grid; grid-template-columns: minmax(0, 1fr) minmax(360px, 400px); gap: 14px; align-items: start; }
.kt-col { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
.kt-side { position: sticky; top: 12px; display: flex; flex-direction: column; gap: 14px; min-width: 0; max-height: calc(100vh - 24px); overflow-y: auto; scrollbar-width: thin; }
.kt-side .kt-feed { display: flex; flex-direction: column; flex: 1 1 auto; min-height: 240px; }
.kt-side .kt-feed-list { flex: 1 1 auto; min-height: 0; max-height: none; }
@media (max-width: 1240px) { .kt-body { grid-template-columns: minmax(0, 1fr); } .kt-side { position: static; max-height: none; } .kt-side .kt-feed-list { max-height: 460px; } }

.kt-wall-score { font-size: 1.4em; font-weight: 850; font-variant-numeric: tabular-nums; color: var(--text-strong); }
.kt-wall-cmd { padding: 1px 7px; border-radius: 6px; font-size: .8em; color: var(--muted); background: color-mix(in srgb, var(--text) 6%, transparent); }
.kt-wall-at { font-size: .8em; }

.kt-wall-empty { margin: 4px 0; }
.kt-spark-row { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: 10px; margin: -2px 0 10px; font-size: .78em; color: var(--muted); }
.kt-spark { display: block; width: 100%; height: 40px; overflow: visible; }
.kt-spark-total { stroke: var(--border-strong, var(--muted)); stroke-dasharray: 3 3; }
.kt-spark-area { fill: color-mix(in srgb, var(--kt-ok) 20%, transparent); }
.kt-spark-line { fill: none; stroke: var(--kt-ok); stroke-width: 2; stroke-linejoin: round; }
.kt-spark-pt.is-pass { fill: var(--kt-ok); } .kt-spark-pt.is-fail { fill: var(--kt-bad); }
.kt-spark-label { fill: var(--text-strong); font-size: 10px; font-weight: 800; }
.kt-wall-grid { display: flex; flex-wrap: wrap; gap: 6px; }
.kt-ac { display: flex; flex-direction: column; gap: 3px; }
.kt-ac-label { padding-left: 3px; font-size: .74em; font-weight: 800; color: var(--muted); }
.kt-group-label { padding-left: 3px; font-size: .82em; font-weight: 900; letter-spacing: .04em; color: var(--text-strong); }
.kt-ac-cells { display: flex; gap: 4px; }
.kt-ac.is-multi .kt-ac-cells { padding: 3px; border-radius: 13px; border: 1px dashed var(--border-strong, var(--border)); }
.kt-cell { position: relative; width: 54px; height: 54px; padding: 0; border: 0; border-radius: 12px; background: none; font: inherit; cursor: pointer; perspective: 320px; transition: opacity .3s; }
.kt-cell.is-pass { --kt-c: var(--kt-ok); } .kt-cell.is-fail { --kt-c: var(--kt-bad); } .kt-cell.is-skip { --kt-c: var(--muted); }
.kt-cell-face { position: absolute; inset: 0; display: grid; grid-template-rows: auto 1fr; padding: 4px 6px; border-radius: 12px; text-align: left;
  border: 2px solid var(--kt-c); background: color-mix(in srgb, var(--kt-c) 15%, var(--card)); color: var(--text-strong); transform-origin: 50% 50%; backface-visibility: hidden; }
.kt-cell.is-pass .kt-cell-face { background: var(--kt-ok-solid); border-color: color-mix(in srgb, var(--kt-ok) 75%, transparent); color: #fff; }
.kt-cell.is-skip .kt-cell-face { border-style: dashed; color: var(--muted); }
.kt-cell-ac { font-size: .72em; font-weight: 850; white-space: nowrap; }
.kt-cell-glyph { align-self: center; justify-self: center; margin-top: -4px; font-size: 1.4em; font-weight: 900; line-height: 1; }
.kt-cell.is-fail .kt-cell-glyph { color: var(--kt-bad); }
.kt-cell-owner { position: absolute; right: 3px; bottom: 1px; font-size: 13px; }
.kt-cell-face.is-flip { animation: kt-flip .85s cubic-bezier(.2,.8,.25,1) 1, kt-burst 1.3s ease-out 1; }
.kt-cell:hover .kt-cell-face, .kt-cell:focus-visible .kt-cell-face { box-shadow: 0 0 0 2px var(--accent); }
.kt-cell.is-dim { opacity: .28; }
.kt-cell.is-hot .kt-cell-face { box-shadow: 0 0 0 2px var(--accent); }
.kt-wall-inspect { display: flex; flex-wrap: wrap; align-items: baseline; gap: 3px 10px; min-height: 2.6em; margin-top: 10px; padding: 7px 10px; border-radius: 10px; font-size: .86em; background: color-mix(in srgb, var(--text) 4.5%, transparent); }
.kt-wall-inspect.is-fail { background: color-mix(in srgb, var(--kt-bad) 9%, transparent); }
.kt-wall-inspect strong { color: var(--text-strong); }
.kt-fail-msg { color: var(--kt-bad); font-weight: 750; }
.kt-inspect-owner { margin-left: 8px; }

.kt-feed-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 1px; max-height: 460px; overflow-y: auto; scrollbar-width: thin; }
.kt-ev { display: grid; grid-template-columns: 1.6em minmax(0, 1fr) auto auto; align-items: center; gap: 8px; padding: 5px 6px; border-radius: 8px; font-size: .88em; }
.kt-ev:hover { background: color-mix(in srgb, var(--text) 5%, transparent); }
.kt-ev-icon { text-align: center; }
.kt-ev-text { min-width: 0; overflow-wrap: anywhere; color: var(--text); }
.kt-ev.is-tool .kt-ev-text { color: var(--muted); }
.kt-ev.tone-bad .kt-ev-text { color: var(--kt-bad); font-weight: 750; }
.kt-ev.is-merged .kt-ev-text, .kt-ev.is-done .kt-ev-text { color: var(--kt-ok); }
.kt-ev.is-handoff .kt-ev-text { color: var(--kt-handoff); }
.kt-ev.is-new { animation: kt-ev-in 1.6s ease-out 1; }
.kt-ev-roles { display: inline-flex; align-items: center; gap: 2px; color: var(--muted); font-size: .9em; }
.kt-ev-role { appearance: none; padding: 0 4px; border-radius: 7px; border: 1px solid var(--border); background: var(--bg-elevated, var(--card)); font-size: 13px; line-height: 1.5; cursor: pointer; }
.kt-ev-role:hover { border-color: var(--accent); }
.kt-ev-time { color: var(--muted); font-size: .84em; white-space: nowrap; font-variant-numeric: tabular-nums; }
.kt-feed-empty { padding: 8px 6px; }
.kt-filter { appearance: none; font: inherit; font-size: .82em; font-weight: 700; padding: 2px 10px; border-radius: 999px; cursor: pointer; border: 1px solid var(--accent); background: color-mix(in srgb, var(--accent) 14%, transparent); color: var(--text-strong); }
.kt-check { margin-left: auto; display: inline-flex; align-items: center; gap: 4px; font-size: .82em; color: var(--muted); cursor: pointer; }

/* ---------- lanes ---------- */
.kt-lanes { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.kt-lane { position: relative; display: grid; grid-template-columns: 236px minmax(0, 1.2fr) minmax(0, 1fr); grid-template-areas: "id live work" "id track track";
  gap: 6px 16px; padding: 12px 14px 10px 18px; border-radius: 14px; border: 1px solid var(--border); background: var(--card); overflow: hidden;
  transition: opacity .3s, box-shadow .3s, border-color .3s; scroll-margin: 16px; }
.kt-lane::before { content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 4px; background: var(--kt-tone); }
.kt-lane.is-compact { grid-template-areas: "id live live" "id track track"; }
.kt-lane:is(.is-running, .is-fixing) { border-color: color-mix(in srgb, var(--kt-tone) 55%, var(--border));
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--kt-tone) 30%, transparent), 0 10px 30px -16px var(--kt-tone);
  background: linear-gradient(100deg, color-mix(in srgb, var(--kt-tone) 8%, var(--card)), var(--card) 45%); }
.kt-lane:is(.is-merged, .tone-ok) { background: linear-gradient(100deg, color-mix(in srgb, var(--kt-ok) 6%, var(--card)), var(--card) 40%); }
.kt-lane:is(.is-stalled, .is-awaiting_approval, .is-failed) { border-color: var(--kt-tone); box-shadow: 0 0 0 1px var(--kt-tone); }
.kt-lane.is-stalled { background-image: repeating-linear-gradient(135deg, color-mix(in srgb, var(--kt-warn) 7%, transparent) 0 10px, transparent 10px 20px); }
.kt-lane.is-waiting { background: color-mix(in srgb, var(--card) 70%, transparent); border-style: dashed; }
.kt-lane.is-dim { opacity: .42; }
.kt-lane.is-focus { border-color: var(--accent); box-shadow: 0 0 0 2px color-mix(in srgb, var(--accent) 55%, transparent); }
.kt-lane.is-followed { font-size: 1.07em; border-color: var(--kt-tone); box-shadow: 0 0 0 2px var(--kt-tone), 0 16px 44px -16px var(--kt-tone); }
.kt-lane.is-followed::after { content: 'Following'; position: absolute; top: 8px; right: 10px; padding: 1px 8px; border-radius: 999px; font-size: .72em; font-weight: 800; background: var(--kt-tone); color: var(--kt-on); }
.kt-lane-bump { position: absolute; inset: 0; border-radius: inherit; pointer-events: none; animation: kt-bump 1.8s ease-out 1 forwards; }
.kt-lane-axis { padding: 0 14px 0 18px; border: 0; background: none; box-shadow: none; }
.kt-lane-axis::before { display: none; }
.kt-axis-title { grid-area: id; align-self: end; font-size: .76em; color: var(--muted); white-space: nowrap; }
.kt-axis { grid-area: track; position: relative; height: 16px; }
.kt-axis-tick { position: absolute; top: 0; transform: translateX(-50%); font-size: .76em; color: var(--muted); font-variant-numeric: tabular-nums; }
.kt-axis-tick:first-child { transform: none; }
.kt-axis-tick:last-child { transform: translateX(-100%); }
.kt-lane-id { grid-area: id; display: grid; grid-template-columns: 52px minmax(0, 1fr); gap: 4px 10px; align-content: start; }
.kt-avatar { width: 52px; height: 52px; padding: 0; display: grid; place-items: center; border-radius: 16px; font-size: 27px; cursor: pointer;
  border: 2px solid var(--kt-tone); background: color-mix(in srgb, var(--kt-tone) 13%, var(--card)); transition: box-shadow .3s; }
.kt-lane.is-waiting .kt-avatar span { filter: grayscale(1); opacity: .55; }
.kt-lane:is(.is-merged, .tone-ok) .kt-avatar { background: var(--kt-ok-solid); border-color: var(--kt-ok-solid); }
.kt-lane:is(.is-running, .is-fixing) .kt-avatar { animation: kt-glow 2.4s ease-in-out infinite; }
.kt-lane-who { display: flex; flex-direction: column; justify-content: center; gap: 5px; min-width: 0; }
.kt-lane-name { display: flex; align-items: center; gap: 6px; font-size: 1.18em; line-height: 1.2; font-weight: 850; color: var(--text-strong); }
.kt-lane-doing { font-size: 12px; color: var(--muted); margin: 1px 0 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.kt-lane-doing.is-sent-back { color: var(--kt-fix); font-weight: 650; }
.kt-lane-tag { display: flex; align-items: center; gap: 6px; min-width: 0; }
.kt-lane-model { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: .74em; color: var(--muted); }
.kt-lane-stats { grid-column: 1 / -1; display: flex; flex-wrap: wrap; gap: 1px 10px; margin: 6px 0 0; font-size: .82em; color: var(--muted); font-variant-numeric: tabular-nums; }
.kt-lane-stats b { font-weight: 750; color: var(--text); }
.kt-lane-live { grid-area: live; display: flex; flex-direction: column; gap: 7px; min-width: 0; }
.kt-lane-work { grid-area: work; display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.kt-situation { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 8px; padding: 6px 10px; border-radius: 10px; font-size: .93em;
  border: 1px solid color-mix(in srgb, var(--kt-tone) 42%, transparent); background: color-mix(in srgb, var(--kt-tone) 10%, transparent); color: var(--text); }
.kt-situation strong { color: var(--kt-tone); font-weight: 800; }
.kt-situation:is(.tone-ok, .tone-done) { padding: 0; border: 0; background: none; }
.kt-situation.tone-idle { background: none; border-style: dashed; }
.kt-situation.tone-idle strong { color: var(--text-strong); }
.kt-situation:is(.tone-warn, .tone-approve, .tone-bad) { font-weight: 600; }
.kt-summary { color: var(--text); overflow-wrap: anywhere; }
.kt-deps { display: flex; flex-wrap: wrap; gap: 6px; }
.kt-chip-role { appearance: none; font: inherit; font-size: .86em; font-weight: 650; padding: 1px 9px; border-radius: 999px; cursor: pointer;
  border: 1px solid color-mix(in srgb, var(--kt-tone) 48%, transparent); background: color-mix(in srgb, var(--kt-tone) 11%, transparent); color: var(--kt-tone); }
.kt-violation { padding: 6px 10px; border-radius: 10px; font-size: .93em; font-weight: 800; color: var(--kt-bad);
  border: 1px solid color-mix(in srgb, var(--kt-bad) 60%, transparent); background: color-mix(in srgb, var(--kt-bad) 13%, transparent); }
.kt-ticker { display: flex; align-items: center; gap: 6px; min-width: 0; font-weight: 700; color: var(--kt-tone); }
.kt-ticker-text { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; animation: kt-tick-in .45s ease-out 1; }
.kt-caret { display: inline-block; flex: none; width: .5em; height: 1.05em; margin-left: 2px; vertical-align: -.15em; background: currentColor; animation: kt-caret 1s steps(1) infinite; }
.kt-tail { margin: 0; display: flex; flex-direction: column; justify-content: flex-end; max-height: 4.9em; overflow: hidden; padding: 6px 10px; font-size: .92em; line-height: 1.55; color: var(--text);
  border-left: 3px solid color-mix(in srgb, var(--kt-tone) 65%, transparent); border-radius: 0 10px 10px 0; background: color-mix(in srgb, var(--text) 4%, transparent);
  -webkit-mask-image: linear-gradient(to bottom, transparent 0, #000 1.5em); mask-image: linear-gradient(to bottom, transparent 0, #000 1.5em); }
.kt-tail.is-fresh { animation: kt-fade-in .8s ease-out 1; }
.kt-lane.is-followed .kt-tail { max-height: 8em; }
.kt-tools { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 5px; font-size: .8em; }
.kt-tools li { display: inline-flex; align-items: center; gap: 5px; max-width: 220px; padding: 2px 8px; border-radius: 8px; border: 1px solid var(--border); background: var(--kt-glass); color: var(--muted); }
.kt-tools li .kt-mono { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--text); }
.kt-tools li time { font-size: .92em; white-space: nowrap; }
.kt-tools li.is-last { border-color: color-mix(in srgb, var(--kt-tone) 60%, transparent); background: color-mix(in srgb, var(--kt-tone) 12%, transparent); }
.kt-files-head { display: flex; align-items: baseline; gap: 8px; font-size: .84em; font-weight: 750; color: var(--text-strong); }
.kt-add { color: var(--kt-ok); font-weight: 750; } .kt-del { color: var(--kt-bad); font-weight: 750; }
.kt-files { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 3px; font-size: .8em; }
.kt-files li { display: grid; grid-template-columns: 1.3em minmax(0, 1fr) 64px 5.6em; align-items: center; gap: 6px; }
.kt-file-st { text-align: center; font-family: var(--mono, monospace); font-weight: 850; }
.kt-file-st.is-A { color: var(--kt-ok); } .kt-file-st.is-M { color: var(--kt-warn); } .kt-file-st.is-D { color: var(--kt-bad); }
.kt-file-path { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--text); }
.kt-file-bar { display: flex; height: 7px; border-radius: 4px; overflow: hidden; background: color-mix(in srgb, var(--muted) 15%, transparent); }
.kt-bar-add { background: var(--kt-ok); } .kt-bar-del { background: var(--kt-bad); }
.kt-file-num { text-align: right; white-space: nowrap; }
.kt-files li.is-violation .kt-file-path { color: var(--kt-bad); font-weight: 800; text-decoration: underline wavy color-mix(in srgb, var(--kt-bad) 70%, transparent); text-underline-offset: 3px; }
.kt-files li.is-violation .kt-file-st { color: var(--kt-bad); }
.kt-files li.kt-more { display: block; font-size: .95em; }
.kt-commits { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 2px; font-size: .8em; }
.kt-commits li { display: flex; gap: 6px; min-width: 0; }
.kt-commits code { flex: none; color: var(--kt-handoff); }
.kt-commits span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.kt-owned { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; font-size: .78em; }
.kt-owned-case { padding: 1px 7px; border-radius: 6px; font-weight: 800; font-family: var(--mono, monospace); }
.kt-owned-case sub { font-size: .72em; margin-left: 2px; opacity: .75; vertical-align: baseline; }
.kt-owned-case.is-pass { color: var(--kt-ok); background: color-mix(in srgb, var(--kt-ok) 13%, transparent); }
.kt-owned-case.is-fail { color: var(--kt-bad); background: color-mix(in srgb, var(--kt-bad) 13%, transparent); }
.kt-owned-case.is-skip { color: var(--muted); background: var(--kt-glass); }
.kt-nothing { margin: 0; font-size: .84em; }
.kt-track { grid-area: track; position: relative; height: 14px; margin-top: 2px; }
.kt-track-line { position: absolute; left: 0; right: 0; top: 6px; height: 2px; border-radius: 1px; background: color-mix(in srgb, var(--muted) 22%, transparent); }
.kt-track-span { position: absolute; top: 3px; height: 8px; border-radius: 4px; background: color-mix(in srgb, var(--text) 34%, transparent); }
.kt-track-span.is-fix { background: color-mix(in srgb, var(--kt-fix) 65%, transparent); }
.kt-track-span.is-live { background: var(--kt-tone); box-shadow: 0 0 10px color-mix(in srgb, var(--kt-tone) 70%, transparent); }
.kt-track-span.is-live::after { content: ''; position: absolute; right: -3px; top: -3px; width: 14px; height: 14px; border-radius: 50%; background: var(--kt-tone); box-shadow: 0 0 10px var(--kt-tone); animation: kt-blink 1.4s ease-in-out infinite; }
.kt-track-mark { position: absolute; top: 0; width: 4px; height: 14px; margin-left: -2px; border-radius: 2px; background: var(--muted); }
.kt-track-mark.is-commit { top: 4px; width: 6px; height: 6px; margin-left: -3px; border-radius: 50%; background: var(--text-strong); box-shadow: 0 0 0 2px var(--card); }
.kt-track-mark.is-merged { background: var(--kt-ok); }
.kt-track-mark:is(.is-conflict, .is-bounce, .is-violation) { background: var(--kt-bad); }

/* ---------- the empty state and the probe ---------- */
.kt-empty { display: grid; gap: 22px; padding: 28px 30px; border-radius: 22px; border: 1px solid var(--border);
  background: radial-gradient(90% 90% at 0% 0%, color-mix(in srgb, var(--accent) 16%, transparent), transparent 60%), var(--card); }
@media (max-width: 1000px) { .kt-team-intro { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 1000px) { .kt-team-intro.is-phased { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
.kt-role-icon { display: inline-block; vertical-align: -0.18em; flex: none; }
.kt-start textarea::placeholder { color: var(--muted); font-weight: 400; }
.kt-debug summary { cursor: pointer; font-size: .84em; color: var(--muted); }
.kt-debug pre { max-height: 320px; overflow: auto; margin: 8px 0 0; padding: 10px 12px; border-radius: 10px; font-size: 12px; background: var(--bg-elevated, var(--card)); border: 1px solid var(--border); }

.kt-root:fullscreen { background: var(--bg); }

/* ---------- Outputs: each step's deliverables ---------- */
.kt-grow { flex: 1 1 auto; }
.kt-folder { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.kt-folder-path { padding: 4px 8px; border-radius: 8px; background: var(--kt-glass); border: 1px solid var(--border); overflow-wrap: anywhere; user-select: all; }
.kt-film-acts { display: inline-flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-right: 8px; }
.kt-folder-acts { display: inline-flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.kt-folder-panel { display: grid; gap: 8px; padding: 10px 14px; border-radius: 12px; border: 1px solid var(--border); background: var(--card); }
.kt-folder-panel-head { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; }
.kt-pane-folder { margin-top: 2px; font-size: .9em; }
.kt-pad { padding: 12px 14px; margin: 0; }
.kt-btn.is-small { padding: 4px 10px; font-size: .84em; border-radius: 8px; }
.kt-seg { display: inline-flex; gap: 4px; }
.kt-out-btn { grid-column: 1 / -1; justify-self: start; appearance: none; border: 0; background: none; padding: 2px 0 0; font: inherit; font-size: .84em; font-weight: 750; color: var(--accent); cursor: pointer; }
.kt-out-btn:hover { text-decoration: underline; }
.kt-file-open { appearance: none; border: 0; background: none; padding: 0; font: inherit; text-align: left; cursor: pointer; }
.kt-file-open:hover { color: var(--accent); text-decoration: underline; }
.kt-drawer-backdrop { position: fixed; inset: 0; z-index: 80; display: flex; justify-content: flex-end; background: color-mix(in srgb, #05030a 46%, transparent); animation: kt-fade-in .16s ease-out; }
.kt-drawer { width: min(1240px, 96vw); height: 100%; display: flex; flex-direction: column; min-height: 0; background: var(--bg, var(--card)); color: var(--text);
  border-left: 1px solid var(--border-strong, var(--border)); box-shadow: -30px 0 80px rgba(0, 0, 0, .38); }
.kt-drawer-top { display: flex; align-items: center; gap: 10px; padding: 14px 20px 10px; }
.kt-drawer-top h2 { margin: 0; font-size: 1.12em; color: var(--text-strong); }
.kt-steps { display: flex; gap: 6px; padding: 4px 20px 12px; overflow-x: auto; border-bottom: 1px solid var(--border); }
.kt-step { appearance: none; display: inline-flex; align-items: center; gap: 6px; padding: 5px 12px 5px 6px; border-radius: 999px; cursor: pointer; white-space: nowrap; font: inherit; font-size: .9em; font-weight: 700;
  border: 1px solid color-mix(in srgb, var(--kt-tone, var(--border)) 45%, var(--border)); background: color-mix(in srgb, var(--kt-tone, var(--muted)) 8%, var(--card)); color: var(--text); }
.kt-step-n { display: inline-grid; place-items: center; width: 20px; height: 20px; border-radius: 50%; font-size: .78em; background: color-mix(in srgb, var(--kt-tone, var(--muted)) 30%, transparent); color: var(--text-strong); }
.kt-step.is-product { padding-left: 12px; }
.kt-step.is-on { border-color: var(--accent); background: color-mix(in srgb, var(--accent) 22%, var(--card)); color: var(--text-strong); box-shadow: 0 0 0 2px color-mix(in srgb, var(--accent) 35%, transparent); }
.kt-pane { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; }
.kt-pane-head { padding: 12px 20px 0; display: grid; gap: 6px; }
.kt-pane-who { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.kt-pane-who h3 { margin: 0; font-size: 1.2em; color: var(--text-strong); }
.kt-pane-emoji { color: var(--text-strong); }
.kt-pane-scope { margin: 0; font-size: .86em; }
.kt-tabs { display: flex; gap: 2px; border-bottom: 1px solid var(--border); margin-top: 4px; }
.kt-tab { appearance: none; border: 0; background: none; padding: 9px 14px; margin-bottom: -1px; font: inherit; font-weight: 750; color: var(--muted); cursor: pointer; border-bottom: 2px solid transparent; }
.kt-tab sub { font-size: .72em; margin-left: 3px; vertical-align: baseline; opacity: .8; }
.kt-tab[aria-selected="true"] { color: var(--text-strong); border-bottom-color: var(--accent); }
.kt-tab:hover { color: var(--text-strong); }
.kt-pane-body { flex: 1 1 auto; min-height: 0; overflow: auto; padding: 14px 20px 26px; }
.kt-files-pane { display: grid; grid-template-columns: minmax(220px, 310px) minmax(0, 1fr); gap: 14px; height: 100%; min-height: 420px; }
.kt-flist { overflow: auto; min-height: 0; }
.kt-flist ul { list-style: none; margin: 0 0 12px; padding: 0; display: grid; gap: 2px; }
.kt-flist-h { margin: 4px 0 6px; font-size: .78em; font-weight: 800; letter-spacing: .04em; color: var(--muted); }
.kt-frow { appearance: none; width: 100%; display: grid; grid-template-columns: 1.3em minmax(0, 1fr) auto; gap: 6px; align-items: center; padding: 5px 8px; border-radius: 8px; border: 1px solid transparent;
  background: none; font: inherit; font-size: .86em; color: var(--text); text-align: left; cursor: pointer; }
.kt-frow:hover { background: var(--kt-glass); }
.kt-frow.is-on { border-color: var(--accent); background: color-mix(in srgb, var(--accent) 14%, transparent); }
.kt-frow-path { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.kt-frow-num { font-size: .92em; white-space: nowrap; }
.kt-fview { min-width: 0; min-height: 0; display: flex; flex-direction: column; border: 1px solid var(--border); border-radius: 12px; background: var(--card); overflow: hidden; }
.kt-fview-bar { display: flex; align-items: center; gap: 8px; padding: 8px 12px; border-bottom: 1px solid var(--border); flex-wrap: wrap; }
.kt-fview-path { font-weight: 750; color: var(--text-strong); overflow-wrap: anywhere; }
.kt-fview-body { flex: 1 1 auto; min-height: 0; overflow: auto; }
.kt-code { list-style: none; margin: 0; padding: 8px 0 12px; counter-reset: kt-ln; font-family: var(--mono, ui-monospace, monospace); font-size: 12.5px; line-height: 1.6; }
.kt-code li { counter-increment: kt-ln; display: grid; grid-template-columns: 4.4em minmax(0, 1fr); }
.kt-code li::before { content: counter(kt-ln); text-align: right; padding-right: 14px; color: var(--muted); opacity: .65; user-select: none; }
.kt-code code { white-space: pre-wrap; overflow-wrap: anywhere; font-size: 1em; padding-right: 12px; }
.kt-code.is-diff li.is-add { background: color-mix(in srgb, var(--kt-ok) 15%, transparent); }
.kt-code.is-diff li.is-add code { color: var(--text-strong); }
.kt-code.is-diff li.is-del { background: color-mix(in srgb, var(--kt-bad) 15%, transparent); }
.kt-code.is-diff li.is-hunk { color: var(--kt-info); background: color-mix(in srgb, var(--kt-info) 8%, transparent); }
.kt-code.is-diff li.is-meta { color: var(--muted); }
.kt-md { padding: 14px 18px; overflow-wrap: anywhere; }
.kt-reply { max-width: 920px; padding: 4px 2px; }
.kt-rounds { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 8px; }
.kt-attempt-meta { margin: 0 0 10px; font-size: .86em; }
.kt-task { margin: 0; padding: 12px 14px; border-radius: 12px; border: 1px solid var(--border); background: var(--card); white-space: pre-wrap; overflow-wrap: anywhere; font-size: 12.5px; line-height: 1.6; }
.kt-calls { list-style: none; margin: 0; padding: 0; display: grid; }
.kt-calls li { display: grid; grid-template-columns: 4.2em 1.7em minmax(0, 1fr); gap: 6px; align-items: baseline; padding: 5px 2px; border-bottom: 1px dashed var(--border); font-size: .86em; }
.kt-calls li span:last-child { overflow-wrap: anywhere; }
@media (max-width: 900px) { .kt-files-pane { grid-template-columns: minmax(0, 1fr); } }

/* ---------- motion ---------- */
@keyframes kt-halo { 0%, 100% { opacity: .1; transform: scale(.985); } 50% { opacity: .55; transform: scale(1.025); } }
@keyframes kt-spin { to { transform: rotate(360deg); } }
/* ---------- the counters (Progress · Waiting on · Checks · Time) and the empty board ---------- */
.kt-kpi-waiting .kt-kpi-mid { font-size: 1.3em; color: var(--text-strong); }
.kt-kpi-waiting.is-wait .kt-kpi-mid { color: var(--kt-approve); }
.kt-root .kt-kpi-waiting.is-wait { border-color: var(--kit-wait); }
.kt-waiting-rows { list-style: none; margin: 8px 0 0; padding: 0; display: flex; flex-direction: column; gap: 4px; font-size: .9em; }
.kt-waiting-rows li { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 6px; }
.kt-waiting-rows b { color: var(--kt-tone); font-weight: 750; margin-right: 2px; }
.kt-waiting-rows .kt-chip-link { border: 0; background: transparent; padding: 0; font: inherit; color: var(--text); cursor: pointer; }
.kt-waiting-rows .kt-chip-link:hover { color: var(--accent); text-decoration: underline; text-underline-offset: 3px; }
.kt-kpi-progress .kt-role-dots { margin-top: 8px; }
.kt-kpi-time .kt-kpi-big { font-size: 2.2em; }
.kt-empty.is-plain { background: var(--card); gap: 14px; padding: 20px 24px; }
.kt-empty-line { margin: 0; font-size: 1.05em; color: var(--text-strong); }

/* ---------- a phase's gates (a team file's own phases), the graph that scrolls sideways ---------- */
.kt-phase-gate { font-size: 12px; font-weight: 700; fill: var(--muted); }
.kt-phase-gate.is-approved { fill: var(--kt-ok); }
.kt-phase-gate.is-pending, .kt-phase-gate.is-discussing { fill: var(--kt-approve); }
.kt-phasebar-gates { font-weight: 600; color: var(--muted); }
.kt-phasebar-gate.is-approved { color: var(--kt-ok); }
.kt-phasebar-gate.is-pending, .kt-phasebar-gate.is-discussing { color: var(--kt-approve); }
.kt-graph.is-wide { overflow-x: auto; overflow-y: hidden; scrollbar-width: thin; }
.kt-graph.is-wide > .kt-legend { position: sticky; left: 0; }

/* ---------- Film and stills ---------- */
.kt-media-empty { margin: 4px 0 2px; }
.kt-media.is-drawer { border: 0; padding: 0; background: transparent; }
.kt-media-videos { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; margin-bottom: 14px; }
.kt-media-videos.has-list { grid-template-columns: minmax(0, 1fr) minmax(180px, 260px); align-items: start; }
@media (max-width: 900px) { .kt-media-videos.has-list { grid-template-columns: minmax(0, 1fr); } }
.kt-media-stage { margin: 0; min-width: 0; }
.kt-media-player { display: block; width: 100%; max-height: 62vh; aspect-ratio: 16 / 9; background: #000; border-radius: var(--kit-r-cell, 10px); }
.kt-media-stage figcaption { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; margin-top: 8px; }
.kt-media-stage figcaption b, .kt-lightbox figcaption b { color: var(--text-strong); }
.kt-media-stage code, .kt-lightbox code { font-family: var(--mono); font-size: .9em; }
.kt-media-bad { display: flex; align-items: center; justify-content: center; aspect-ratio: 16 / 9; margin: 0; padding: 12px; text-align: center; border-radius: var(--kit-r-cell, 10px);
  border: 1px dashed var(--border-strong, var(--border)); color: var(--muted); }
.kt-media-vlist { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; max-height: 62vh; overflow-y: auto; }
.kt-media-vbtn { all: unset; box-sizing: border-box; width: 100%; display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 2px 8px; padding: 8px 10px; cursor: pointer;
  border-radius: var(--kit-r-cell, 10px); border: 1px solid var(--border); background: var(--card); }
.kt-media-vbtn small { grid-column: 2; }
.kt-media-vbtn b { color: var(--text-strong); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.kt-media-vbtn:hover { border-color: var(--accent); }
.kt-media-vbtn[aria-pressed="true"] { border-color: var(--accent); background: color-mix(in srgb, var(--accent) 14%, var(--card)); }
.kt-media-vbtn:focus-visible, .kt-media-thumb:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.kt-media-grid { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; }
.kt-media-thumb { all: unset; box-sizing: border-box; width: 100%; display: flex; flex-direction: column; gap: 4px; cursor: zoom-in; padding: 6px; border-radius: var(--kit-r-cell, 10px);
  border: 1px solid var(--border); background: var(--card); }
.kt-media-thumb:hover { border-color: var(--accent); }
.kt-media-thumb img, .kt-media-noimg { display: block; width: 100%; aspect-ratio: 16 / 9; object-fit: cover; border-radius: 6px; background: color-mix(in srgb, var(--text) 6%, transparent); }
.kt-media-noimg { display: flex; align-items: center; justify-content: center; color: var(--muted); font-size: .86em; }
.kt-media-name { font-size: .9em; font-weight: 650; color: var(--text); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.kt-media-thumb small { font-size: .8em; }
.kt-media-more { margin-top: 10px; }
.kt-lightbox { position: fixed; inset: 0; z-index: 2147483100; display: flex; align-items: center; justify-content: center; padding: 3vh 3vw;
  background: color-mix(in srgb, #05030a 78%, transparent); animation: kt-fade-in .16s ease-out; }
.kt-lightbox figure { margin: 0; display: flex; flex-direction: column; gap: 10px; max-width: 100%; max-height: 100%; }
.kt-lightbox img { display: block; max-width: 94vw; max-height: 82vh; object-fit: contain; margin: 0 auto; border-radius: 8px; background: #000; }
.kt-lightbox figcaption { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; padding: 8px 12px; border-radius: 10px; background: var(--card); color: var(--text); }
.kt-lightbox .kt-grow { flex: 1; }

/* Pictures: one card per stage; Sample films: one card per film (Previews.tsx, Samples.tsx, Viewer.tsx) */
.kt-previews .kt-card-head, .kt-shelf .kt-card-head, .kt-sheet .kt-card-head { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; }
.kt-previews .kt-grow, .kt-sheet .kt-grow { flex: 1; }
.kt-previews-empty { margin: 4px 0 2px; }
.kt-previews-row { list-style: none; margin: 0; padding: 2px 2px 8px; display: grid; grid-auto-flow: column; grid-auto-columns: minmax(200px, 240px); gap: 12px; overflow-x: auto; scroll-snap-type: x proximity; }
.kt-previews-row > li { scroll-snap-align: start; }
.kt-preview, .kt-sample { all: unset; box-sizing: border-box; width: 100%; display: flex; flex-direction: column; gap: 4px; cursor: pointer; padding: 8px; border-radius: var(--kit-r-cell, 10px);
  border: 1px solid var(--border); background: var(--card); transition: border-color .15s, transform .15s; }
.kt-preview:hover, .kt-sample:hover { border-color: var(--accent); transform: translateY(-1px); }
.kt-preview:focus-visible, .kt-sample:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.kt-preview.is-fresh { border-color: color-mix(in srgb, var(--accent) 60%, var(--border)); }
.kt-preview-img { position: relative; display: block; border-radius: 7px; overflow: hidden; background: #0d0b12; aspect-ratio: 16 / 9; }
.kt-preview-img img { display: block; width: 100%; height: 100%; object-fit: cover; }
.kt-preview-img .kt-media-noimg { height: 100%; aspect-ratio: auto; }
.kt-preview-play { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: 40px; height: 40px; border-radius: 50%; display: flex; align-items: center; justify-content: center;
  font-size: 16px; color: #fff; background: color-mix(in srgb, #000 55%, transparent); box-shadow: 0 0 0 2px color-mix(in srgb, #fff 70%, transparent); pointer-events: none; }
.kt-preview-count, .kt-preview-new, .kt-sample-status { position: absolute; padding: 1px 7px; border-radius: 999px; font-size: .76em; font-weight: 650; color: #fff; background: color-mix(in srgb, #000 62%, transparent); }
.kt-preview-count { right: 6px; bottom: 6px; }
.kt-preview-new { left: 6px; top: 6px; background: var(--accent); }
.kt-sample-status { left: 6px; top: 6px; }
.kt-preview-wip { position: absolute; right: 6px; top: 6px; padding: 1px 7px; border-radius: 999px; font-size: .76em; font-weight: 650; color: #3b2a00; background: #f5c451; }
.kt-sample-status.is-signed { background: #1f8f4e; }
.kt-preview-stage { font-size: .78em; font-weight: 700; letter-spacing: .02em; color: var(--accent); }
.kt-preview-name, .kt-sample-title { font-weight: 650; color: var(--text-strong, var(--text)); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.kt-preview small { font-size: .8em; }
.kt-samples { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 14px; }
.kt-samples.is-compact { grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); }
.kt-sample-title { white-space: normal; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; line-height: 1.35; }
.kt-sample-line { font-size: .84em; color: var(--muted); line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.kt-sample-tags { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 2px; }
.kt-tag { font-size: .74em; padding: 1px 7px; border-radius: 999px; border: 1px solid var(--border); color: var(--muted); background: color-mix(in srgb, var(--text) 4%, transparent); }
.kt-sample-detail { line-height: 1.5; }
.kt-shelf { margin-top: 14px; }
.kt-sheet-back { position: fixed; inset: 0; z-index: 2147483000; display: flex; align-items: flex-start; justify-content: center; padding: 5vh 4vw; overflow-y: auto;
  background: color-mix(in srgb, #05030a 55%, transparent); animation: kt-fade-in .16s ease-out; }
.kt-sheet { width: min(1200px, 100%); padding: 16px 18px; box-shadow: 0 20px 60px rgba(0, 0, 0, .35); }
.kt-viewer-video { display: block; max-width: 94vw; max-height: 78vh; width: min(1280px, 94vw); aspect-ratio: 16 / 9; margin: 0 auto; border-radius: 8px; background: #000; }

/* Gate multi-choice and branch questions (Header.tsx MultiQuestion) */
.kt-gate-branch-hint { padding: 4px 8px; border-radius: 8px; font-size: .9em; color: var(--text-strong); background: color-mix(in srgb, var(--kt-handoff) 12%, transparent); border: 1px dashed color-mix(in srgb, var(--kt-handoff) 50%, var(--border)); }
.kt-gate-q.is-branch { border-color: color-mix(in srgb, var(--kt-handoff) 45%, var(--border)); }
.kt-gate-q .kt-tag { margin-left: 6px; }
.kt-gate-chip-label { color: var(--kt-handoff); border-color: color-mix(in srgb, var(--kt-handoff) 45%, var(--border)); }

/* Branches (Branches.tsx): banner, branch cards, side-by-side comparison */
.kt-banner.is-branched, .kt-banner.is-split { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 10px;
  border-color: color-mix(in srgb, var(--kt-handoff) 55%, var(--border)); background: color-mix(in srgb, var(--kt-handoff) 9%, var(--card)); }
.kt-banner.is-branched .kt-chip-link { border: 0; background: transparent; padding: 0 2px; font: inherit; font-weight: 700; color: var(--accent); cursor: pointer; }
.kt-banner.is-branched .kt-chip-link:hover { text-decoration: underline; text-underline-offset: 3px; }
.kt-branches .kt-card-head { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; }
.kt-branch-row { list-style: none; margin: 0; padding: 2px 2px 6px; display: grid; grid-auto-flow: column; grid-auto-columns: minmax(220px, 260px); gap: 12px; overflow-x: auto; }
.kt-branch { all: unset; box-sizing: border-box; width: 100%; display: flex; flex-direction: column; gap: 4px; cursor: pointer; padding: 8px; border-radius: var(--kit-r-cell, 10px);
  border: 1px solid var(--border); background: var(--card); transition: border-color .15s, transform .15s; }
.kt-branch:hover { border-color: var(--accent); transform: translateY(-1px); }
.kt-branch:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.kt-branch.is-wait { border-color: var(--kit-wait, var(--kt-approve)); }
.kt-branch.is-current { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent); }
.kt-branch-name { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.kt-branch-name b { color: var(--text-strong); }
.kt-branch-state, .kt-compare-gate { font-size: .9em; font-weight: 650; color: var(--text); }
.kt-branch-state.is-wait, .kt-compare-gate.is-wait { color: var(--kt-approve); }
.kt-compare { width: min(1500px, 100%); }
.kt-compare-cols { display: grid; gap: 14px; overflow-x: auto; }
.kt-compare-col { min-width: 0; display: flex; flex-direction: column; gap: 8px; padding: 12px; border-radius: var(--kit-r-cell, 10px); border: 1px solid var(--border); background: var(--kt-glass); }
.kt-compare-col.is-wait { border-color: var(--kit-wait, var(--kt-approve)); }
.kt-compare-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.kt-compare-head b { font-size: 1.08em; color: var(--text-strong); }
.kt-compare-meta { margin: 0; font-size: .88em; }
.kt-compare-cut { margin: 0; display: grid; gap: 4px; }
.kt-compare-cut figcaption { font-size: .82em; overflow-wrap: anywhere; }
.kt-compare-video { display: block; width: 100%; aspect-ratio: 16 / 9; border-radius: 8px; background: #000; }
.kt-compare-novideo { aspect-ratio: 16 / 9; border-radius: 8px; padding: 8px; text-align: center; }
.kt-compare-sheets { display: grid; gap: 4px; font-size: .86em; }
.kt-compare-sheets ul { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(72px, 1fr)); gap: 6px; }
.kt-compare-thumb { all: unset; box-sizing: border-box; display: block; width: 100%; cursor: pointer; border-radius: 6px; border: 1px solid var(--border); overflow: hidden; }
.kt-compare-thumb:hover { border-color: var(--accent); }
.kt-compare-thumb:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.kt-compare-thumb img { display: block; width: 100%; aspect-ratio: 16 / 9; object-fit: cover; background: #0d0b12; }
.kt-compare-nosheet { margin: 0; font-size: .86em; }
.kt-compare-gate { margin: 0; }
.kt-compare-actions { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.kt-compare-confirm { padding: 8px 10px; font-size: .92em; }
.kt-compare-deliver { margin-top: 14px; padding-top: 12px; border-top: 1px solid var(--border); }
.kt-compare-deliver h3 { margin: 0 0 6px; font-size: 1em; color: var(--text-strong); }
.kt-compare-deliver ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
.kt-compare-deliver li { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }

/* Fan-out and inherited (Lanes.tsx): the paths of one template are gathered under its group heading; what was done before a branch is faded */
.kt-lane-group { display: flex; flex-direction: column; gap: 6px; padding: 8px 8px 8px 12px; border-radius: 14px; border: 1px dashed color-mix(in srgb, var(--kt-handoff) 45%, var(--border));
  background: color-mix(in srgb, var(--kt-handoff) 4%, transparent); }
.kt-lane-group-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 2px 4px; }
.kt-lane-group-head b { font-size: 1.08em; color: var(--text-strong); }
.kt-lane-group.is-inherited .kt-lane-group-head { opacity: .6; }
.kt-avatar.is-small { width: 30px; height: 30px; border-radius: 9px; font-size: 16px; }
.kt-lane.is-instance { margin-left: 10px; }
.kt-lane.is-inherited { opacity: .58; }
.kt-lane.is-inherited.is-focus { opacity: 1; }
.kt-lane-kind { font-size: .62em; font-weight: 700; letter-spacing: .02em; }
.kt-tool-log { max-height: 60vh; overflow: auto; white-space: pre; overflow-wrap: normal; }

/* Asset library (Library.tsx) */
.kt-library { width: min(1400px, 100%); }
.kt-lib-seg { flex: 0 0 auto; }
.kt-lib-counts { list-style: none; margin: 0 0 10px; padding: 0; display: flex; flex-wrap: wrap; gap: 6px; }
.kt-lib-count { appearance: none; font: inherit; font-size: .88em; display: inline-flex; align-items: baseline; gap: 6px; padding: 4px 10px; border-radius: var(--kit-r-cell, 10px); cursor: pointer;
  border: 1px solid var(--border); background: var(--kt-glass); color: var(--text); }
.kt-lib-count b { color: var(--text-strong); }
.kt-lib-count[aria-pressed="true"] { border-color: var(--accent); background: color-mix(in srgb, var(--accent) 16%, var(--card)); }
.kt-lib-filters, .kt-lib-batch { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 10px; }
.kt-lib-search, .kt-lib-by, .kt-lib-note { font: inherit; font-size: .93em; padding: 7px 10px; border-radius: 10px; border: 1px solid var(--border-strong, var(--border)); background: var(--bg); color: var(--text); }
.kt-lib-search { flex: 1 1 220px; min-width: 160px; }
.kt-lib-by { width: 8em; }
.kt-lib-note { flex: 1 1 260px; min-width: 180px; }
.kt-lib-batch { position: sticky; top: 0; z-index: 2; padding: 8px 10px; border-radius: var(--kit-r-cell, 10px); border: 1px solid var(--border); background: var(--card); }
.kt-lib-said { margin: 0 0 8px; }
.kt-assets { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 12px; }
.kt-asset { min-width: 0; display: flex; flex-direction: column; gap: 4px; padding: 8px; border-radius: var(--kit-r-cell, 10px); border: 1px solid var(--border); background: var(--card); }
.kt-asset.is-picked { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent); }
.kt-asset-img { position: relative; display: block; border-radius: 7px; overflow: hidden; background: #e2ded6; aspect-ratio: 4 / 3; }
.kt-asset-img img { display: block; width: 100%; height: 100%; object-fit: contain; }
.kt-asset-img img.is-wave { object-fit: fill; background: #f4f2ee; }
.kt-asset-img .kt-media-noimg { height: 100%; aspect-ratio: auto; border-radius: 0; text-align: center; padding: 6px; }
.kt-asset-open { all: unset; display: block; width: 100%; height: 100%; cursor: zoom-in; }
.kt-asset-open:focus-visible { outline: 2px solid var(--accent); outline-offset: -2px; }
.kt-asset-status { position: absolute; left: 6px; top: 6px; padding: 1px 7px; border-radius: 999px; font-size: .76em; font-weight: 650; color: #fff; background: color-mix(in srgb, #000 62%, transparent); }
.kt-asset-status.is-accepted { background: #1f8f4e; }
.kt-asset-status.is-deprecated { background: #a32a3b; }
.kt-asset-pick { position: absolute; right: 4px; top: 4px; display: grid; place-items: center; width: 26px; height: 26px; border-radius: 7px; background: color-mix(in srgb, #fff 80%, transparent); cursor: pointer; }
.kt-asset-pick input { width: 16px; height: 16px; margin: 0; cursor: pointer; }
.kt-asset-audio { width: 100%; height: 32px; }
.kt-asset-id { font-size: .8em; color: var(--text-strong); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.kt-asset-check { font-size: .8em; }
.kt-asset-check.is-ok { color: var(--kt-ok); }
.kt-asset-check.is-bad { color: var(--kt-bad); }
.kt-asset-review { font-size: .8em; }
.kt-lib-more { margin: 12px auto 0; display: block; }
.kt-comps { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 12px; }
.kt-comp { all: unset; box-sizing: border-box; width: 100%; height: 100%; display: flex; flex-direction: column; gap: 4px; cursor: pointer; padding: 8px; border-radius: var(--kit-r-cell, 10px);
  border: 1px solid var(--border); background: var(--card); transition: border-color .15s; font-size: .9em; line-height: 1.45; }
.kt-comp:hover { border-color: var(--accent); }
.kt-comp:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.kt-comp-name { font-size: 1.05em; color: var(--text-strong); }
.kt-comp-what { color: var(--text); }
.kt-comp-row { font-size: .9em; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.kt-comp-card-bar { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 10px; }
.kt-comp-card-bar b { color: var(--text-strong); font-size: 1.05em; }
.kt-comp-card-top { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 14px; margin-bottom: 12px; }
@media (max-width: 900px) { .kt-comp-card-top { grid-template-columns: minmax(0, 1fr); } }
.kt-comp-card-img { width: 100%; border-radius: 8px; background: #000; }
.kt-comp-facts { margin: 0; display: grid; grid-template-columns: 4em minmax(0, 1fr); gap: 4px 10px; font-size: .9em; }
.kt-comp-facts dt { color: var(--muted); font-weight: 650; }
.kt-comp-facts dd { margin: 0; }
.kt-comp-md { padding: 12px 14px; border-radius: 12px; border: 1px solid var(--border); background: var(--bg); }
.kt-lib-tablewrap { overflow-x: auto; }
.kt-lib-table { width: 100%; border-collapse: collapse; font-size: .88em; }
.kt-lib-table th { text-align: left; font-weight: 700; color: var(--muted); padding: 6px 8px; border-bottom: 1px solid var(--border-strong, var(--border)); white-space: nowrap; }
.kt-lib-table td { padding: 6px 8px; border-bottom: 1px solid var(--border); vertical-align: top; }
.kt-lib-table .kt-num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
.kt-lib-table code { font-size: .86em; }
.kt-forms-samples { max-width: 340px; font-size: .92em; }
.kt-forms-status, .kt-forms-comps { font-size: .88em; }
.kt-needs { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 4px; }
.kt-need { padding: 1px 7px; border-radius: 999px; font-size: .86em; border: 1px solid var(--border); color: var(--muted); white-space: nowrap; }
.kt-need.is-ok { color: var(--kt-ok); border-color: color-mix(in srgb, var(--kt-ok) 45%, var(--border)); }
.kt-need.is-missing { color: var(--kt-bad); font-weight: 700; border-color: var(--kt-bad); background: color-mix(in srgb, var(--kt-bad) 10%, transparent); }
.kt-stats { margin-bottom: 14px; }
.kt-stats-sum { margin: 0 0 8px; }
.kt-stats-sum b { color: var(--text-strong); }
.kt-stats-ref { margin-top: 10px; }
.kt-stats-ref summary { cursor: pointer; font-weight: 650; margin-bottom: 8px; }

@keyframes kt-ants { to { stroke-dashoffset: -36; } }
@keyframes kt-beacon { 0%, 100% { opacity: .15; } 50% { opacity: .85; } }
@keyframes kt-blink { 0%, 100% { opacity: 1; } 50% { opacity: .3; } }
@keyframes kt-glow { 0%, 100% { box-shadow: 0 0 0 3px color-mix(in srgb, var(--kt-tone) 14%, transparent), 0 0 8px color-mix(in srgb, var(--kt-tone) 25%, transparent); }
  50% { box-shadow: 0 0 0 5px color-mix(in srgb, var(--kt-tone) 26%, transparent), 0 0 22px color-mix(in srgb, var(--kt-tone) 65%, transparent); } }
@keyframes kt-flash { 0% { opacity: 1; transform: scale(1); } 35% { opacity: .9; } 100% { opacity: 0; transform: scale(1.14); } }
@keyframes kt-flip { 0% { transform: rotateX(-92deg); filter: brightness(1.9); } 65% { transform: rotateX(14deg); } 100% { transform: rotateX(0); filter: none; } }
@keyframes kt-burst { 0% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--kt-c) 80%, transparent); } 100% { box-shadow: 0 0 0 16px transparent; } }
@keyframes kt-slide-in { 0% { transform: translateX(-46px) scale(.88); opacity: 0; } 55% { opacity: 1; } 75% { transform: translateX(3px) scale(1.02); } 100% { transform: none; } }
@keyframes kt-ev-in { 0% { transform: translateY(-10px); opacity: 0; background: color-mix(in srgb, var(--accent) 28%, transparent); } 25% { transform: none; opacity: 1; } 100% { background: transparent; } }
@keyframes kt-bump { 0% { opacity: 1; box-shadow: inset 0 0 0 2px var(--kt-tone); background: color-mix(in srgb, var(--kt-tone) 16%, transparent); } 100% { opacity: 0; box-shadow: inset 0 0 0 2px var(--kt-tone); } }
@keyframes kt-pop { 0% { transform: scale(1); } 35% { transform: scale(1.22); color: var(--kt-ok); } 100% { transform: scale(1); } }
@keyframes kt-tick-in { 0% { opacity: 0; transform: translateY(5px); } 100% { opacity: 1; transform: none; } }
@keyframes kt-caret { 50% { opacity: 0; } }
@keyframes kt-fade-in { 0% { opacity: 0; } 100% { opacity: 1; } }
@media (prefers-reduced-motion: reduce) {
  .kt-root *, .kt-root *::before, .kt-root *::after { animation: none !important; transition: none !important; }
}
.kt-root[data-motion="reduce"] *, .kt-root[data-motion="reduce"] *::before, .kt-root[data-motion="reduce"] *::after { animation: none !important; transition: none !important; }
`, Gn = 5e3, Kn = 1500;
function qn(e) {
	return e === "bounce" || e === "fail" ? "cross" : e === "pass" || e === "merge" ? "check" : "ring";
}
var Jn = class {
	now;
	spreadMs;
	base;
	seen = /* @__PURE__ */ new Set();
	order = [];
	queue = [];
	active = [];
	nextId = 1;
	skipToggle = !1;
	calmSince = null;
	hiddenAt = null;
	level;
	dropped = {
		duplicate: 0,
		merged: 0,
		admission: 0,
		level: 0,
		expired: 0
	};
	constructor(e) {
		this.now = e.now, this.spreadMs = e.spreadMs ?? 1600, this.base = e.reducedMotion ? 3 : 0, this.level = this.base;
	}
	get reducedMotion() {
		return this.base === 3;
	}
	get busy() {
		return this.hiddenAt === null && (this.queue.length > 0 || this.active.length > 0);
	}
	history(e) {
		for (let t of e) this.seen.has(t.key) || this.remember(t.key);
	}
	ingest(e, t = this.now()) {
		let n = [];
		for (let t of e) {
			if (this.seen.has(t.key)) {
				this.dropped.duplicate++;
				continue;
			}
			this.remember(t.key), n.push(t);
		}
		if (!n.length) return n;
		let r = Math.min(...n.map((e) => e.t)), i = (Math.max(...n.map((e) => e.t)) - r) * 1e3, a = i > this.spreadMs ? this.spreadMs / i : 1;
		for (let e of n) this.queue.push({
			...e,
			playAt: t + (e.t - r) * 1e3 * a
		});
		return this.queue.sort((e, t) => e.playAt - t.playAt), n;
	}
	frame(e = this.now()) {
		if (this.hiddenAt !== null) return {
			particles: [],
			level: this.level
		};
		for (; this.queue.length && this.queue[0].playAt <= e;) {
			let t = this.queue.shift();
			this.spawn(t, Math.max(t.playAt, e - 100));
		}
		let t = [];
		for (let n of this.active) {
			if (e - n.start < n.dur) {
				t.push(n);
				continue;
			}
			n.travel && t.push({
				...n,
				id: this.nextId++,
				from: n.to,
				travel: !1,
				shape: qn(n.tone),
				start: n.start + n.dur,
				dur: 850
			});
		}
		return this.active = t.filter((t) => e - t.start < t.dur), {
			particles: this.active.map((t) => ({
				...t,
				p: Math.min(1, Math.max(0, (e - t.start) / t.dur))
			})),
			level: this.level
		};
	}
	report(e, t = this.now()) {
		if (this.base !== 3) {
			if (e > 2) {
				this.level = Math.min(3, this.level + 1), this.calmSince = null;
				return;
			}
			e < 1.5 ? this.calmSince === null ? this.calmSince = t : t - this.calmSince >= 5e3 && this.level > this.base && (--this.level, this.calmSince = t) : this.calmSince = null;
		}
	}
	setHidden(e, t = this.now()) {
		if (e) {
			this.hiddenAt === null && (this.hiddenAt = t);
			return;
		}
		if (this.hiddenAt === null) return;
		this.hiddenAt = null;
		let n = this.queue.filter((e) => t - e.playAt > Gn);
		this.dropped.expired += n.length, this.queue = this.queue.filter((e) => t - e.playAt <= Gn), this.active = this.active.filter((e) => t - e.start < e.dur);
	}
	remember(e) {
		this.seen.add(e), this.order.push(e), this.order.length > 2048 && this.seen.delete(this.order.shift());
	}
	spawn(e, t) {
		if (this.level >= 3 || this.level >= 2 && e.prio < 2) {
			this.dropped.level++;
			return;
		}
		if (this.level === 1 && e.prio < 3 && (this.skipToggle = !this.skipToggle, this.skipToggle)) {
			this.dropped.level++;
			return;
		}
		let n = `${e.kind}|${e.from}|${e.to}`, r = this.active.find((e) => `${e.kind}|${e.from}|${e.to}` === n && Math.abs(t - e.start) < 250);
		if (r) {
			r.count++, r.prio = Math.max(r.prio, e.prio), this.dropped.merged++;
			return;
		}
		let i = `${e.from}>${e.to}`, a = this.active.filter((e) => `${e.from}>${e.to}` === i);
		if (a.length >= 4 && !this.evict(a, e.prio)) {
			this.dropped.admission++;
			return;
		}
		if (this.active.length >= 32 && !this.evict(this.active, e.prio)) {
			this.dropped.admission++;
			return;
		}
		let o = e.from !== e.to;
		this.active.push({
			...e,
			id: this.nextId++,
			start: t,
			dur: o ? Kn : 900,
			count: 1,
			travel: o
		});
	}
	evict(e, t) {
		let n = e.filter((e) => e.prio < 3 && e.prio < t).sort((e, t) => e.prio - t.prio || e.start - t.start)[0];
		return n ? (this.active = this.active.filter((e) => e !== n), this.dropped.admission++, !0) : t === 3;
	}
}, Yn = "http://www.w3.org/2000/svg", Xn = 9, Zn = 96, Qn = (e) => typeof requestAnimationFrame == "function" ? requestAnimationFrame(e) : setTimeout(() => e(performance.now()), 16), $n = (e) => typeof cancelAnimationFrame == "function" ? cancelAnimationFrame(e) : clearTimeout(e), er = (e) => e < .5 ? 2 * e * e : 1 - (-2 * e + 2) ** 2 / 2, tr = (e) => 1 - (1 - e) ** 3, $ = (e) => e.toFixed(1), nr = class {
	group;
	engine;
	opts;
	pool = [];
	routes = /* @__PURE__ */ new Map();
	handle = null;
	stopped = !1;
	constructor(e, t, n) {
		this.group = e, this.engine = t, this.opts = n;
	}
	get running() {
		return this.handle !== null;
	}
	wake() {
		!this.stopped && this.handle === null && this.engine.busy && (this.handle = (this.opts.raf ?? Qn)(this.tick));
	}
	dispose() {
		this.stopped = !0, this.handle !== null && (this.opts.caf ?? $n)(this.handle), this.handle = null;
		for (let e of this.pool) e.remove();
		this.pool.length = 0, this.routes.clear();
	}
	tick = () => {
		this.handle = null;
		let e = this.opts.perf ?? (() => performance.now()), t = e(), n = this.engine.frame(this.opts.now());
		this.draw(n.particles), this.engine.report(e() - t), this.opts.onFrame?.(n), this.engine.busy && !this.stopped ? this.handle = (this.opts.raf ?? Qn)(this.tick) : this.hideFrom(0);
	};
	shape(e) {
		let t = this.pool[e];
		if (t) return t;
		let n = document.createElementNS(Yn, "g"), r = (e) => {
			let t = document.createElementNS(Yn, "circle");
			return t.setAttribute("class", e), t;
		}, i = (e, t) => {
			let n = document.createElementNS(Yn, "path");
			return n.setAttribute("class", e), n.setAttribute("d", t), n;
		}, a = (e) => {
			let t = document.createElementNS(Yn, "polyline");
			return t.setAttribute("class", e), t;
		}, o = document.createElementNS(Yn, "rect");
		o.setAttribute("class", "kt-p-ring");
		let s = document.createElementNS(Yn, "text");
		return s.setAttribute("class", "kt-p-label"), s.setAttribute("text-anchor", "middle"), n.append(a("kt-p-tail-glow"), a("kt-p-tail"), r("kt-p-halo"), r("kt-p-head"), o, i("kt-p-cross", "M-6,-6 L6,6 M6,-6 L-6,6"), i("kt-p-check", "M-6,0 L-2,4.5 L6.5,-5"), s), this.group.appendChild(n), this.pool[e] = n, n;
	}
	route(e) {
		if (this.routes.has(e.id)) return this.routes.get(e.id) ?? null;
		let t = this.opts.path(e.from, e.to), n = t && t.length ? Ce(t) : null;
		return this.routes.set(e.id, n), n;
	}
	draw(e) {
		let t = /* @__PURE__ */ new Set(), n = 0;
		for (let r of e) {
			if (t.add(r.id), r.travel) {
				let e = this.route(r);
				if (!e) continue;
				let t = this.shape(n++);
				this.mark(t, r);
				let i = Math.min(1.8, 1 + .25 * (r.count - 1)) * (r.prio >= 3 ? 1.15 : 1), a = er(r.p), o = we(e, a), s = t.children, c = Math.min(a, Zn / Math.max(1, e.total)), l = [];
				for (let t = 0; t <= Xn; t++) {
					let n = we(e, a - c + c * t / Xn);
					l.push(`${$(n.x)},${$(n.y)}`);
				}
				let u = l.join(" ");
				for (let e of [0, 1]) s[e].setAttribute("points", u), s[e].setAttribute("stroke-width", $((e === 0 ? 9 : 3.2) * i)), s[e].setAttribute("display", "inline");
				rr(s[2], o, 12 * i), rr(s[3], o, 5.4 * i);
				for (let e = 4; e < 7; e++) s[e].setAttribute("display", "none");
				let d = s[7];
				r.label ? (d.textContent !== r.label && (d.textContent = r.label), d.setAttribute("x", $(o.x)), d.setAttribute("y", $(o.y - 15 * i)), d.setAttribute("display", "inline")) : d.setAttribute("display", "none"), t.setAttribute("opacity", $(Math.min(1, r.p / .06, (1 - r.p) / .08 + .35)));
				continue;
			}
			let e = this.opts.box(r.to);
			if (!e) continue;
			let i = this.shape(n++);
			this.mark(i, r);
			let a = i.children;
			for (let e of [
				0,
				1,
				2,
				3,
				7
			]) a[e].setAttribute("display", "none");
			let o = tr(r.p), s = (r.shape === "spark" ? 7 : 26) * Math.min(1.6, 1 + .2 * (r.count - 1)) * o, c = a[4];
			c.setAttribute("x", $(e.x - e.w / 2 - s)), c.setAttribute("y", $(e.y - e.h / 2 - s)), c.setAttribute("width", $(e.w + 2 * s)), c.setAttribute("height", $(e.h + 2 * s)), c.setAttribute("rx", $(e.rx + s / 2)), c.setAttribute("stroke-width", $(r.shape === "spark" ? 2 : 4 - 2.5 * o)), c.setAttribute("display", "inline");
			let l = r.shape === "cross" ? a[5] : r.shape === "check" ? a[6] : null;
			for (let e of [5, 6]) a[e] !== l && a[e].setAttribute("display", "none");
			l && (l.setAttribute("display", "inline"), l.setAttribute("transform", `translate(${$(e.x + e.w / 2 - 4)},${$(e.y - e.h / 2 - 6 - 10 * o)}) scale(${(1.7 - .5 * o).toFixed(2)})`)), i.setAttribute("opacity", $(1 - r.p * r.p));
		}
		for (let e of [...this.routes.keys()]) t.has(e) || this.routes.delete(e);
		this.hideFrom(n);
	}
	mark(e, t) {
		e.setAttribute("class", `kt-p is-${t.tone}${t.travel ? " is-travel" : " is-blip"}`), e.setAttribute("data-src", t.key), e.setAttribute("data-kind", t.kind), e.removeAttribute("display");
	}
	hideFrom(e) {
		for (let t = e; t < this.pool.length; t++) {
			let e = this.pool[t];
			e.getAttribute("display") !== "none" && (e.setAttribute("display", "none"), e.removeAttribute("data-src"));
		}
	}
};
function rr(e, t, n) {
	e.setAttribute("cx", $(t.x)), e.setAttribute("cy", $(t.y)), e.setAttribute("r", $(n)), e.setAttribute("display", "inline");
}
//#endregion
//#region src/board/NodeCard.tsx
function ir({ run: e, lane: t, onOutputs: n }) {
	let r = T(t), i = A.has(t.status), a = e.tests.cases.filter((e) => e.owner === t.key), o = a.filter((e) => e.status === "pass").length, s = e.knowledge.hits.filter((e) => e.role === t.key).length, c = t.files.length, l = t.doing && t.doing !== t.assignment, u = i ? t.agent?.last_tool ? `Now: ${t.agent.last_tool}` : "Just started" : t.summary || (t.status === "waiting" ? t.awaiting_member ? "" : "Not its turn yet" : t.status === "skipped" ? "Sitting this run out" : ""), d = t.status === "waiting" ? t.awaiting_member : null;
	return /* @__PURE__ */ p("div", {
		className: "kt-ncard-body",
		children: [
			/* @__PURE__ */ p("p", {
				className: "kt-ncard-head",
				children: [
					/* @__PURE__ */ f(Z, {
						role: t.icon || t.key,
						size: 16
					}),
					" ",
					/* @__PURE__ */ f("b", { children: t.title }),
					/* @__PURE__ */ f("span", {
						className: `kt-pill tone-${r.tone}`,
						children: r.label
					})
				]
			}),
			/* @__PURE__ */ p("div", {
				className: "kt-ncard-actions",
				children: [n && t.status !== "waiting" && /* @__PURE__ */ f("button", {
					type: "button",
					className: "kt-btn",
					onClick: () => n(t.key),
					children: "View outputs"
				}), t.session && /* @__PURE__ */ f(At, {
					slot: t.session,
					title: t.title
				})]
			}),
			t.assignment && /* @__PURE__ */ p("p", {
				className: "kt-ncard-task",
				children: [
					/* @__PURE__ */ f("span", {
						className: "kt-dim",
						children: "Task"
					}),
					" ",
					t.assignment
				]
			}),
			d && /* @__PURE__ */ p("p", {
				className: "kt-ncard-back",
				children: [
					"⏸ Not started: the Agents page has no member ",
					d,
					" yet. Add it in Kiro Crew under Agents → Add team member (use ",
					d,
					" for both the name and the template); once added, it starts automatically."
				]
			}),
			l && /* @__PURE__ */ p("p", {
				className: "kt-ncard-back",
				children: ["This round: ", t.doing]
			}),
			u && /* @__PURE__ */ f("p", {
				className: "kt-ncard-did",
				children: u
			}),
			/* @__PURE__ */ p("ul", {
				className: "kt-ncard-facts",
				children: [
					(t.active_s > 0 || i) && /* @__PURE__ */ p("li", { children: ["Time ", P(i && t.agent ? t.agent.elapsed_s : t.active_s)] }),
					t.writable.length > 0 && c > 0 && /* @__PURE__ */ p("li", { children: [
						"Changed ",
						c,
						" ",
						c === 1 ? "file" : "files",
						" ",
						/* @__PURE__ */ p("span", {
							className: "kt-ok",
							children: ["+", t.lines.added]
						}),
						" ",
						/* @__PURE__ */ p("span", {
							className: "kt-bad",
							children: ["−", t.lines.removed]
						}),
						" · ",
						t.commits.length,
						" ",
						t.commits.length === 1 ? "commit" : "commits"
					] }),
					t.writable.length === 0 && t.status !== "waiting" && /* @__PURE__ */ f("li", { children: "Read-only: changes no files, only looks at the actual changes" }),
					a.length > 0 && /* @__PURE__ */ p("li", { children: [
						"Checks it owns: ",
						o,
						"/",
						a.length,
						" passed"
					] }),
					s > 0 && /* @__PURE__ */ p("li", { children: ["Knowledge-base lookups and data reads: ", s] }),
					t.credits !== null && /* @__PURE__ */ p("li", { children: [B(t.credits), " credits"] })
				]
			})
		]
	});
}
//#endregion
//#region src/board/TeamGraph.tsx
var ar = "①②③④⑤⑥⑦⑧⑨⑩", or = 1500, sr = .8, cr = 2400, lr = () => `-${Math.round(performance.now() % cr)}ms`;
function ur(e) {
	let [t] = s(lr);
	return e ? void 0 : { animationDelay: t };
}
function dr({ w: e, h: t, reducedMotion: n }) {
	let r = ur(n);
	return /* @__PURE__ */ f("rect", {
		className: "kt-node-halo",
		x: -e / 2 - 8,
		y: -t / 2 - 8,
		width: e + 16,
		height: t + 16,
		rx: 23,
		style: r
	});
}
function fr({ reducedMotion: e }) {
	let t = ur(e);
	return /* @__PURE__ */ f("circle", {
		className: "kt-par-dot",
		cx: -38,
		cy: 0,
		r: 4,
		style: t
	});
}
function pr({ run: e, lay: t, focus: r, onRole: c, flashes: l, reducedMotion: u, feed: d, onRetry: m, onGate: h, onOutputs: g, phase: _ = null, onPhase: v }) {
	let [y, b] = s(null), x = o(null), S = n((e, t) => {
		x.current && clearTimeout(x.current), x.current = setTimeout(() => b(e), t);
	}, []);
	i(() => () => void (x.current && clearTimeout(x.current)), []);
	let C = a(() => new Jn({
		now: () => performance.now(),
		reducedMotion: u
	}), [u]), w = o(null), T = ze(t, e.merges), E = Xe(t), D = Xe(T), O = a(() => new Map(e.roles.map((e) => [e.key, e])), [e.roles]), k = n((e) => {
		w.current?.dispose(), w.current = e && !u ? new nr(e, C, {
			path: (e, t) => Re(E.current, e, t, D.current),
			box: (e) => Pe(E.current, e, D.current),
			now: () => performance.now()
		}) : null;
	}, [
		C,
		u,
		E,
		D
	]);
	i(() => (d.current = (e) => {
		C.ingest(e, performance.now()), w.current?.wake();
	}, () => {
		d.current = null;
	}), [C, d]), i(() => {
		let e = () => {
			C.setHidden(document.hidden, performance.now()), document.hidden || w.current?.wake();
		};
		return document.addEventListener("visibilitychange", e), () => document.removeEventListener("visibilitychange", e);
	}, [C]), i(() => () => w.current?.dispose(), []);
	let M = e.roles.filter((e) => j.has(e.status)).length, N = e.roles.filter((e) => e.status === "merged").length, P = `Team graph: ${e.roles.length} roles, ${M} running, ${N} merged; checks ${e.tests.passed}/${e.tests.total}. Click a role to show only it.`, F = t.width > or, I = o(null), L = o("");
	return i(() => {
		let n = I.current;
		if (!F || !n || L.current === e.id) return;
		let r = e.roles.find((e) => e.gate === "pending" || e.gate === "discussing") ?? e.roles.find((e) => A.has(e.status) || e.status === "queued"), i = r ? t.nodes.get(r.key) : void 0;
		if (L.current = e.id, !i) return;
		let a = n.scrollWidth || Math.round(t.width * sr);
		n.scrollLeft = Math.max(0, i.x / t.width * a - n.clientWidth / 2);
	}, [e.id, F]), /* @__PURE__ */ p("div", {
		ref: I,
		className: `kt-graph${t.orch ? " is-phased" : ""}${F ? " is-wide" : ""}`,
		"data-testid": "kt-graph",
		children: [/* @__PURE__ */ p("div", {
			className: "kt-graph-stage",
			style: F ? { minWidth: Math.round(t.width * sr) } : void 0,
			children: [/* @__PURE__ */ p("svg", {
				className: "kt-graph-svg",
				viewBox: `0 0 ${t.width} ${t.height}`,
				role: "group",
				"aria-label": P,
				children: [
					/* @__PURE__ */ f(hr, {}),
					/* @__PURE__ */ f("rect", {
						className: "kt-g-bg",
						x: 0,
						y: 0,
						width: t.width,
						height: t.height,
						fill: "url(#kt-dots)"
					}),
					t.phases.length ? /* @__PURE__ */ f(br, {
						run: e,
						lay: t,
						byKey: O,
						reducedMotion: u,
						phase: _,
						onPhase: v
					}) : /* @__PURE__ */ f(gr, {
						run: e,
						lay: t,
						byKey: O,
						reducedMotion: u
					}),
					t.orch && /* @__PURE__ */ f(Sr, {
						run: e,
						lay: t
					}),
					t.orch && /* @__PURE__ */ f(xr, {
						run: e,
						lay: t,
						flash: l.orch
					}),
					t.orch && /* @__PURE__ */ f(Cr, {
						run: e,
						lay: t
					}),
					/* @__PURE__ */ f("g", {
						className: "kt-edges",
						"aria-hidden": "true",
						children: t.edges.map((e) => {
							let t = O.get(e.from), n = O.get(e.to), i = t?.status === "merged" ? n && n.status !== "waiting" ? "used" : "ready" : "pending", a = !!r && (e.from === r || e.to === r);
							return /* @__PURE__ */ f("path", {
								className: `kt-edge is-${i}${r ? a ? " is-hot" : " is-dim" : ""}`,
								d: e.d,
								markerEnd: `url(#kt-arrow-${i})`
							}, `${e.from}>${e.to}`);
						})
					}),
					/* @__PURE__ */ f(wr, {
						run: e,
						lay: t,
						head: T,
						byKey: O,
						focus: r,
						flash: l.run
					}),
					/* @__PURE__ */ f(Tr, {
						run: e,
						lay: t,
						flash: l.tests
					}),
					/* @__PURE__ */ p("g", {
						className: "kt-nodes",
						children: [
							e.roles.map((n) => {
								let i = t.nodes.get(n.key);
								return i ? /* @__PURE__ */ f(kr, {
									lane: n,
									lanes: e.roles,
									box: i,
									focus: r,
									off: !r && !!_ && n.phase !== _,
									flash: l[n.key],
									onRole: c,
									reducedMotion: u,
									onHover: (e) => S(e ? n.key : null, e ? 300 : 250)
								}, n.key) : null;
							}),
							m && e.roles.filter((e) => e.status === "failed" && t.nodes.get(e.key)).map((e) => /* @__PURE__ */ f(Ar, {
								lane: e,
								box: t.nodes.get(e.key),
								onRetry: m
							}, `retry-${e.key}`)),
							e.roles.filter((e) => (e.gate === "pending" || e.gate === "discussing") && t.nodes.get(e.key)).map((e) => /* @__PURE__ */ f(jr, {
								lane: e,
								box: t.nodes.get(e.key),
								onGate: h
							}, `gate-${e.key}`))
						]
					}),
					/* @__PURE__ */ f("g", {
						className: "kt-particles",
						"aria-hidden": "true",
						ref: k
					})
				]
			}), y && O.get(y) && t.nodes.get(y) && (() => {
				let n = t.nodes.get(y), r = n.x > t.width * .62, i = {
					...n.y > t.height * .55 ? { bottom: `${Math.max(1, (t.height - (n.y + 40)) / t.height * 100)}%` } : { top: `${Math.max(1, (n.y - 40) / t.height * 100)}%` },
					...r ? { right: `${(t.width - (n.x - 92 - 10)) / t.width * 100}%` } : { left: `${(n.x + 92 + 10) / t.width * 100}%` }
				};
				return /* @__PURE__ */ f("div", {
					ref: mr,
					className: "kt-ncard",
					style: i,
					"data-testid": "kt-ncard",
					role: "dialog",
					"aria-label": `What ${O.get(y).title} did`,
					onMouseEnter: () => S(y, 0),
					onMouseLeave: () => S(null, 200),
					children: /* @__PURE__ */ f(ir, {
						run: e,
						lane: O.get(y),
						onOutputs: g
					})
				}, y);
			})()]
		}), /* @__PURE__ */ f(Nr, {})]
	});
}
function mr(e) {
	let t = e?.parentElement?.clientHeight;
	if (!e || !t) return;
	let n = Math.max(4, Math.min(e.offsetTop, t - e.offsetHeight - 4));
	n !== e.offsetTop && (e.style.top = `${n}px`, e.style.bottom = "auto");
}
function hr() {
	return /* @__PURE__ */ p("defs", { children: [
		/* @__PURE__ */ f("pattern", {
			id: "kt-dots",
			width: 22,
			height: 22,
			patternUnits: "userSpaceOnUse",
			children: /* @__PURE__ */ f("circle", {
				className: "kt-g-dot",
				cx: 2,
				cy: 2,
				r: 1
			})
		}),
		/* @__PURE__ */ f("pattern", {
			id: "kt-hatch",
			width: 9,
			height: 9,
			patternUnits: "userSpaceOnUse",
			patternTransform: "rotate(45)",
			children: /* @__PURE__ */ f("rect", {
				className: "kt-hatch-line",
				x: 0,
				y: 0,
				width: 3.5,
				height: 9
			})
		}),
		[
			"pending",
			"ready",
			"used"
		].map((e) => /* @__PURE__ */ f("marker", {
			id: `kt-arrow-${e}`,
			viewBox: "0 0 10 10",
			refX: 8.5,
			refY: 5,
			markerWidth: 7,
			markerHeight: 7,
			orient: "auto-start-reverse",
			children: /* @__PURE__ */ f("path", {
				className: `kt-arrow is-${e}`,
				d: "M0,0.8 L9,5 L0,9.2 Z"
			})
		}, e))
	] });
}
function gr({ run: e, lay: t, byKey: n, reducedMotion: r }) {
	return /* @__PURE__ */ f("g", {
		className: "kt-stages",
		"aria-hidden": "true",
		children: t.stages.map((e) => {
			let i = e.keys.map((e) => n.get(e)).filter((e) => !!e), a = i.filter((e) => A.has(e.status)).length, o = i.filter((e) => j.has(e.status)).length, s = H(`${ar[e.index] ?? e.index + 1} ${i.map((e) => e.title).join(" ‖ ")}`, 16);
			return /* @__PURE__ */ p("g", {
				className: `kt-stage${a ? " is-live" : ""}`,
				"data-stage": e.index,
				children: [
					/* @__PURE__ */ f("rect", {
						className: "kt-stage-band",
						x: e.x - 92 - 14,
						y: 8,
						width: 212,
						height: t.rail.y - 34,
						rx: 18
					}),
					/* @__PURE__ */ f("text", {
						className: "kt-stage-title",
						x: e.x,
						y: 30,
						textAnchor: "middle",
						children: s
					}),
					o >= 2 && /* @__PURE__ */ p("g", {
						className: "kt-par",
						transform: `translate(${e.x},54)`,
						children: [
							/* @__PURE__ */ f("rect", {
								x: -52,
								y: -12,
								width: 104,
								height: 24,
								rx: 12
							}),
							/* @__PURE__ */ f(fr, { reducedMotion: r }),
							/* @__PURE__ */ p("text", {
								x: 6,
								y: 4.5,
								textAnchor: "middle",
								children: ["Parallel ", o]
							})
						]
					})
				]
			}, e.index);
		})
	});
}
function _r(e, t, n) {
	let r = [...new Set(t.flatMap((e) => [...e.stage.matchAll(/(\d+)\.\d+/g)].map((e) => e[1])))].sort().map((e) => n.find((t) => t.n === e)).filter((e) => !!e);
	return r.length < 2 ? e : {
		n: `${r[0].n}–${r[r.length - 1].n}`,
		title: r.map((e) => e.title).join(" · "),
		en: r.map((e) => e.en).join(" · ")
	};
}
function vr(e, t) {
	let n = t.find((t) => t.gate_label === e) ?? null;
	return {
		lane: n,
		state: n?.gate === "approved" ? "approved" : n?.gate === "pending" ? "pending" : n?.gate === "discussing" ? "discussing" : "ahead"
	};
}
var yr = {
	approved: "✓",
	pending: "✋",
	discussing: "💬",
	ahead: "○"
};
function br({ run: e, lay: t, byKey: n, reducedMotion: r, phase: i, onPhase: a }) {
	let o = k(e);
	return /* @__PURE__ */ f("g", {
		className: "kt-phases",
		"aria-hidden": "true",
		children: t.phases.map((s) => {
			let c = t.stages.filter((e) => e.phase === s.key).flatMap((e) => e.keys).map((e) => n.get(e)).filter((e) => !!e), l = _r(s, c, o), u = s.gates.map((t) => ({
				label: t,
				...vr(t, e.roles)
			})), d = u.reduce((e, t) => e + ae(`${yr[t.state]} ${t.label}`) + 1, 0) * 12, m = c.some((e) => A.has(e.status)), h = c.filter((e) => j.has(e.status)).length, g = c.length > 0 && c.every((e) => O(e) || e.status === "skipped"), _ = (s.x1 + s.x2) / 2;
			return /* @__PURE__ */ p("g", {
				className: `kt-phase${s.used ? "" : " is-unused"}${m ? " is-live" : ""}${g ? " is-done" : ""}${i ? i === s.key ? " is-focus" : " is-off" : ""}`,
				"data-phase": s.key,
				children: [
					/* @__PURE__ */ f("rect", {
						className: "kt-phase-band",
						x: s.x1,
						y: 8,
						width: s.x2 - s.x1,
						height: t.rail.y - 34,
						rx: 18
					}),
					/* @__PURE__ */ p("text", {
						className: `kt-phase-title${a && s.used && s.key !== "init" ? " is-pick" : ""}`,
						x: _,
						y: 30,
						textAnchor: "middle",
						onClick: a && s.used && s.key !== "init" ? () => a(s.key) : void 0,
						children: [
							l.n ? `${l.n} ` : "",
							l.title,
							s.x2 - s.x1 > 230 + d && l.en.trim().toLowerCase() !== l.title.trim().toLowerCase() && /* @__PURE__ */ f("tspan", {
								className: "kt-phase-en",
								dx: 6,
								children: l.en
							}),
							u.map((e, t) => /* @__PURE__ */ p("tspan", {
								className: `kt-phase-gate is-${e.state}`,
								dx: t ? 6 : 10,
								children: [
									yr[e.state],
									" ",
									e.label
								]
							}, e.label))
						]
					}),
					/* @__PURE__ */ f("text", {
						className: "kt-phase-stages",
						x: _,
						y: 48,
						textAnchor: "middle",
						children: s.key === "init" ? "Team · repo · dispatch" : H([...new Set(c.flatMap((e) => e.stage.split(/\s*·\s*/)).filter(Boolean))].join(" · "), Math.max(6, (s.x2 - s.x1) / 13))
					}),
					!s.used && /* @__PURE__ */ f("text", {
						className: "kt-phase-note",
						x: _,
						y: t.rail.y / 2,
						textAnchor: "middle",
						children: "Not needed this run"
					}),
					h >= 2 && /* @__PURE__ */ p("g", {
						className: "kt-par",
						transform: `translate(${_},${s.x2 - s.x1 > 300 ? 84 : 72})`,
						children: [
							/* @__PURE__ */ f("rect", {
								x: -52,
								y: -12,
								width: 104,
								height: 24,
								rx: 12
							}),
							/* @__PURE__ */ f(fr, { reducedMotion: r }),
							/* @__PURE__ */ p("text", {
								x: 6,
								y: 4.5,
								textAnchor: "middle",
								children: ["Parallel ", h]
							})
						]
					})
				]
			}, s.key);
		})
	});
}
function xr({ run: e, lay: t, flash: n }) {
	let r = t.orch, { w: i, h: a } = Me, o = e.status !== "done" && e.status !== "failed" && e.status !== "stopped";
	return /* @__PURE__ */ p("g", {
		className: `kt-orch${o ? " is-active" : ""}`,
		transform: `translate(${r.x},${r.y})`,
		"data-testid": "kt-orch",
		children: [
			/* @__PURE__ */ f("title", { children: `Orchestrator: puts the team together and creates the repository, then dispatches work by dependency, merges, runs the checks and sends work back. It is a deterministic program, not a model. Implementation: ${e.team.orchestrator}` }),
			/* @__PURE__ */ f("rect", {
				className: "kt-orch-body",
				x: -i / 2,
				y: -a / 2,
				width: i,
				height: a,
				rx: 18
			}),
			/* @__PURE__ */ f("text", {
				className: "kt-orch-title",
				y: -14,
				textAnchor: "middle",
				children: "Orchestrator"
			}),
			/* @__PURE__ */ f("text", {
				className: "kt-orch-cn",
				y: 6,
				textAnchor: "middle",
				children: "not a model"
			}),
			/* @__PURE__ */ f("text", {
				className: "kt-orch-sub",
				y: 26,
				textAnchor: "middle",
				children: "Team · repo · dispatch"
			}),
			n && /* @__PURE__ */ f("rect", {
				className: `kt-node-flash is-${n.tone}`,
				x: -i / 2 - 5,
				y: -a / 2 - 5,
				width: i + 10,
				height: a + 10,
				rx: 22
			}, n.n)
		]
	});
}
function Sr({ run: e, lay: t }) {
	let n = e.roles.filter((e) => A.has(e.status) || e.status === "queued");
	return /* @__PURE__ */ f("g", {
		className: "kt-cmds",
		"aria-hidden": "true",
		children: n.map((e) => {
			let n = Ie(t, e.key);
			return n ? /* @__PURE__ */ f("path", {
				className: `kt-cmd is-${e.status}`,
				d: Se(n)
			}, e.key) : null;
		})
	});
}
function Cr({ run: e, lay: t }) {
	let n = e.experts ?? [], r = t.orch, i = r.y + Me.h / 2 + fe.top, a = Me.w + 12, o = e.roles.filter((e) => e.status !== "skipped").length;
	return /* @__PURE__ */ p("g", {
		className: "kt-roster",
		transform: `translate(${r.x},${i})`,
		"data-testid": "kt-roster",
		children: [/* @__PURE__ */ f("text", {
			className: "kt-roster-title",
			y: 0,
			textAnchor: "middle",
			children: `${n.length} ${n.length === 1 ? "expert" : "experts"} · ${o} ${o === 1 ? "role" : "roles"} this run`
		}), n.map((t, n) => {
			let r = e.roles.filter((e) => e.status !== "skipped" && K(e).includes(t.key)), i = r.length ? r.some((e) => A.has(e.status) || e.status === "queued") ? "busy" : r.some((e) => e.status !== "waiting") ? "used" : "team" : "bench", o = fe.title + n * fe.row, s = `${t.name}${r.length > 1 ? ` ×${r.length}` : ""}`;
			return /* @__PURE__ */ p("g", {
				className: `kt-roster-item ${i === "bench" ? "is-bench" : `is-team${i === "team" ? "" : " is-used"}${i === "busy" ? " is-busy" : ""}`}`,
				transform: `translate(0,${o})`,
				"data-state": i,
				children: [
					/* @__PURE__ */ f("title", { children: r.length ? `${t.name}: ${r.map((e) => e.title).join(", ")}` : `${t.name}: sitting this run out` }),
					/* @__PURE__ */ f("rect", {
						x: -a / 2 + 8,
						y: -7.5,
						width: a - 8,
						height: 15,
						rx: 7.5
					}),
					/* @__PURE__ */ f("circle", {
						cx: -a / 2 + 18,
						cy: .5,
						r: 3.5
					}),
					/* @__PURE__ */ f("text", {
						x: -a / 2 + 28,
						y: 4.5,
						children: H(s, 9)
					})
				]
			}, t.key);
		})]
	});
}
function wr({ run: e, lay: t, head: n, byKey: r, focus: i, flash: a }) {
	let { x1: o, x2: s, y: c } = t.rail, l = /* @__PURE__ */ new Map();
	for (let t of e.merges) {
		let e = l.get(t.role);
		l.set(t.role, {
			status: t.status,
			sha: t.sha,
			count: (e?.count ?? 0) + 1,
			note: t.note
		});
	}
	let u = e.merges.some((e) => e.status === "merged");
	return /* @__PURE__ */ p("g", {
		className: "kt-rail",
		"data-testid": "kt-rail",
		children: [
			/* @__PURE__ */ f("line", {
				className: "kt-rail-base",
				x1: o,
				y1: c,
				x2: s,
				y2: c
			}),
			u && /* @__PURE__ */ f("line", {
				className: "kt-rail-fill",
				x1: o,
				y1: c,
				x2: n,
				y2: c
			}),
			/* @__PURE__ */ p("text", {
				className: "kt-rail-label",
				x: o,
				y: c - 18,
				children: ["Run branch ", /* @__PURE__ */ f("tspan", {
					className: "kt-mono",
					children: e.branch
				})]
			}),
			/* @__PURE__ */ p("text", {
				className: "kt-rail-sub",
				x: o,
				y: c + 24,
				children: ["Base ", /* @__PURE__ */ f("tspan", {
					className: "kt-mono",
					children: e.base
				})]
			}),
			[...l.entries()].map(([e, n]) => {
				let a = t.mergeX.get(e), o = r.get(e);
				if (a === void 0 || !o) return null;
				let s = `${o.title}: ${n.status === "conflict" ? `merge conflict${n.note ? ` (${n.note})` : ""}` : `merged ${n.sha}`}${n.count > 1 ? `, ${n.count} merges in all` : ""}`;
				return /* @__PURE__ */ p("g", {
					className: `kt-rail-dot is-${n.status}${i && i !== e ? " is-dim" : ""}`,
					transform: `translate(${a},${c})`,
					children: [
						/* @__PURE__ */ f("title", { children: s }),
						/* @__PURE__ */ f("circle", { r: 10 }),
						n.status === "conflict" ? /* @__PURE__ */ f("text", {
							y: .5,
							textAnchor: "middle",
							dominantBaseline: "central",
							children: "✕"
						}) : /* @__PURE__ */ f(pt, {
							role: o.icon || o.key,
							cx: 0,
							cy: 0,
							size: 13
						})
					]
				}, e);
			}),
			a && /* @__PURE__ */ f("circle", {
				className: `kt-rail-flash is-${a.tone}`,
				cx: n,
				cy: c,
				r: 14
			}, a.n)
		]
	});
}
function Tr({ run: e, lay: t, flash: n }) {
	let r = t.station, { passed: i, failed: a, total: o } = e.tests, s = r.r - 5, c = 2 * Math.PI * s, l = o ? i / o * c : 0, u = o ? a / o * c : 0;
	return /* @__PURE__ */ p("g", {
		className: `kt-station is-${o ? a ? "fail" : "pass" : "none"}`,
		transform: `translate(${r.x},${r.y})`,
		"data-testid": "kt-station",
		role: "img",
		"aria-label": o ? `Checks ${i}/${o}` : "No checks run yet",
		children: [
			/* @__PURE__ */ f("circle", {
				className: "kt-station-bg",
				r: r.r
			}),
			/* @__PURE__ */ f("circle", {
				className: "kt-station-track",
				r: s
			}),
			l > 0 && /* @__PURE__ */ f("circle", {
				className: "kt-station-pass",
				r: s,
				strokeDasharray: `${l} ${c}`,
				transform: "rotate(-90)"
			}),
			u > 0 && /* @__PURE__ */ f("circle", {
				className: "kt-station-fail",
				r: s,
				strokeDasharray: `${u} ${c}`,
				strokeDashoffset: -l,
				transform: "rotate(-90)"
			}),
			/* @__PURE__ */ f("text", {
				className: "kt-station-num",
				y: 1,
				textAnchor: "middle",
				dominantBaseline: "central",
				children: o ? `${i}/${o}` : "—"
			}),
			/* @__PURE__ */ f("text", {
				className: "kt-station-label",
				y: -r.r - 9,
				textAnchor: "middle",
				children: "🧪 Checks"
			}),
			n && /* @__PURE__ */ f("circle", {
				className: `kt-station-flash is-${n.tone}`,
				r: r.r + 3
			}, n.n)
		]
	});
}
function Er({ lane: e }) {
	let t = ot(), n = e.agent, r = !!n && (A.has(e.status) || e.status === "queued");
	return /* @__PURE__ */ f(d, { children: P(r && n ? n.elapsed_s + t : e.active_s) });
}
function Dr({ lane: e }) {
	let t = X(), n = e.agent?.last_activity;
	if (!n) return /* @__PURE__ */ f(d, { children: "Stuck" });
	let r = Math.max(0, t - n);
	return /* @__PURE__ */ p(d, { children: ["Idle ", r < 60 ? `${Math.round(r)} s` : `${Math.round(r / 60)} min`] });
}
function Or(e, t) {
	if (e.status === "merged" && e.gate === "pending") return "Needs approval";
	switch (e.status) {
		case "skipped": return H(e.summary || "Skipped: not needed", 8.2);
		case "waiting": return e.awaiting_member ? "Needs a member" : H(te(e, t), 8.2);
		case "queued": return "Crew to start";
		case "running": return /* @__PURE__ */ p(d, { children: ["Running · ", /* @__PURE__ */ f(Er, { lane: e })] });
		case "fixing": return /* @__PURE__ */ p(d, { children: ["Fixing · ", /* @__PURE__ */ f(Er, { lane: e })] });
		case "stalled": return /* @__PURE__ */ f(Dr, { lane: e });
		case "awaiting_approval": return "✋ Awaiting you";
		case "done": return e.writable.length ? "Done · to merge" : `Done · ${P(e.active_s)}`;
		case "merged": return `Merged · ${P(e.active_s)}`;
		case "failed": return "✕ Failed";
		default: return T(e).label;
	}
}
function kr({ lane: e, lanes: t, box: n, focus: r, off: i = !1, flash: a, onRole: o, reducedMotion: s, onHover: c }) {
	let l = T(e), u = j.has(e.status), d = A.has(e.status) && e.agent?.last_tool ? e.agent.last_tool : null, m = [];
	e.attempt > 1 && m.push({
		text: `Round ${e.attempt}`,
		tone: "fix"
	}), e.violations.length && m.push({
		text: `Scope ${e.violations.length}`,
		tone: "bad"
	}), e.status === "queued" && m.push({
		text: "Queued",
		tone: "queue"
	}), e.status === "stalled" && m.push({
		text: "⚠ Stuck",
		tone: "warn"
	}), e.gate === "pending" && m.push({
		text: "Approval",
		tone: "gate"
	}), e.awaiting_member && e.status === "waiting" && m.push({
		text: "No member",
		tone: "warn"
	});
	let h = r === e.key, g = `${e.stage ? `${e.stage} · ` : ""}${e.title}${e.doing ? ` (${e.doing})` : ""}: ${l.label}${e.attempt > 1 ? `, round ${e.attempt}` : ""}${e.violations.length ? `, changed out of scope: ${e.violations.join(", ")}` : ""}${e.status === "waiting" ? `, ${te(e, t)}` : ""}${d ? `, now: ${d}` : ""}`, _ = (t) => {
		(t.key === "Enter" || t.key === " ") && (t.preventDefault(), o(e.key));
	}, v = 84;
	return /* @__PURE__ */ p("g", {
		className: `kt-node is-${e.status}${O(e) ? " is-final" : ""}${r ? h ? " is-focus" : " is-dim" : i ? " is-dim" : ""}`,
		transform: `translate(${n.x},${n.y})`,
		"data-role": e.key,
		"data-status": e.status,
		role: "button",
		tabIndex: 0,
		"aria-label": g,
		"aria-pressed": h,
		onClick: () => o(e.key),
		onKeyDown: _,
		onMouseEnter: () => c?.(!0),
		onMouseLeave: () => c?.(!1),
		children: [
			/* @__PURE__ */ f("title", { children: g }),
			(u || e.status === "awaiting_approval") && /* @__PURE__ */ f(dr, {
				w: 184,
				h: 80,
				reducedMotion: s
			}),
			/* @__PURE__ */ f("rect", {
				className: "kt-node-body",
				x: -92,
				y: -40,
				width: 184,
				height: 80,
				rx: 16
			}),
			e.status === "stalled" && /* @__PURE__ */ f("rect", {
				className: "kt-node-hatch",
				x: -92,
				y: -40,
				width: 184,
				height: 80,
				rx: 16,
				fill: "url(#kt-hatch)"
			}),
			e.status === "queued" && /* @__PURE__ */ f("rect", {
				className: "kt-node-ants",
				x: -96,
				y: -44,
				width: 192,
				height: 88,
				rx: 19
			}),
			/* @__PURE__ */ f("circle", {
				className: "kt-node-avatar",
				cx: -59,
				cy: 0,
				r: 22.5
			}),
			u && /* @__PURE__ */ f("circle", {
				className: "kt-node-spin",
				cx: -59,
				cy: 0,
				r: 27
			}),
			/* @__PURE__ */ f(pt, {
				role: e.icon || e.key,
				cx: -59,
				cy: 0,
				size: 24,
				className: "kt-node-emoji"
			}),
			/* @__PURE__ */ p("text", {
				className: `kt-node-title${e.title.length >= 5 ? " is-long" : ""}`,
				x: -26,
				y: -15,
				children: [H(e.title, 7.4), /* @__PURE__ */ f("tspan", {
					className: "kt-node-agent",
					dx: 5,
					children: "agent"
				})]
			}),
			e.doing && /* @__PURE__ */ f("text", {
				className: `kt-node-task${e.doing === e.assignment ? "" : " is-sent-back"}`,
				x: -26,
				y: 4,
				children: H(e.doing, 9.2)
			}),
			/* @__PURE__ */ f("text", {
				className: "kt-node-sub",
				x: -26,
				y: e.doing ? 23 : 16,
				children: Or(e, t)
			}),
			O(e) && /* @__PURE__ */ p("g", {
				className: "kt-node-check",
				transform: "translate(78,26)",
				children: [/* @__PURE__ */ f("circle", { r: 9 }), /* @__PURE__ */ f("path", { d: "M-4,0 L-1.2,3 L4.2,-3.2" })]
			}),
			m.map((e) => {
				let t = Math.max(34, e.text.length * 6.5 + 14);
				v -= t;
				let n = v;
				return v -= 4, /* @__PURE__ */ p("g", {
					className: `kt-node-badge is-${e.tone}`,
					transform: `translate(${n + t / 2},-40)`,
					children: [/* @__PURE__ */ f("rect", {
						x: -t / 2,
						y: -10,
						width: t,
						height: 20,
						rx: 10
					}), /* @__PURE__ */ f("text", {
						y: 4.5,
						textAnchor: "middle",
						children: e.text
					})]
				}, e.text);
			}),
			d && /* @__PURE__ */ p("text", {
				className: "kt-node-ticker",
				x: 0,
				y: 58,
				textAnchor: "middle",
				children: ["▸ ", H(d, 25)]
			}),
			a && /* @__PURE__ */ f("rect", {
				className: `kt-node-flash is-${a.tone}`,
				x: -97,
				y: -45,
				width: 194,
				height: 90,
				rx: 20
			}, a.n),
			/* @__PURE__ */ f("rect", {
				className: "kt-node-focus",
				x: -97,
				y: -45,
				width: 194,
				height: 90,
				rx: 20
			})
		]
	});
}
function Ar({ lane: e, box: t, onRetry: n }) {
	let r = () => n(e.key);
	return /* @__PURE__ */ p("g", {
		className: "kt-node-retry",
		transform: `translate(${t.x + 92 - 34},${t.y + 40 + 14})`,
		role: "button",
		tabIndex: 0,
		"aria-label": `Retry ${e.title}`,
		onClick: r,
		onKeyDown: (e) => {
			(e.key === "Enter" || e.key === " ") && (e.preventDefault(), r());
		},
		children: [
			/* @__PURE__ */ f("title", { children: `Retry ${e.title}: give it another round` }),
			/* @__PURE__ */ f("rect", {
				x: -32,
				y: -12,
				width: 64,
				height: 24,
				rx: 12
			}),
			/* @__PURE__ */ f("text", {
				y: 4.5,
				textAnchor: "middle",
				children: "↻ Retry"
			})
		]
	});
}
function jr({ lane: e, box: t, onGate: n }) {
	let r = e.gate_label || e.title;
	if (e.gate === "discussing") return /* @__PURE__ */ f("g", {
		className: "kt-gate",
		transform: `translate(${t.x},${t.y + 40 + 22})`,
		"data-testid": "kt-gate",
		children: /* @__PURE__ */ p("g", {
			className: "kt-gate-chip is-talking is-static",
			"aria-label": `${e.title} is answering your discussion`,
			children: [/* @__PURE__ */ f("rect", {
				x: -56,
				y: -13,
				width: 112,
				height: 26,
				rx: 13
			}), /* @__PURE__ */ f("text", {
				y: 5,
				textAnchor: "middle",
				children: "Answering you"
			})]
		})
	});
	let i = (t, r, i, a, o) => {
		let s = () => n?.(e.key, t);
		return /* @__PURE__ */ p("g", {
			className: `kt-gate-chip is-${t}${n ? "" : " is-static"}`,
			transform: `translate(${i},0)`,
			role: n ? "button" : void 0,
			tabIndex: n ? 0 : void 0,
			"aria-label": n ? o ?? r : void 0,
			onClick: s,
			onKeyDown: (e) => {
				(e.key === "Enter" || e.key === " ") && (e.preventDefault(), s());
			},
			children: [/* @__PURE__ */ f("rect", {
				x: -a / 2,
				y: -13,
				width: a,
				height: 26,
				rx: 13
			}), /* @__PURE__ */ f("text", {
				y: 5,
				textAnchor: "middle",
				children: r
			})]
		});
	};
	return /* @__PURE__ */ f("g", {
		className: "kt-gate",
		transform: `translate(${t.x},${t.y + 40 + 22})`,
		"data-testid": "kt-gate",
		children: e.can_discuss ? /* @__PURE__ */ p(d, { children: [
			e.overrule ? i("approve", "Approve anyway", -63, 100, `Approve ${r} anyway`) : i("approve", "✓ Approve", -66, 76, `Approve ${r}`),
			i("discuss", "Discuss", e.overrule ? 22 : 7, 62),
			i("revise", e.overrule ? "Rework" : "Send back", e.overrule ? 85 : 77, e.overrule ? 56 : 70)
		] }) : /* @__PURE__ */ p(d, { children: [e.overrule ? i("approve", "Approve anyway", -30, 100, `Approve ${r} anyway`) : i("approve", "✓ Approve", -38, 76, `Approve ${r}`), i("revise", e.overrule ? "Rework" : "Send back", e.overrule ? 52 : 39, e.overrule ? 56 : 70)] })
	});
}
var Mr = [
	{
		status: "running",
		text: "Running"
	},
	{
		status: "fixing",
		text: "Fixing"
	},
	{
		status: "queued",
		text: "Queued"
	},
	{
		status: "stalled",
		text: "Stuck"
	},
	{
		status: "awaiting_approval",
		text: "Awaiting approval"
	},
	{
		status: "done",
		text: "Done · to merge"
	},
	{
		status: "merged",
		text: "Merged"
	},
	{
		status: "failed",
		text: "Failed"
	},
	{
		status: "waiting",
		text: "Waiting on upstream"
	},
	{
		status: "skipped",
		text: "Skipped"
	}
];
function Nr() {
	return /* @__PURE__ */ p("div", {
		className: "kt-legend",
		role: "note",
		"aria-label": "Legend",
		children: [
			Mr.map((e) => /* @__PURE__ */ p("span", {
				className: `kt-legend-item is-${e.status}`,
				children: [/* @__PURE__ */ f("i", { "aria-hidden": "true" }), e.text]
			}, e.status)),
			/* @__PURE__ */ f("span", {
				className: "kt-legend-sep",
				"aria-hidden": "true"
			}),
			/* @__PURE__ */ p("span", {
				className: "kt-legend-item is-p-handoff",
				children: [/* @__PURE__ */ f("b", { "aria-hidden": "true" }), "Handoff"]
			}),
			/* @__PURE__ */ p("span", {
				className: "kt-legend-item is-p-merge",
				children: [/* @__PURE__ */ f("b", { "aria-hidden": "true" }), "Merged into run branch"]
			}),
			/* @__PURE__ */ p("span", {
				className: "kt-legend-item is-p-pass",
				children: [/* @__PURE__ */ f("b", { "aria-hidden": "true" }), "Checks all green"]
			}),
			/* @__PURE__ */ p("span", {
				className: "kt-legend-item is-p-fail",
				children: [/* @__PURE__ */ f("b", { "aria-hidden": "true" }), "Checks red / sent back"]
			})
		]
	});
}
//#endregion
//#region src/board/TestWall.tsx
function Pr(e) {
	let t = /* @__PURE__ */ new Map();
	for (let n of e) {
		let e = n.ac ?? "Other", r = t.get(e);
		r ? r.push(n) : t.set(e, [n]);
	}
	return [...t.entries()].sort(([e], [t]) => V(e === "Other" ? null : e) - V(t === "Other" ? null : t) || e.localeCompare(t)).map(([e, t]) => ({
		ac: e,
		cases: t.slice().sort((e, t) => e.name.localeCompare(t.name))
	}));
}
function Fr(e, t, n) {
	let r = re(e.ac === "Other" ? null : e.ac);
	return !n || r >= ne.length || t && re(t.ac === "Other" ? null : t.ac) === r ? null : ne[r].label;
}
function Ir({ tests: e, roles: t, focus: n, onRole: r, flips: i }) {
	let [a, o] = s(null), c = new Map(t.map((e) => [e.key, e])), l = Pr(e.cases), u = new Set(l.map((e) => re(e.ac === "Other" ? null : e.ac))).size > 1, m = e.cases.find((e) => e.id === a) ?? null, h = e.cases.filter((e) => e.status === "fail"), g = /* @__PURE__ */ new Map();
	for (let e of h) g.set(e.owner ?? "", (g.get(e.owner ?? "") ?? 0) + 1);
	let _ = e.total > 0 && e.failed === 0;
	return /* @__PURE__ */ p("section", {
		className: `kt-card kt-wall${_ ? " is-green" : ""}`,
		"data-testid": "kt-wall",
		"aria-label": "Checks",
		children: [
			/* @__PURE__ */ p("header", {
				className: "kt-card-head",
				children: [
					/* @__PURE__ */ f("h2", { children: "Checks" }),
					/* @__PURE__ */ p("span", {
						className: `kt-wall-score${_ ? " tone-ok" : e.failed ? " tone-bad" : ""}`,
						children: [
							e.passed,
							"/",
							e.total
						]
					}),
					/* @__PURE__ */ p("span", {
						className: "kt-wall-src",
						title: `The orchestrator runs this itself on the run branch after every merge: ${e.command} (it does not trust what an agent reports)`,
						children: [e.cases.length, " in all"]
					}),
					/* @__PURE__ */ f(Lr, { at: e.at })
				]
			}),
			e.history.length > 0 && /* @__PURE__ */ p("div", {
				className: "kt-spark-row",
				children: [/* @__PURE__ */ f("span", {
					title: "One point each time the app runs the checks on the run branch",
					children: "Passed"
				}), /* @__PURE__ */ f(Rr, {
					history: e.history,
					total: e.total
				})]
			}),
			e.cases.length === 0 ? /* @__PURE__ */ f("p", {
				className: "kt-dim kt-wall-empty",
				children: e.at ? "This run has no check cases" : "No checks yet: once the shot contract is compiled into checks, the app runs them itself on the run branch after every merge"
			}) : /* @__PURE__ */ f("div", {
				className: "kt-wall-grid",
				children: l.map((e, t) => /* @__PURE__ */ p("div", {
					className: `kt-ac${e.cases.length > 1 ? " is-multi" : ""}`,
					role: "group",
					"aria-label": e.ac,
					children: [
						Fr(e, l[t - 1], u) && /* @__PURE__ */ f("div", {
							className: "kt-group-label",
							children: Fr(e, l[t - 1], u)
						}),
						e.cases.length > 1 && /* @__PURE__ */ f("div", {
							className: "kt-ac-label",
							children: e.ac
						}),
						/* @__PURE__ */ f("div", {
							className: "kt-ac-cells",
							children: e.cases.map((t, a) => {
								let s = t.owner ? c.get(t.owner) : void 0, l = i[t.id] ?? 0, u = E(t.status), d = `${t.name}: ${u.label}${t.message ? `, ${t.message}` : ""}${s ? ` (owner: ${s.title})` : ""}`;
								return /* @__PURE__ */ f("button", {
									type: "button",
									className: `kt-cell is-${t.status}${n ? t.owner === n ? " is-hot" : " is-dim" : ""}`,
									"data-testid": "kt-cell",
									"data-case": t.id,
									"data-status": t.status,
									"aria-label": d,
									onMouseEnter: () => o(t.id),
									onMouseLeave: () => o((e) => e === t.id ? null : e),
									onFocus: () => o(t.id),
									onBlur: () => o((e) => e === t.id ? null : e),
									onClick: () => t.owner && r(t.owner),
									children: /* @__PURE__ */ p("span", {
										className: `kt-cell-face${l ? " is-flip" : ""}`,
										children: [
											/* @__PURE__ */ f("span", {
												className: "kt-cell-ac",
												children: e.cases.length > 1 ? `${e.ac.replace(/^[A-Z]+-/, "")}·${a + 1}` : (t.ac ?? t.name).replace(/^([A-Z]+)-/, "$1 ")
											}),
											/* @__PURE__ */ f("span", {
												className: "kt-cell-glyph",
												"aria-hidden": "true",
												children: u.glyph
											}),
											s && /* @__PURE__ */ f("span", {
												className: "kt-cell-owner",
												"aria-hidden": "true",
												children: /* @__PURE__ */ f(Z, {
													role: s.icon || s.key,
													size: 12
												})
											})
										]
									}, l)
								}, t.id);
							})
						})
					]
				}, e.ac))
			}),
			e.cases.length > 0 && /* @__PURE__ */ f("div", {
				className: `kt-wall-inspect${m ? ` is-${m.status}` : ""}`,
				"data-testid": "kt-inspect",
				children: m ? /* @__PURE__ */ p(d, { children: [
					/* @__PURE__ */ p("strong", { children: [
						E(m.status).glyph,
						" ",
						m.name
					] }),
					/* @__PURE__ */ f("span", {
						className: "kt-mono kt-dim",
						children: m.file
					}),
					m.owner && c.get(m.owner) && /* @__PURE__ */ p("span", { children: [
						/* @__PURE__ */ f(Z, {
							role: c.get(m.owner)?.icon || m.owner,
							size: 13
						}),
						" Owner: ",
						c.get(m.owner).title
					] }),
					m.ms !== null && /* @__PURE__ */ p("span", {
						className: "kt-dim",
						children: [m.ms, " ms"]
					}),
					m.message && /* @__PURE__ */ f("span", {
						className: "kt-fail-msg kt-mono",
						children: m.message
					})
				] }) : h.length ? /* @__PURE__ */ p("span", { children: [
					/* @__PURE__ */ p("strong", {
						className: "tone-bad",
						children: [h.length, " failed"]
					}),
					[...g.entries()].map(([e, t]) => {
						let n = c.get(e);
						return /* @__PURE__ */ p("span", {
							className: "kt-inspect-owner",
							children: [
								n ? /* @__PURE__ */ p(d, { children: [
									/* @__PURE__ */ f(Z, {
										role: n.icon || n.key,
										size: 13
									}),
									" ",
									n.title
								] }) : "no owner",
								" ",
								t
							]
						}, e || "none");
					}),
					/* @__PURE__ */ f("span", {
						className: "kt-dim",
						children: " · hover or focus a cell to see why it failed"
					})
				] }) : /* @__PURE__ */ f("strong", {
					className: "tone-ok",
					children: "All passed ✓"
				})
			})
		]
	});
}
function Lr({ at: e }) {
	let t = X();
	return /* @__PURE__ */ f("span", {
		className: "kt-dim kt-wall-at",
		children: e ? `Run ${I(t - e)}` : "Not run yet"
	});
}
function Rr({ history: e, total: t }) {
	if (!e.length) return null;
	let n = e[0].at, r = e[e.length - 1].at, i = Math.max(1, t, ...e.map((e) => e.passed + e.failed)), a = (e) => r > n ? 5 + (e - n) / (r - n) * 290 : 150, o = (e) => 35 - e / i * 30, s = `M${a(e[0].at).toFixed(1)},${o(e[0].passed).toFixed(1)}`;
	for (let t = 1; t < e.length; t++) s += ` H${a(e[t].at).toFixed(1)} V${o(e[t].passed).toFixed(1)}`;
	let c = e[e.length - 1], l = `${s} V35 H${a(e[0].at).toFixed(1)} Z`;
	return /* @__PURE__ */ p("svg", {
		className: "kt-spark",
		viewBox: "0 0 300 40",
		role: "img",
		"aria-label": `Passed over time: ${e.map((e) => e.passed).join(" → ")}`,
		children: [
			/* @__PURE__ */ f("line", {
				className: "kt-spark-total",
				x1: 0,
				x2: 300,
				y1: o(i),
				y2: o(i)
			}),
			/* @__PURE__ */ f("path", {
				className: "kt-spark-area",
				d: l
			}),
			/* @__PURE__ */ f("path", {
				className: "kt-spark-line",
				d: s
			}),
			e.map((t, n) => /* @__PURE__ */ f("circle", {
				className: t.failed ? "kt-spark-pt is-fail" : "kt-spark-pt is-pass",
				cx: a(t.at),
				cy: o(t.passed),
				r: n === e.length - 1 ? 3.4 : 2.2,
				children: /* @__PURE__ */ f("title", { children: `${t.passed}/${t.passed + t.failed}` })
			}, n)),
			/* @__PURE__ */ f("text", {
				className: "kt-spark-label",
				x: Math.min(298, a(c.at)),
				y: Math.max(9, o(c.passed) - 6),
				textAnchor: "end",
				children: c.passed
			})
		]
	});
}
//#endregion
//#region src/board/Knowledge.tsx
function zr(e) {
	let t = e.knowledge.source;
	if (!t) return "";
	if (t.present === null) return "Loading…";
	if (!t.present) return `Not attached yet: add ${t.path ? t.path : "this source"} under "Knowledge base → Sources" in the Crew sidebar`;
	let n = t.status === "synced" ? "synced" : t.files_total ? `indexing ${t.files_done ?? 0}/${t.files_total}` : t.status || "indexing";
	return `${t.items ?? 0} ${(t.items ?? 0) === 1 ? "document" : "documents"} · ${n}`;
}
function Br({ s: e }) {
	let t = e.rules.length ? `${e.rules[0]}${e.rules.length > 1 ? `–${e.rules[e.rules.length - 1].split("-")[1]}` : ""}` : "";
	return /* @__PURE__ */ p("li", {
		className: `kt-kb-chip is-${e.kind}`,
		title: `${e.owner ? `Set by ${e.owner}` : ""}${e.doc ? ` · ${e.doc} in the knowledge base` : ""}; ${e.why}`,
		children: [/* @__PURE__ */ p("b", { children: [
			e.kind === "data" ? "Data" : "Standard",
			": ",
			e.title
		] }), t && /* @__PURE__ */ f("span", {
			className: "kt-mono",
			children: t
		})]
	});
}
function Vr({ run: e, onRole: t }) {
	let n = X(), r = e.knowledge.source;
	if (!r && e.standards.length === 0) return null;
	let i = new Map(e.roles.map((e) => [e.key, e])), a = [...e.knowledge.hits].reverse(), o = e.knowledge.hits.filter((e) => e.kind === "search").length, s = e.knowledge.hits.length - o;
	return /* @__PURE__ */ p("section", {
		className: "kt-kb",
		"aria-label": "Knowledge base and company standards",
		"data-testid": "kt-kb",
		children: [/* @__PURE__ */ p("div", {
			className: "kt-kb-col",
			children: [/* @__PURE__ */ p("p", {
				className: "kt-kb-head",
				children: [/* @__PURE__ */ p("b", { children: [
					/* @__PURE__ */ f(Z, {
						role: "book",
						size: 16
					}),
					" Knowledge base",
					r ? ` "${r.name}"` : ""
				] }), /* @__PURE__ */ f("span", {
					className: `kt-dim${r && r.present === !1 ? " kt-warn" : ""}`,
					children: zr(e)
				})]
			}), /* @__PURE__ */ f("ul", {
				className: "kt-kb-chips",
				"aria-label": "Company standards and data that apply",
				children: e.standards.map((e) => /* @__PURE__ */ f(Br, { s: e }, e.id))
			})]
		}), /* @__PURE__ */ p("div", {
			className: "kt-kb-col is-hits",
			children: [/* @__PURE__ */ p("p", {
				className: "kt-kb-head",
				children: [/* @__PURE__ */ f("b", { children: "What the agents looked up" }), /* @__PURE__ */ p("span", {
					className: "kt-dim",
					children: [
						"Knowledge-base lookups ",
						o,
						" · data reads ",
						s
					]
				})]
			}), a.length === 0 ? /* @__PURE__ */ f("p", {
				className: "kt-dim kt-kb-empty",
				children: "No lookups yet"
			}) : /* @__PURE__ */ f("ol", {
				className: "kt-kb-hits",
				children: a.slice(0, 8).map((e, r) => {
					let a = i.get(e.role);
					return /* @__PURE__ */ p("li", {
						className: `is-${e.kind}`,
						children: [
							/* @__PURE__ */ p("button", {
								type: "button",
								className: "kt-kb-who",
								onClick: () => t?.(e.role),
								children: [
									/* @__PURE__ */ f(Z, {
										role: a?.icon || e.role,
										size: 13
									}),
									" ",
									a?.title ?? e.role
								]
							}),
							/* @__PURE__ */ f("span", {
								className: "kt-kb-what",
								children: e.kind === "search" ? `Looked up "${e.text}"` : `Read data ${e.text}`
							}),
							/* @__PURE__ */ f("small", {
								className: "kt-dim",
								children: I(n - e.at)
							})
						]
					}, `${e.at}-${r}`);
				})
			})]
		})]
	});
}
//#endregion
//#region src/board/SignOff.tsx
var Hr = "video-builder-team:signer";
function Ur({ run: e, onSign: t }) {
	let [n, r] = s(() => typeof localStorage < "u" && localStorage.getItem(Hr) || ""), [i, a] = s(""), [o, c] = s(!1), [l, u] = s(""), d = e.tests, m = ne.map((e, t) => {
		let n = d.cases.filter((e) => re(e.ac) === t);
		return {
			...e,
			total: n.length,
			passed: n.filter((e) => e.status === "pass").length
		};
	}).filter((e) => e.total > 0), h = e.overruled, g = e.roles.filter((t) => t.gate_label && e.gate_notes[t.key] && t.key !== h?.role), _ = e.events.filter((e) => e.kind === "bounce" && e.from === "person"), v = (t) => Math.max(-1, ...e.events.filter((e) => e.kind === "approved" && e.role === t).map((e) => e.seq)), y = [..._.map((e) => ({
		seq: e.seq,
		key: `b${e.seq}`,
		back: !0,
		text: e.text.replace(/^(?:人|(?:a )?person\s+)/i, "")
	})), ...g.map((t) => ({
		seq: v(t.key),
		key: t.key,
		back: !1,
		text: `Approved ${t.gate_label}: ${e.gate_notes[t.key]}`
	}))].sort((e, t) => (e.seq < 0 ? Infinity : e.seq) - (t.seq < 0 ? Infinity : t.seq)), b = e.roles.filter((e) => e.writable.length === 0 && e.status !== "skipped"), x = b[0], S = e.roles.reduce((e, t) => e + t.commits.length, 0), C = e.roles.filter((e) => e.status !== "skipped"), w = d.total > 0 && d.failed === 0;
	return /* @__PURE__ */ p("section", {
		id: "kt-signoff",
		className: `kt-sign${e.signoff ? " is-signed" : ""}`,
		"aria-label": "Sign-off sheet",
		"data-testid": "kt-sign",
		children: [
			/* @__PURE__ */ p("header", {
				className: "kt-sign-head",
				children: [/* @__PURE__ */ f("h2", { children: "Sign-off sheet" }), /* @__PURE__ */ f("p", {
					className: "kt-dim",
					children: "Confirmed by the owner before release"
				})]
			}),
			/* @__PURE__ */ p("dl", {
				className: "kt-sign-grid",
				children: [
					/* @__PURE__ */ p("div", { children: [/* @__PURE__ */ f("dt", { children: "Requirement" }), /* @__PURE__ */ f("dd", { children: e.requirement || e.title })] }),
					/* @__PURE__ */ p("div", { children: [/* @__PURE__ */ f("dt", { children: "Decisions made by people" }), /* @__PURE__ */ f("dd", { children: g.length || _.length || h ? /* @__PURE__ */ p("ul", { children: [y.map((e) => /* @__PURE__ */ f("li", {
						className: e.back ? "kt-sign-back" : void 0,
						children: e.text
					}, e.key)), h && /* @__PURE__ */ p("li", {
						className: "kt-sign-back",
						"data-testid": "kt-sign-overruled",
						children: [
							"Overruled the review and approved ",
							e.roles.find((e) => e.key === h.role)?.gate_label || h.role,
							": ",
							h.note
						]
					})] }) : "(no comments left at the gates)" })] }),
					/* @__PURE__ */ p("div", { children: [/* @__PURE__ */ f("dt", { children: "Machine checks" }), /* @__PURE__ */ p("dd", { children: [/* @__PURE__ */ p("b", {
						className: w ? "kt-ok" : "kt-bad",
						children: [
							d.passed,
							"/",
							d.total,
							" passed"
						]
					}), /* @__PURE__ */ f("ul", {
						className: "kt-sign-groups",
						children: m.map((e) => /* @__PURE__ */ p("li", {
							className: e.passed === e.total ? "is-ok" : "is-bad",
							children: [
								e.label,
								" ",
								e.passed,
								"/",
								e.total
							]
						}, e.prefix))
					})] })] }),
					/* @__PURE__ */ p("div", { children: [/* @__PURE__ */ f("dt", { children: "Independent review" }), b.length > 1 ? /* @__PURE__ */ p("dd", {
						"data-testid": "kt-sign-reviews",
						children: ["Each in its own session, reading the changes only:", /* @__PURE__ */ f("ul", { children: b.map((e) => /* @__PURE__ */ p("li", { children: [
							e.title,
							": ",
							e.summary || (e.status === "waiting" ? "Not its turn yet" : "No verdict"),
							h?.role === e.key ? " (a person overruled this verdict)" : ""
						] }, e.key)) })]
					}) : /* @__PURE__ */ f("dd", { children: x ? `${x.title} (separate session, reads the changes only): ${x.summary || "No verdict"}${h?.role === x.key ? " (a person overruled this verdict)" : ""}` : "This team has no independent review" })] }),
					/* @__PURE__ */ p("div", { children: [/* @__PURE__ */ f("dt", { children: "What the agents did" }), /* @__PURE__ */ p("dd", { children: [
						C.length,
						" ",
						C.length === 1 ? "member" : "members",
						" · ",
						S,
						" ",
						S === 1 ? "commit" : "commits",
						" · time ",
						F(e.wall_s),
						" · ",
						B(e.credits),
						" credits"
					] })] })
				]
			}),
			e.signoff ? /* @__PURE__ */ p("p", {
				className: "kt-sign-done",
				role: "status",
				children: [
					/* @__PURE__ */ f(Z, {
						role: "sign",
						size: 16
					}),
					" ",
					/* @__PURE__ */ f("b", { children: e.signoff.by }),
					" signed off on ",
					(/* @__PURE__ */ new Date(e.signoff.at * 1e3)).toLocaleString("en-US", { hour12: !1 }),
					e.signoff.note ? `: ${e.signoff.note}` : "",
					" (checks at signing: ",
					e.signoff.tests,
					")"
				]
			}) : e.sign_block ? /* @__PURE__ */ f("p", {
				className: "kt-sign-blocked",
				role: "status",
				"data-testid": "kt-sign-blocked",
				children: e.sign_block
			}) : t ? /* @__PURE__ */ p("form", {
				className: "kt-sign-form",
				onSubmit: async (e) => {
					if (e.preventDefault(), t && n.trim() && !o) {
						c(!0), u("");
						try {
							localStorage.setItem(Hr, n.trim()), await t(n.trim(), i.trim());
						} catch (e) {
							u(e instanceof Error ? e.message : String(e));
						} finally {
							c(!1);
						}
					}
				},
				children: [
					/* @__PURE__ */ f("input", {
						"aria-label": "Signed by",
						placeholder: "Signed by",
						value: n,
						onChange: (e) => r(e.target.value)
					}),
					/* @__PURE__ */ f("input", {
						"aria-label": "Note",
						placeholder: "Note (optional), e.g. checked in the staging environment",
						value: i,
						onChange: (e) => a(e.target.value)
					}),
					/* @__PURE__ */ f("button", {
						type: "submit",
						className: "kt-btn is-primary",
						disabled: o || !n.trim(),
						children: o ? "Signing…" : w ? "Sign off" : `${d.failed} not passed, sign off anyway`
					}),
					l && /* @__PURE__ */ f("span", {
						className: "kt-error",
						children: l
					})
				]
			}) : null
		]
	});
}
//#endregion
//#region src/board/timeline.ts
function Wr(e, t) {
	let n = e.started_at, r = t.length ? Math.max(...t.map((e) => e.at)) : n;
	return {
		start: n,
		end: Math.max(e.ended_at ?? r, r, n + 1)
	};
}
var Gr = (e) => {
	let t = e.search(/[:：]/);
	return t >= 0 ? e.slice(t + 1).trim() : "";
};
function Kr(e, t, n) {
	let r = Wr(e, t);
	if (n >= r.end) return {
		...e,
		events: e.events
	};
	let i = t.filter((e) => e.at <= n).sort((e, t) => e.seq - t.seq), a = new Map(e.roles.map((e) => [e.key, e])), o = /* @__PURE__ */ new Map(), s = new Set(t.filter((e) => e.kind === "skipped" && e.role).map((e) => e.role));
	for (let t of e.roles) o.set(t.key, {
		status: t.status === "skipped" && !s.has(t.key) ? "skipped" : "waiting",
		attempts: 0,
		doing: t.assignment,
		summary: null,
		spans: [],
		gate: null,
		deployed: null,
		lastTool: "",
		lastAt: null
	});
	let c = (e, t) => {
		let n = e.spans[e.spans.length - 1];
		n && n.b === null && (n.b = t);
	}, l = null, u = [];
	for (let e of i) {
		let t = e.role ? o.get(e.role) : void 0;
		switch (e.kind) {
			case "spawned":
				t && (t.attempts += 1, t.status = t.attempts > 1 && a.get(e.role)?.writable.length ? "fixing" : "running", t.spans.push({
					a: e.at,
					b: null
				}), t.doing = (/(?:第 \d+ 轮|\bround \d+)\s*[:：]/i.test(e.text) ? Gr(e.text) : "") || a.get(e.role)?.assignment || "");
				break;
			case "tool":
				t && (t.lastTool = Gr(e.text) || e.text, t.lastAt = e.at);
				break;
			case "done":
				t && (c(t, e.at), t.status = "done", t.summary = Gr(e.text) || t.summary);
				break;
			case "review":
				t && (c(t, e.at), t.status = "done", t.summary = Gr(e.text) || t.summary);
				break;
			case "merged":
				t && (c(t, e.at), t.status = "merged");
				break;
			case "failed":
				t && (c(t, e.at), t.status = "failed");
				break;
			case "skipped":
				t && (t.status = "skipped", t.summary = a.get(e.role)?.summary ?? null);
				break;
			case "gate":
				t && (t.gate = "pending");
				break;
			case "talk":
				t && e.from === "person" && (t.gate = "discussing");
				break;
			case "approved":
				t && (t.gate = "approved");
				break;
			case "bounce": {
				let t = e.to ? o.get(e.to) : void 0;
				e.from === "person" && t ? (t.gate = null, a.get(e.to)?.writable.length || (t.status = "waiting")) : t && t.status !== "waiting" && (t.status = "fixing");
				break;
			}
			case "deployed":
				t && (t.deployed = {
					url: String(e.data?.url ?? ""),
					at: e.at
				});
				break;
			case "tests": {
				l = e;
				let t = e.data;
				t && typeof t.passed == "number" && typeof t.total == "number" && u.push({
					at: e.at,
					passed: t.passed,
					failed: t.total - t.passed
				});
				break;
			}
		}
	}
	let d = e.roles.map((e) => {
		let t = o.get(e.key), r = t.spans.reduce((e, t) => e + Math.max(0, (t.b ?? n) - t.a), 0), i = t.spans[t.spans.length - 1], a = t.status === "running" || t.status === "fixing", s = a && i ? {
			id: `replay-${e.key}`,
			turns: 0,
			tool_count: 0,
			last_tool: t.lastTool,
			last_activity: t.lastAt ?? i.a,
			started: i.a,
			elapsed_s: Math.max(0, n - i.a),
			queued_reason: null,
			error: null,
			recent_tools: [],
			text_tail: null,
			credits: null
		} : null, c = t.status === "merged" || t.status === "done", l = t.attempts >= e.attempt && !a && t.status !== "waiting";
		return {
			...e,
			status: t.status,
			attempt: Math.max(1, t.attempts),
			agent: s,
			doing: t.doing,
			summary: c || t.status === "failed" || t.status === "skipped" ? t.summary ?? e.summary : null,
			active_s: Math.round(r * 10) / 10,
			started_at: t.spans[0]?.a ?? null,
			done_at: c ? t.spans[t.spans.length - 1]?.b ?? null : null,
			gate: e.gate_label ? t.gate : e.gate,
			deployed: t.deployed,
			credits: l ? e.credits : null,
			files: t.status === "merged" ? e.files : [],
			lines: t.status === "merged" ? e.lines : {
				added: 0,
				removed: 0
			},
			commits: e.commits.filter((e) => e.at <= n),
			kinds: e.kinds.slice(0, Math.max(1, t.attempts))
		};
	}), f = /* @__PURE__ */ new Map(), p = l, m = p?.data ?? null;
	for (let [e, t] of m?.cases ?? []) f.set(e, t);
	let h = e.tests.cases.filter((e) => f.has(e.id)).map((e) => ({
		...e,
		status: f.get(e.id),
		message: f.get(e.id) === "fail" ? e.message : null
	})), g = m?.passed ?? h.filter((e) => e.status === "pass").length, _ = m?.total ?? h.length, v = {
		...e.tests,
		at: p?.at ?? null,
		cases: h,
		passed: g,
		failed: _ - g,
		total: _,
		history: u
	}, y = d.some((e) => e.gate === "pending"), b = d.some((e) => e.writable.length === 0 && (e.status === "running" || e.status === "fixing")), x = y ? "gating" : b ? "reviewing" : "running", S = d.filter((e) => e.credits !== null);
	return {
		...e,
		status: x,
		ended_at: null,
		wall_s: Math.round(Math.max(0, n - r.start) * 10) / 10,
		serial_s: d.reduce((e, t) => e + t.active_s, 0),
		credits: S.length ? S.reduce((e, t) => e + (t.credits ?? 0), 0) : null,
		roles: d,
		tests: v,
		merges: e.merges.filter((e) => e.at <= n),
		events: i.slice(-200),
		gate_notes: Object.fromEntries(Object.entries(e.gate_notes).filter(([e]) => d.find((t) => t.key === e)?.gate === "approved")),
		signoff: null,
		knowledge: {
			...e.knowledge,
			hits: e.knowledge.hits.filter((e) => e.at <= n)
		},
		...e.media ? { media: e.media.filter((e) => z(e) <= n) } : {}
	};
}
//#endregion
//#region src/board/Replay.tsx
var qr = [
	10,
	30,
	60,
	120
];
function Jr(e) {
	return qr.find((t) => e / t <= 90) ?? qr[qr.length - 1];
}
var Yr = {
	id: null,
	events: null,
	t: 0,
	speed: qr[1],
	playing: !1,
	loading: !1,
	error: ""
};
function Xr(e, t, r) {
	let [c, l] = s(Yr), u = o(null), d = o(!1), f = !!(t && c.id === t.id && c.events), p = a(() => f && t && c.events ? Wr(t, c.events) : null, [
		f,
		t,
		c.events
	]);
	i(() => {
		c.id && t && t.id !== c.id && l(Yr);
	}, [t, c.id]);
	let m = n(() => {
		if (!t) return;
		let n = t.id;
		l({
			...Yr,
			id: n,
			loading: !0
		}), e.get(v.events(n)).then((e) => {
			let r = Array.isArray(e?.events) ? e.events : [], i = Wr(t, r);
			u.current = null, l({
				...Yr,
				id: n,
				events: r,
				t: i.start,
				speed: Jr(i.end - i.start),
				playing: !0
			});
		}).catch((e) => l({
			...Yr,
			error: `Replay did not open: ${Q(e)}`
		}));
	}, [e, t]), h = n(() => {
		u.current = null, l(Yr);
	}, []), g = n(() => {
		l((e) => p ? e.t >= p.end ? (d.current = !0, u.current = null, {
			...e,
			t: p.start,
			playing: !0
		}) : {
			...e,
			playing: !e.playing
		} : e);
	}, [p]), _ = n((e) => {
		d.current = !0, l((t) => ({
			...t,
			t: e
		}));
	}, []), y = n((e) => l((t) => ({
		...t,
		speed: e
	})), []), b = n(() => l((e) => ({
		...e,
		playing: !1
	})), []);
	i(() => {
		if (!f || !c.playing || !p) return;
		let e = setInterval(() => {
			l((e) => {
				let t = Math.min(p.end, e.t + e.speed * 250 / 1e3);
				return {
					...e,
					t,
					playing: t < p.end
				};
			});
		}, 250);
		return () => clearInterval(e);
	}, [
		f,
		c.playing,
		p
	]);
	let x = a(() => f && t && c.events ? Kr(t, c.events, c.t) : null, [
		f,
		t,
		c.events,
		c.t
	]);
	i(() => {
		if (!x) return;
		let e = Je(u.current, x, {
			at: c.t,
			resync: d.current,
			lateS: Math.max(30, c.speed * 250 * 2 / 1e3)
		});
		d.current = !1, u.current = x, r(e);
	}, [x]);
	let S = a(() => x ? {
		at: Math.min(c.t, p?.end ?? c.t),
		receivedAt: Infinity
	} : null, [
		x,
		c.t,
		p
	]);
	return {
		id: c.id,
		loading: c.loading,
		error: c.error,
		run: x,
		clock: S,
		span: p,
		t: c.t,
		speed: c.speed,
		playing: c.playing,
		start: m,
		exit: h,
		toggle: g,
		pause: b,
		seek: _,
		setSpeed: y
	};
}
function Zr({ rp: e }) {
	if (e.loading) return /* @__PURE__ */ f("div", {
		className: "kt-replay",
		role: "status",
		children: "Reading this run's record…"
	});
	if (e.error) return /* @__PURE__ */ f("div", {
		className: "kt-banner is-error",
		role: "alert",
		children: e.error
	});
	if (!e.run || !e.span) return null;
	let { start: t, end: n } = e.span, r = e.t >= n;
	return /* @__PURE__ */ p("div", {
		className: "kt-replay",
		role: "group",
		"aria-label": "Replay",
		children: [
			/* @__PURE__ */ f("span", {
				className: "kt-pill tone-info",
				children: "Replay"
			}),
			/* @__PURE__ */ f("button", {
				type: "button",
				className: "kt-btn kt-btn-icon",
				onClick: e.toggle,
				"aria-label": e.playing ? "Pause" : r ? "Play again from the start" : "Play",
				title: e.playing ? "Pause" : r ? "Play again from the start" : "Play",
				children: e.playing ? "⏸" : r ? "↺" : "▶"
			}),
			/* @__PURE__ */ f("input", {
				type: "range",
				className: "kt-replay-scrub",
				"aria-label": "Replay position",
				min: t,
				max: n,
				step: 1,
				value: Math.min(n, e.t),
				onChange: (t) => e.seek(Number(t.target.value))
			}),
			/* @__PURE__ */ p("span", {
				className: "kt-mono kt-replay-time",
				children: [
					P(Math.round(e.t - t)),
					" / ",
					P(Math.round(n - t))
				]
			}),
			/* @__PURE__ */ f("span", {
				className: "kt-replay-speeds",
				role: "radiogroup",
				"aria-label": "Speed",
				children: qr.map((t) => /* @__PURE__ */ p("button", {
					type: "button",
					role: "radio",
					"aria-checked": e.speed === t,
					className: `kt-btn${e.speed === t ? " is-on" : ""}`,
					onClick: () => e.setSpeed(t),
					children: [t, "×"]
				}, t))
			}),
			/* @__PURE__ */ f("span", {
				className: "kt-dim kt-replay-note",
				children: r ? "Finished: below is how this run ended" : "Replaying this run from its record; no agent is called"
			}),
			/* @__PURE__ */ f("button", {
				type: "button",
				className: "kt-btn",
				onClick: e.exit,
				children: "Exit replay"
			})
		]
	});
}
//#endregion
//#region src/board/Samples.tsx
var Qr = {
	hyperframes: "HyperFrames",
	"canvas-kit": "canvas"
};
function $r(e) {
	let t = Math.round(e);
	return t >= 60 ? `${Math.floor(t / 60)} min ${String(t % 60).padStart(2, "0")} s` : `${t} s`;
}
function ei(e) {
	let [t, n] = s(null), [r, a] = s("");
	return i(() => {
		let t = !0;
		return e.get(v.samples()).then((e) => t && n(e)).catch((e) => t && a(Q(e))), () => {
			t = !1;
		};
	}, [e]), {
		data: t,
		err: r
	};
}
function ti({ s: e, onOpen: t }) {
	return /* @__PURE__ */ f("li", { children: /* @__PURE__ */ p("button", {
		type: "button",
		className: "kt-sample",
		onClick: t,
		"aria-label": `Play sample: ${e.title}`,
		"data-testid": "kt-sample",
		children: [
			/* @__PURE__ */ p("span", {
				className: "kt-preview-img",
				children: [
					e.poster ? /* @__PURE__ */ f("img", {
						src: v.sample(e.id, "poster"),
						alt: "",
						loading: "lazy",
						decoding: "async"
					}) : /* @__PURE__ */ f("span", {
						className: "kt-media-noimg",
						children: "No poster"
					}),
					/* @__PURE__ */ f("span", {
						className: "kt-preview-play",
						"aria-hidden": "true",
						children: "▶"
					}),
					/* @__PURE__ */ f("span", {
						className: "kt-preview-count",
						children: $r(e.duration_s)
					}),
					/* @__PURE__ */ f("span", {
						className: `kt-sample-status${/^sign/i.test(e.status) ? " is-signed" : ""}`,
						children: e.status
					})
				]
			}),
			/* @__PURE__ */ f("b", {
				className: "kt-sample-title",
				children: e.title
			}),
			e.line && /* @__PURE__ */ f("span", {
				className: "kt-sample-line",
				children: e.line
			}),
			/* @__PURE__ */ p("span", {
				className: "kt-sample-tags",
				children: [
					/* @__PURE__ */ f("span", {
						className: "kt-tag",
						children: e.form_name || "No form"
					}),
					/* @__PURE__ */ f("span", {
						className: "kt-tag",
						children: e.world
					}),
					/* @__PURE__ */ f("span", {
						className: "kt-tag",
						children: Qr[e.engine] ?? e.engine
					})
				]
			})
		]
	}) });
}
function ni({ s: e }) {
	return /* @__PURE__ */ p("span", {
		className: "kt-sample-detail",
		children: [
			[
				e.form_name && `Form: ${e.form_name}`,
				`World: ${e.world}`,
				`Engine: ${Qr[e.engine] ?? e.engine}`,
				$r(e.duration_s),
				e.date,
				e.status
			].filter(Boolean).join(" · "),
			(e.angle || e.hook || e.payoff) && /* @__PURE__ */ f("br", {}),
			[
				e.angle && `Angle: ${e.angle}`,
				e.hook && `Hook: ${e.hook}`,
				e.payoff && `Payoff: ${e.payoff}`
			].filter(Boolean).join(" · ")
		]
	});
}
function ri({ api: e, compact: t = !1 }) {
	let { data: n, err: r } = ei(e), [i, a] = s(null), o = n?.samples ?? [];
	if (r) return /* @__PURE__ */ p("p", {
		className: "kt-dim",
		role: "status",
		children: ["Sample films could not be read: ", r]
	});
	if (!n) return /* @__PURE__ */ f("p", {
		className: "kt-dim",
		children: "Reading sample films…"
	});
	if (!o.length) return /* @__PURE__ */ f("p", {
		className: "kt-dim",
		role: "status",
		children: n.error || "The sample film library is empty"
	});
	let c = i === null ? null : o[i];
	return /* @__PURE__ */ p(d, { children: [/* @__PURE__ */ f("ul", {
		className: `kt-samples${t ? " is-compact" : ""}`,
		"aria-label": "Samples",
		children: o.map((e, t) => /* @__PURE__ */ f(ti, {
			s: e,
			onOpen: () => a(t)
		}, e.id))
	}), c && i !== null && /* @__PURE__ */ f(Ut, {
		title: "Sample",
		items: o.map((e) => ({
			key: e.id,
			kind: "video",
			src: v.sample(e.id, "video"),
			poster: e.poster ? v.sample(e.id, "poster") : void 0,
			label: e.title,
			sub: /* @__PURE__ */ f(ni, { s: e })
		})),
		at: i,
		onAt: a,
		onClose: () => a(null)
	})] });
}
function ii({ api: e, onLibrary: t }) {
	return /* @__PURE__ */ p("section", {
		className: "kt-card kt-shelf",
		"aria-label": "Sample films",
		"data-testid": "kt-shelf",
		children: [/* @__PURE__ */ p("header", {
			className: "kt-card-head",
			children: [
				/* @__PURE__ */ f("h2", { children: "Sample films" }),
				/* @__PURE__ */ f("span", {
					className: "kt-dim",
					children: "Films this team has made; click to play. Different forms, worlds and engines give different looks"
				}),
				/* @__PURE__ */ f("span", { className: "kt-grow" }),
				t && /* @__PURE__ */ f("button", {
					type: "button",
					className: "kt-btn is-small",
					onClick: t,
					title: "Assets, components, forms and run statistics",
					children: "Asset library"
				})
			]
		}), /* @__PURE__ */ f(ri, { api: e })]
	});
}
function ai({ api: e, onClose: t }) {
	let n = o(null);
	return i(() => n.current?.focus(), []), i(() => {
		let e = (e) => {
			e.key !== "Escape" || document.querySelector("[data-testid=\"kt-viewer\"]") || (e.preventDefault(), e.stopPropagation(), t());
		};
		return window.addEventListener("keydown", e, { capture: !0 }), () => window.removeEventListener("keydown", e, { capture: !0 });
	}, [t]), /* @__PURE__ */ f("div", {
		className: "kt-sheet-back",
		role: "dialog",
		"aria-modal": "true",
		"aria-label": "Sample films",
		"data-testid": "kt-sample-window",
		onMouseDown: (e) => e.target === e.currentTarget && t(),
		children: /* @__PURE__ */ p("section", {
			className: "kt-card kt-sheet",
			children: [/* @__PURE__ */ p("header", {
				className: "kt-card-head",
				children: [
					/* @__PURE__ */ f("h2", { children: "Sample films" }),
					/* @__PURE__ */ f("span", {
						className: "kt-dim",
						children: "Films this team has made; click to play"
					}),
					/* @__PURE__ */ f("span", { className: "kt-grow" }),
					/* @__PURE__ */ f("button", {
						ref: n,
						type: "button",
						className: "kt-btn is-small",
						onClick: t,
						"aria-label": "Close sample films",
						children: "✕"
					})
				]
			}), /* @__PURE__ */ f(ri, { api: e })]
		})
	});
}
//#endregion
//#region src/board/Branches.tsx
var oi = 5e3;
function si(e, t, r = oi) {
	let [a, o] = s(null), [c, l] = s(""), [u, d] = s(0), f = n(() => d((e) => e + 1), []);
	return i(() => {
		let n = !0;
		return e.get(v.branches(t)).then((e) => {
			n && (o(e), l(""));
		}).catch((e) => n && l(Q(e))), () => {
			n = !1;
		};
	}, [
		e,
		t,
		u
	]), i(() => {
		if (!r) return;
		let e = setInterval(f, r);
		return () => clearInterval(e);
	}, [r, f]), {
		data: a,
		err: c,
		reload: f
	};
}
function ci(e) {
	let t = e.roles.find((e) => e.questions?.some((e) => e.branch));
	return t?.gate_label || t?.title || "";
}
function li(e) {
	return e.gate ? `${e.gate.state === "discussing" ? "In discussion" : "Awaiting your approval"}: ${e.gate.label}` : e.signoff ? `Signed off: ${e.signoff.by}` : e.delivery ? "Final film made, awaiting sign-off" : N(e.status) ? "Working" : D(e.status).label;
}
var ui = (e) => {
	let t = li(e), n = D(e.status).label;
	return e.gate || t === n ? t : t === "Working" ? n : `${n}, ${t}`;
}, di = (e) => e.reduce((e, t) => !e || z(t) > z(e) ? t : e, null);
function fi(e) {
	return e.delivery ? e.media.find((t) => t.path === e.delivery) ?? {
		path: e.delivery,
		kind: "video",
		bytes: 0,
		mtime: 0,
		label: e.delivery.split("/").pop() ?? e.delivery,
		stage: "Final film",
		role: null
	} : di(e.media.filter((e) => e.kind === "video" && e.role === null && (Kt(e) === "Final film" || Kt(e) === "Animatic")));
}
function pi(e) {
	return [{
		key: "2.7",
		title: "2.7 Animatic contact sheet"
	}, {
		key: "3.7",
		title: "3.7 Review contact sheet"
	}].map((t) => ({
		...t,
		items: e.media.filter((e) => e.kind === "image" && e.path.startsWith(`docs/sheets/${t.key}-`)).sort((e, t) => e.path.localeCompare(t.path))
	})).filter((e) => e.items.length > 0);
}
var mi = (e, t) => t.kind === "video" ? Jt(e, t) : St(e, t);
function hi({ api: e, run: t, onPick: n, onCompare: r, refreshMs: i }) {
	let { data: a, err: o } = si(e, t.id, i), s = a?.branches ?? [], c = ci(t), l = t.parent ? `This is Branch ${t.parent.label} (option ${t.parent.option}) split from "${a?.parent.title ?? t.parent.id}"; the ${s.length || "several"} branches from the same gate:` : `${c ? `Split at the "${c}" gate into ` : "Split into "}${s.length || t.branches?.length || 0} branches, each carrying on and signed off on its own`;
	return /* @__PURE__ */ p("section", {
		className: "kt-card kt-branches",
		"aria-label": "Branches",
		"data-testid": "kt-branches",
		children: [
			/* @__PURE__ */ p("header", {
				className: "kt-card-head",
				children: [
					/* @__PURE__ */ f("h2", { children: "Branches" }),
					/* @__PURE__ */ f("span", {
						className: "kt-dim",
						children: l
					}),
					/* @__PURE__ */ f("span", { className: "kt-grow" }),
					t.parent && /* @__PURE__ */ f("button", {
						type: "button",
						className: "kt-btn is-small",
						onClick: () => n(t.parent.id),
						title: "The run from before the branch",
						children: "See the original run"
					}),
					s.length > 0 && /* @__PURE__ */ f("button", {
						type: "button",
						className: "kt-btn is-small is-primary",
						onClick: r,
						children: "Compare side by side"
					})
				]
			}),
			o && !a && /* @__PURE__ */ p("p", {
				className: "kt-dim",
				role: "status",
				children: ["Branches could not be read: ", o]
			}),
			!a && !o && /* @__PURE__ */ f("p", {
				className: "kt-dim",
				children: "Reading branches…"
			}),
			a && !s.length && /* @__PURE__ */ f("p", {
				className: "kt-dim",
				children: "The branches are not set up yet; the app will try again."
			}),
			s.length > 0 && /* @__PURE__ */ f("ol", {
				className: "kt-branch-row",
				children: s.map((e) => {
					let r = di(e.media), i = D(e.status), a = e.id === t.id;
					return /* @__PURE__ */ f("li", { children: /* @__PURE__ */ p("button", {
						type: "button",
						className: `kt-branch${a ? " is-current" : ""}${e.gate ? " is-wait" : ""}`,
						onClick: () => n(e.id),
						"aria-current": a ? "true" : void 0,
						"aria-label": `Branch ${e.label}: ${ui(e)}${a ? " (viewing)" : ""}`,
						"data-testid": "kt-branch",
						children: [
							/* @__PURE__ */ p("span", {
								className: "kt-preview-img",
								children: [
									r ? /* @__PURE__ */ f("img", {
										src: mi(e.id, r),
										alt: "",
										loading: "lazy",
										decoding: "async"
									}) : /* @__PURE__ */ f("span", {
										className: "kt-media-noimg",
										children: "No pictures yet"
									}),
									r?.kind === "video" && /* @__PURE__ */ f("span", {
										className: "kt-preview-play",
										"aria-hidden": "true",
										children: "▶"
									}),
									a && /* @__PURE__ */ f("span", {
										className: "kt-preview-new",
										children: "Viewing"
									})
								]
							}),
							/* @__PURE__ */ p("span", {
								className: "kt-branch-name",
								children: [/* @__PURE__ */ p("b", { children: ["Branch ", e.label] }), /* @__PURE__ */ f("span", {
									className: `kt-pill tone-${i.tone}${i.active ? " is-live" : ""}`,
									children: i.label
								})]
							}),
							/* @__PURE__ */ f("span", {
								className: `kt-branch-state${e.gate ? " is-wait" : ""}`,
								children: li(e)
							}),
							/* @__PURE__ */ p("small", {
								className: "kt-dim",
								children: [
									"Time ",
									P(e.wall_s),
									" · ",
									e.credits === null ? "credits not reported yet" : `${B(e.credits)} credits`,
									r ? ` · latest picture: ${Kt(r)}` : ""
								]
							})
						]
					}) }, e.id);
				})
			})
		]
	});
}
function gi({ run: e, onPick: t, onCompare: n }) {
	let r = e.branches ?? [], i = ci(e);
	return /* @__PURE__ */ p("div", {
		className: "kt-banner is-branched",
		role: "note",
		"data-testid": "kt-branched",
		children: [
			/* @__PURE__ */ p("span", { children: [
				"This run split into ",
				r.length,
				" branches",
				i ? ` at the "${i}" gate` : " at a gate",
				"; its own lanes stop at that gate, the later work is done in the branches, and each branch is signed off on its own."
			] }),
			r.map((e) => /* @__PURE__ */ p("button", {
				type: "button",
				className: "kt-chip-link",
				onClick: () => t(e.id),
				children: [
					"Branch ",
					e.label,
					" ›"
				]
			}, e.id)),
			n && r.length > 0 && /* @__PURE__ */ f("button", {
				type: "button",
				className: "kt-btn is-small",
				onClick: n,
				children: "Compare side by side"
			})
		]
	});
}
function _i({ api: e, rid: t, onClose: n, onPick: r, onChanged: a, refreshMs: c }) {
	let { data: l, err: u, reload: d } = si(e, t, c), m = X(), [h, g] = s(null), [_, y] = s(null), [b, x] = s(!1), [S, C] = s(null), w = o(null);
	i(() => w.current?.focus(), []), i(() => {
		let e = (e) => {
			e.key !== "Escape" || document.querySelector("[data-testid=\"kt-viewer\"]") || (e.preventDefault(), e.stopPropagation(), n());
		};
		return window.addEventListener("keydown", e, { capture: !0 }), () => window.removeEventListener("keydown", e, { capture: !0 });
	}, [n]);
	let T = l?.branches ?? [], E = async (t, n) => {
		x(!0), C(null);
		try {
			n === "approve" && t.gate ? await e.post(v.gate(t.id), {
				role: t.gate.role,
				decision: "approve",
				note: ""
			}) : await e.post(v.stop(t.id), {}), y(null), C({
				id: t.id,
				text: n === "approve" ? `Branch ${t.label} approved ${t.gate?.label ?? "the gate"} and carries on` : `Branch ${t.label} stopped`,
				bad: !1
			}), d(), a?.();
		} catch (e) {
			C({
				id: t.id,
				text: Q(e),
				bad: !0
			});
		} finally {
			x(!1);
		}
	}, O = (e) => {
		r?.(e), n();
	}, k = (e, t, n, r) => g({
		title: `Branch ${e.label} · ${t}`,
		at: r,
		items: n.map((t) => ({
			key: t.path,
			kind: "image",
			src: St(e.id, t),
			label: t.label,
			sub: `Written ${I(m - z(t))} · ${t.path}`
		}))
	}), A = T.filter((e) => e.delivery || e.signoff), j = A.filter((e) => e.delivery), M = (e) => {
		let t = j.map((e) => {
			let t = fi(e);
			return {
				key: e.id,
				kind: "video",
				src: St(e.id, t),
				poster: Jt(e.id, t),
				label: `Branch ${e.label} final film`,
				sub: `${e.delivery}${e.signoff ? ` · signed off by ${e.signoff.by}` : " · not signed off yet"}`
			};
		});
		g({
			title: "Delivery",
			items: t,
			at: Math.max(0, j.findIndex((t) => t.id === e.id))
		});
	};
	return /* @__PURE__ */ p("div", {
		className: "kt-sheet-back",
		role: "dialog",
		"aria-modal": "true",
		"aria-label": "Branch side-by-side comparison",
		"data-testid": "kt-compare",
		onMouseDown: (e) => e.target === e.currentTarget && n(),
		children: [/* @__PURE__ */ p("section", {
			className: "kt-card kt-sheet kt-compare",
			children: [
				/* @__PURE__ */ p("header", {
					className: "kt-card-head",
					children: [
						/* @__PURE__ */ f("h2", { children: "Branch side-by-side comparison" }),
						/* @__PURE__ */ f("span", {
							className: "kt-dim",
							children: l ? `${T.length} branches of "${l.parent.title}": each one's latest animatic or final film, contact sheets and gate` : "Reading branches…"
						}),
						/* @__PURE__ */ f("span", { className: "kt-grow" }),
						/* @__PURE__ */ f("button", {
							ref: w,
							type: "button",
							className: "kt-btn is-small",
							onClick: n,
							"aria-label": "Close branch comparison",
							children: "✕"
						})
					]
				}),
				u && !l && /* @__PURE__ */ p("p", {
					className: "kt-error",
					role: "alert",
					children: ["Branches could not be read: ", u]
				}),
				l && !T.length && /* @__PURE__ */ f("p", {
					className: "kt-dim",
					children: "This run has no branches."
				}),
				T.length > 0 && /* @__PURE__ */ f("div", {
					className: "kt-compare-cols",
					style: { gridTemplateColumns: `repeat(${Math.min(T.length, 4)}, minmax(260px, 1fr))` },
					children: T.map((e) => {
						let t = D(e.status), n = fi(e), i = pi(e), a = e.gate?.state === "pending" && e.gate.label === "Greenlight", o = _?.id === e.id ? _.what : null;
						return /* @__PURE__ */ p("section", {
							className: `kt-compare-col${e.gate ? " is-wait" : ""}`,
							"aria-label": `Branch ${e.label}`,
							"data-testid": "kt-compare-col",
							children: [
								/* @__PURE__ */ p("header", {
									className: "kt-compare-head",
									children: [/* @__PURE__ */ p("b", { children: ["Branch ", e.label] }), /* @__PURE__ */ f("span", {
										className: `kt-pill tone-${t.tone}${t.active ? " is-live" : ""}`,
										children: t.label
									})]
								}),
								/* @__PURE__ */ p("p", {
									className: "kt-dim kt-compare-meta",
									children: [
										"Option ",
										e.option,
										" · time ",
										P(e.wall_s),
										" · ",
										e.credits === null ? "credits not reported yet" : `${B(e.credits)} credits`
									]
								}),
								n ? /* @__PURE__ */ p("figure", {
									className: "kt-compare-cut",
									children: [/* @__PURE__ */ f("video", {
										className: "kt-compare-video",
										src: St(e.id, n),
										poster: Jt(e.id, n),
										controls: !0,
										playsInline: !0,
										preload: "metadata",
										"aria-label": `Play Branch ${e.label} ${Kt(n).toLowerCase()}`,
										"data-testid": "kt-compare-video"
									}), /* @__PURE__ */ p("figcaption", {
										className: "kt-dim",
										children: [
											Kt(n),
											" · ",
											/* @__PURE__ */ f("code", { children: n.path }),
											n.mtime ? ` · written ${I(m - z(n))}` : ""
										]
									})]
								}) : /* @__PURE__ */ f("div", {
									className: "kt-media-noimg kt-compare-novideo",
									children: "No animatic yet: it exists once the run reaches 2.7 Animatic"
								}),
								i.map((t) => /* @__PURE__ */ p("div", {
									className: "kt-compare-sheets",
									children: [/* @__PURE__ */ p("span", {
										className: "kt-dim",
										children: [
											t.title,
											" · ",
											t.items.length
										]
									}), /* @__PURE__ */ f("ul", { children: t.items.map((n, r) => /* @__PURE__ */ f("li", { children: /* @__PURE__ */ f("button", {
										type: "button",
										className: "kt-compare-thumb",
										onClick: () => k(e, t.title, t.items, r),
										"aria-label": `View large: Branch ${e.label} ${n.label}`,
										title: n.path,
										children: /* @__PURE__ */ f("img", {
											src: St(e.id, n),
											alt: "",
											loading: "lazy",
											decoding: "async"
										})
									}) }, n.path)) })]
								}, t.key)),
								!i.length && /* @__PURE__ */ f("p", {
									className: "kt-dim kt-compare-nosheet",
									children: "No 2.7 / 3.7 contact sheets yet"
								}),
								/* @__PURE__ */ f("p", {
									className: `kt-compare-gate${e.gate ? " is-wait" : ""}`,
									"data-testid": "kt-compare-gate",
									children: li(e)
								}),
								/* @__PURE__ */ p("div", {
									className: "kt-compare-actions",
									children: [
										a && /* @__PURE__ */ p("button", {
											type: "button",
											className: "kt-btn is-primary is-solid",
											onClick: () => y({
												id: e.id,
												what: "approve"
											}),
											disabled: b,
											children: [
												"Approve ",
												e.gate.label,
												", continue"
											]
										}),
										e.gate?.state === "pending" && !a && r && /* @__PURE__ */ p("button", {
											type: "button",
											className: "kt-btn is-primary",
											onClick: () => O(e.id),
											children: [
												"Approve ",
												e.gate.label,
												" on the branch's board"
											]
										}),
										N(e.status) && /* @__PURE__ */ f("button", {
											type: "button",
											className: "kt-btn is-danger",
											onClick: () => y({
												id: e.id,
												what: "stop"
											}),
											disabled: b,
											children: "Stop this one"
										}),
										r && /* @__PURE__ */ f("button", {
											type: "button",
											className: "kt-btn is-small",
											onClick: () => O(e.id),
											children: "See this branch's board ›"
										})
									]
								}),
								o && /* @__PURE__ */ p("div", {
									className: "kt-confirm kt-compare-confirm",
									role: "alertdialog",
									"aria-label": o === "approve" ? `Approve Branch ${e.label}` : `Stop Branch ${e.label}`,
									children: [/* @__PURE__ */ f("span", { children: o === "approve" ? `Approve the ${e.gate?.label ?? ""} gate of Branch ${e.label}? After approval this branch carries on and stops at the next gate to wait for you.` : `Stop Branch ${e.label}? Running agents will stop and nodes that have not started will not be sent out; its record and files are kept.` }), /* @__PURE__ */ p("span", {
										className: "kt-confirm-actions",
										children: [/* @__PURE__ */ f("button", {
											type: "button",
											className: `kt-btn is-solid ${o === "approve" ? "is-primary" : "is-danger"}`,
											onClick: () => void E(e, o),
											disabled: b,
											children: b ? "Submitting…" : o === "approve" ? "Confirm approval" : "Confirm stop"
										}), /* @__PURE__ */ f("button", {
											type: "button",
											className: "kt-btn",
											onClick: () => y(null),
											children: "Cancel"
										})]
									})]
								}),
								S?.id === e.id && /* @__PURE__ */ f("p", {
									className: S.bad ? "kt-error" : "kt-dim",
									role: S.bad ? "alert" : "status",
									children: S.text
								})
							]
						}, e.id);
					})
				}),
				l && T.length > 0 && /* @__PURE__ */ p("section", {
					className: "kt-compare-deliver",
					"aria-label": "Delivery",
					"data-testid": "kt-compare-delivery",
					children: [/* @__PURE__ */ f("h3", { children: "Delivery" }), A.length ? /* @__PURE__ */ f("ul", { children: A.map((e) => /* @__PURE__ */ p("li", { children: [
						/* @__PURE__ */ p("b", { children: ["Branch ", e.label] }),
						e.signoff ? /* @__PURE__ */ p("span", {
							className: "kt-ok",
							children: [e.signoff.by, " signed off"]
						}) : /* @__PURE__ */ f("span", {
							className: "kt-dim",
							children: "Not signed off yet"
						}),
						e.delivery ? /* @__PURE__ */ f("code", { children: e.delivery }) : /* @__PURE__ */ f("span", {
							className: "kt-dim",
							children: "No film file"
						}),
						e.delivery && /* @__PURE__ */ f("button", {
							type: "button",
							className: "kt-btn is-small",
							onClick: () => M(e),
							"aria-label": `Play Branch ${e.label} final film`,
							children: "▶ Play"
						})
					] }, e.id)) }) : /* @__PURE__ */ f("p", {
						className: "kt-dim",
						children: "No branch has a final film yet. Once a branch past the Greenlight gate finishes the edit, its film is listed here; signed-off ones are listed here too."
					})]
				})
			]
		}), h && /* @__PURE__ */ f(Ut, {
			title: h.title,
			items: h.items,
			at: Math.min(h.at, h.items.length - 1),
			onAt: (e) => g({
				...h,
				at: e
			}),
			onClose: () => g(null)
		})]
	});
}
//#endregion
//#region src/board/Library.tsx
var vi = [
	{
		key: "assets",
		label: "Assets",
		hint: "The asset register (assets/manifest.json): tick, then accept or send back; the decision is written back to the register by the repository's tools/assets.py"
	},
	{
		key: "components",
		label: "Components",
		hint: "The HyperFrames component library (kit/hf): stills taken from the component sample; click to see the recipe card"
	},
	{
		key: "forms",
		label: "Forms",
		hint: "Whether each form can be made now: samples, recipe cards, components, parts needed (tools/capabilities.py)"
	},
	{
		key: "prefs",
		label: "Preferences",
		hint: "Requests you made on earlier films, kept as cards by purpose and style and followed automatically next time; new ones are added only when you tick feedback at the Watch the film gate (knowledge/preferences/)"
	},
	{
		key: "stats",
		label: "Statistics",
		hint: "The minutes and credits each node actually took in the runs so far (tools/runstats.py)"
	}
], yi = {
	draft: "To review",
	accepted: "Accepted",
	deprecated: "Deprecated"
}, bi = {
	character: "Character",
	background: "Background",
	logo: "Logo",
	icon: "Icon",
	music: "Music",
	sfx: "Sound effect"
}, xi = (e) => yi[e] ?? e, Si = (e) => bi[e] ?? e, Ci = "video-builder-team:signer";
function wi({ text: t }) {
	return /* @__PURE__ */ f(d, { children: t.split("`").map((t, n) => n % 2 ? /* @__PURE__ */ f("code", { children: t }, n) : t ? /* @__PURE__ */ f(e, { children: t }, n) : null) });
}
function Ti({ api: e, onClose: t, initial: n = "assets" }) {
	let [r, a] = s(n), [c, l] = s(() => /* @__PURE__ */ new Set([n])), u = o(null);
	i(() => u.current?.focus(), []), i(() => {
		let e = (e) => {
			e.key !== "Escape" || document.querySelector("[data-testid=\"kt-viewer\"]") || (e.preventDefault(), e.stopPropagation(), t());
		};
		return window.addEventListener("keydown", e, { capture: !0 }), () => window.removeEventListener("keydown", e, { capture: !0 });
	}, [t]);
	let d = (e) => {
		a(e), l((t) => t.has(e) ? t : /* @__PURE__ */ new Set([...t, e]));
	}, m = vi.find((e) => e.key === r);
	return /* @__PURE__ */ f("div", {
		className: "kt-sheet-back",
		role: "dialog",
		"aria-modal": "true",
		"aria-label": "Asset library",
		"data-testid": "kt-library",
		onMouseDown: (e) => e.target === e.currentTarget && t(),
		children: /* @__PURE__ */ p("section", {
			className: "kt-card kt-sheet kt-library",
			children: [
				/* @__PURE__ */ p("header", {
					className: "kt-card-head",
					children: [
						/* @__PURE__ */ f("h2", { children: "Asset library" }),
						/* @__PURE__ */ f("div", {
							className: "kt-seg kt-lib-seg",
							role: "group",
							"aria-label": "Which part",
							children: vi.map((e) => /* @__PURE__ */ f("button", {
								type: "button",
								className: "kt-btn is-small",
								"aria-pressed": e.key === r,
								onClick: () => d(e.key),
								children: e.label
							}, e.key))
						}),
						/* @__PURE__ */ f("span", {
							className: "kt-dim",
							children: m.hint
						}),
						/* @__PURE__ */ f("span", { className: "kt-grow" }),
						/* @__PURE__ */ f("button", {
							ref: u,
							type: "button",
							className: "kt-btn is-small",
							onClick: t,
							"aria-label": "Close asset library",
							children: "✕"
						})
					]
				}),
				c.has("assets") && /* @__PURE__ */ f("div", {
					hidden: r !== "assets",
					"data-testid": "kt-lib-assets",
					children: /* @__PURE__ */ f(Oi, { api: e })
				}),
				c.has("components") && /* @__PURE__ */ f("div", {
					hidden: r !== "components",
					"data-testid": "kt-lib-components",
					children: /* @__PURE__ */ f(Ai, { api: e })
				}),
				c.has("forms") && /* @__PURE__ */ f("div", {
					hidden: r !== "forms",
					"data-testid": "kt-lib-forms",
					children: /* @__PURE__ */ f(Pi, { api: e })
				}),
				c.has("prefs") && /* @__PURE__ */ f("div", {
					hidden: r !== "prefs",
					"data-testid": "kt-lib-prefs",
					children: /* @__PURE__ */ f(Li, { api: e })
				}),
				c.has("stats") && /* @__PURE__ */ f("div", {
					hidden: r !== "stats",
					"data-testid": "kt-lib-stats",
					children: /* @__PURE__ */ f(Ri, { api: e })
				})
			]
		})
	});
}
function Ei(e, t) {
	let [n, r] = s(null), [a, o] = s("");
	return i(() => {
		let n = !0;
		return e.get(t).then((e) => n && r(e)).catch((e) => n && o(Q(e))), () => {
			n = !1;
		};
	}, [e, t]), {
		data: n,
		err: a
	};
}
var Di = {
	type: "",
	status: "",
	world: "",
	q: ""
};
function Oi({ api: e }) {
	let [t, n] = s(Di), [r, c] = s(""), [l, u] = s(null), [d, m] = s([]), [h, g] = s(""), [_, y] = s(!0), [b, x] = s(0), [S, C] = s(() => /* @__PURE__ */ new Set()), [w, T] = s(() => typeof localStorage < "u" && localStorage.getItem(Ci) || ""), [E, D] = s(""), [O, k] = s(!1), [A, j] = s(null), [M, N] = s(null), P = o(null), F = o(null);
	i(() => {
		let e = setTimeout(() => n((e) => e.q === r.trim() ? e : {
			...e,
			q: r.trim()
		}), 300);
		return () => clearTimeout(e);
	}, [r]), i(() => C(/* @__PURE__ */ new Set()), [t]), i(() => {
		let n = !0;
		return y(!0), e.get(v.libAssets({
			...t,
			limit: 60
		})).then((e) => {
			n && (u(e), m(e.items), g(""));
		}).catch((e) => n && g(Q(e))).finally(() => n && y(!1)), () => {
			n = !1;
		};
	}, [
		e,
		t,
		b
	]);
	let I = async () => {
		y(!0);
		try {
			let n = await e.get(v.libAssets({
				...t,
				offset: d.length,
				limit: 60
			}));
			u(n), m((e) => [...e, ...n.items.filter((t) => !e.some((e) => e.id === t.id))]);
		} catch (e) {
			g(Q(e));
		} finally {
			y(!1);
		}
	}, L = (e) => C((t) => {
		let n = new Set(t);
		return n.has(e) ? n.delete(e) : n.add(e), n;
	}), R = async (t) => {
		if (j(null), S.size) {
			if (!w.trim()) {
				j({
					text: "Fill in who accepted it: who made this decision",
					bad: !0
				}), F.current?.focus();
				return;
			}
			if (t !== "accept" && !E.trim()) {
				j({
					text: "Sending back needs a reason: say in the note what is wrong",
					bad: !0
				}), P.current?.focus();
				return;
			}
			k(!0);
			try {
				let n = d.filter((e) => S.has(e.id)).map((e) => e.id), r = await e.post(v.libReview(), {
					ids: n,
					decision: t,
					note: E.trim(),
					by: w.trim()
				});
				try {
					localStorage.setItem(Ci, w.trim());
				} catch {}
				let i = new Map((r.items ?? []).map((e) => [e.id, e]));
				m((e) => e.map((e) => i.get(e.id) ?? e)), C(/* @__PURE__ */ new Set()), D(""), j({
					text: `${t === "accept" ? "Accepted" : "Sent back"} ${n.length}, registered as "${xi(r.status)}"${r.output ? `: ${r.output}` : ""}`,
					bad: !1
				}), x((e) => e + 1);
			} catch (e) {
				j({
					text: Q(e),
					bad: !0
				});
			} finally {
				k(!1);
			}
		}
	}, z = a(() => {
		let e = Object.keys(l?.counts ?? {});
		return t.type && !e.includes(t.type) ? [...e, t.type] : e;
	}, [l?.counts, t.type]), B = d.filter((e) => e.kind === "image" && e.has_file), ee = (e, t) => n((n) => ({
		...n,
		[e]: t
	}));
	return h && !l ? /* @__PURE__ */ p("p", {
		className: "kt-error",
		role: "alert",
		children: ["The asset library could not be read: ", h]
	}) : /* @__PURE__ */ p("div", {
		className: "kt-lib-assets",
		children: [
			l && /* @__PURE__ */ f("ul", {
				className: "kt-lib-counts",
				"aria-label": "Counts by type",
				children: Object.entries(l.counts).map(([e, n]) => {
					let r = Object.values(n).reduce((e, t) => e + t, 0);
					return /* @__PURE__ */ f("li", { children: /* @__PURE__ */ p("button", {
						type: "button",
						className: "kt-lib-count",
						"aria-pressed": t.type === e,
						onClick: () => ee("type", t.type === e ? "" : e),
						title: `Show only ${Si(e)}`,
						children: [/* @__PURE__ */ p("b", { children: [
							Si(e),
							" ",
							r
						] }), /* @__PURE__ */ f("span", {
							className: "kt-dim",
							children: Object.entries(n).map(([e, t]) => `${xi(e)} ${t}`).join(" · ")
						})]
					}) }, e);
				})
			}),
			/* @__PURE__ */ p("div", {
				className: "kt-lib-filters",
				children: [
					/* @__PURE__ */ p("select", {
						className: "kt-select",
						"aria-label": "Type",
						value: t.type,
						onChange: (e) => ee("type", e.target.value),
						children: [/* @__PURE__ */ f("option", {
							value: "",
							children: "All types"
						}), z.map((e) => /* @__PURE__ */ p("option", {
							value: e,
							children: [Si(e), Si(e).toLowerCase() === e.toLowerCase() ? "" : ` (${e})`]
						}, e))]
					}),
					/* @__PURE__ */ p("select", {
						className: "kt-select",
						"aria-label": "Status",
						value: t.status,
						onChange: (e) => ee("status", e.target.value),
						children: [/* @__PURE__ */ f("option", {
							value: "",
							children: "All statuses"
						}), (l?.statuses ?? Object.keys(yi)).map((e) => /* @__PURE__ */ f("option", {
							value: e,
							children: xi(e)
						}, e))]
					}),
					/* @__PURE__ */ p("select", {
						className: "kt-select",
						"aria-label": "World",
						value: t.world,
						onChange: (e) => ee("world", e.target.value),
						children: [/* @__PURE__ */ f("option", {
							value: "",
							children: "All worlds"
						}), Object.entries(l?.worlds ?? {}).map(([e, t]) => /* @__PURE__ */ p("option", {
							value: e,
							children: [
								e,
								" (",
								t,
								")"
							]
						}, e))]
					}),
					/* @__PURE__ */ f("input", {
						className: "kt-lib-search",
						type: "search",
						"aria-label": "Search assets",
						placeholder: "Search ID, source, tag, concept",
						value: r,
						onChange: (e) => c(e.target.value)
					}),
					/* @__PURE__ */ p("span", {
						className: "kt-dim",
						role: "status",
						children: [
							l ? `${l.total} ${l.total === 1 ? "asset" : "assets"}${l.total > d.length ? `, showing ${d.length}` : ""}` : "",
							_ ? " (loading…)" : "",
							l?.updated ? ` · register updated ${l.updated}` : ""
						]
					})
				]
			}),
			/* @__PURE__ */ p("div", {
				className: "kt-lib-batch",
				role: "group",
				"aria-label": "Batch review",
				children: [
					/* @__PURE__ */ p("b", { children: [S.size, " selected"] }),
					/* @__PURE__ */ f("button", {
						type: "button",
						className: "kt-btn is-small",
						onClick: () => C(new Set(d.map((e) => e.id))),
						disabled: !d.length,
						children: "Select this page"
					}),
					S.size > 0 && /* @__PURE__ */ f("button", {
						type: "button",
						className: "kt-btn is-small",
						onClick: () => C(/* @__PURE__ */ new Set()),
						children: "Clear"
					}),
					/* @__PURE__ */ f("input", {
						ref: F,
						className: "kt-lib-by",
						"aria-label": "Accepted by",
						placeholder: "Accepted by",
						value: w,
						maxLength: 60,
						onChange: (e) => T(e.target.value)
					}),
					/* @__PURE__ */ f("input", {
						ref: P,
						className: "kt-lib-note",
						"aria-label": "Note",
						placeholder: "Note (required when sending back: say what is wrong)",
						value: E,
						maxLength: 2e3,
						onChange: (e) => D(e.target.value)
					}),
					/* @__PURE__ */ f("button", {
						type: "button",
						className: "kt-btn is-primary",
						onClick: () => void R("accept"),
						disabled: !S.size || O,
						children: O ? "Submitting…" : "Accept"
					}),
					/* @__PURE__ */ f("button", {
						type: "button",
						className: "kt-btn is-danger",
						onClick: () => void R("reject"),
						disabled: !S.size || O,
						children: "Send back"
					})
				]
			}),
			A && /* @__PURE__ */ f("p", {
				className: A.bad ? "kt-error" : "kt-dim kt-lib-said",
				role: A.bad ? "alert" : "status",
				children: A.text
			}),
			l && !d.length && /* @__PURE__ */ f("p", {
				className: "kt-dim",
				children: "No assets match these filters."
			}),
			/* @__PURE__ */ f("ul", {
				className: "kt-assets",
				"aria-label": "Assets",
				children: d.map((e) => /* @__PURE__ */ f(ki, {
					a: e,
					on: S.has(e.id),
					onToggle: () => L(e.id),
					onOpen: e.kind === "image" && e.has_file ? () => N(B.indexOf(e)) : void 0
				}, e.id))
			}),
			l && l.total > d.length && /* @__PURE__ */ p("button", {
				type: "button",
				className: "kt-btn kt-lib-more",
				onClick: () => void I(),
				disabled: _,
				children: [
					"Show ",
					Math.min(60, l.total - d.length),
					" more (",
					l.total - d.length,
					" left)"
				]
			}),
			M !== null && B[M] && /* @__PURE__ */ f(Ut, {
				title: "Assets",
				items: B.map((e) => ({
					key: e.id,
					kind: "image",
					src: v.libFile(e.id),
					label: e.id,
					sub: [
						Si(e.type),
						e.worlds.join(", "),
						e.license,
						xi(e.status)
					].filter(Boolean).join(" · ")
				})),
				at: M,
				onAt: N,
				onClose: () => N(null)
			})
		]
	});
}
function ki({ a: e, on: t, onToggle: n, onOpen: r }) {
	let i = e.kind === "image" && e.has_file ? e.thumb ? v.libThumb(e.id) : v.libFile(e.id) : null, a = e.kind === "audio" && e.thumb ? v.libThumb(e.id) : null, o = e.checks?.failed ?? [];
	return /* @__PURE__ */ p("li", {
		className: `kt-asset${t ? " is-picked" : ""}`,
		"data-testid": "kt-asset",
		"data-id": e.id,
		children: [
			/* @__PURE__ */ p("span", {
				className: "kt-asset-img",
				children: [
					i && r ? /* @__PURE__ */ f("button", {
						type: "button",
						className: "kt-asset-open",
						onClick: r,
						"aria-label": `View large: ${e.id}`,
						children: /* @__PURE__ */ f("img", {
							src: i,
							alt: "",
							loading: "lazy",
							decoding: "async"
						})
					}) : a ? /* @__PURE__ */ f("img", {
						className: "is-wave",
						src: a,
						alt: `Waveform of ${e.id}`,
						loading: "lazy",
						decoding: "async"
					}) : /* @__PURE__ */ f("span", {
						className: "kt-media-noimg",
						children: e.has_file ? `${e.ext || e.kind}, no thumbnail` : "The registered file is not on this Mac"
					}),
					/* @__PURE__ */ f("span", {
						className: `kt-asset-status is-${e.status}`,
						children: xi(e.status)
					}),
					/* @__PURE__ */ f("label", {
						className: "kt-asset-pick",
						title: "Tick to accept or send back together",
						children: /* @__PURE__ */ f("input", {
							type: "checkbox",
							checked: t,
							onChange: n,
							"aria-label": `Select ${e.id}`
						})
					})
				]
			}),
			e.kind === "audio" && e.has_file && /* @__PURE__ */ f("audio", {
				className: "kt-asset-audio",
				controls: !0,
				preload: "none",
				src: v.libFile(e.id),
				"aria-label": `Play ${e.id}`,
				"data-testid": "kt-asset-audio"
			}),
			/* @__PURE__ */ f("code", {
				className: "kt-asset-id",
				title: e.id,
				children: e.id
			}),
			/* @__PURE__ */ p("span", {
				className: "kt-sample-tags",
				children: [
					/* @__PURE__ */ f("span", {
						className: "kt-tag",
						children: Si(e.type)
					}),
					e.worlds.map((e) => /* @__PURE__ */ f("span", {
						className: "kt-tag",
						children: e
					}, e)),
					e.license && /* @__PURE__ */ f("span", {
						className: "kt-tag",
						title: [e.attribution, e.license_url].filter(Boolean).join(" · ") || void 0,
						children: e.license
					})
				]
			}),
			e.checks && /* @__PURE__ */ f("span", {
				className: `kt-asset-check${e.checks.ok ? " is-ok" : " is-bad"}`,
				title: o.map((e) => `${e.key}: ${e.msg}`).join("\n") || void 0,
				children: e.checks.ok ? `Automatic checks: all ${e.checks.n} passed` : `Automatic checks: ${o.length}/${e.checks.n} failed: ${o.map((e) => e.msg || e.key).join("; ")}`
			}),
			e.review && /* @__PURE__ */ p("span", {
				className: "kt-dim kt-asset-review",
				children: [
					e.review.by ?? "Someone",
					e.review.at ? ` (${e.review.at})` : "",
					e.review.note ? `: ${e.review.note}` : ""
				]
			}),
			e.note && /* @__PURE__ */ f("span", {
				className: "kt-sample-line",
				title: e.note,
				children: e.note
			})
		]
	});
}
function Ai({ api: e }) {
	let { data: t, err: n } = Ei(e, v.libComponents()), [r, i] = s(null);
	if (n) return /* @__PURE__ */ p("p", {
		className: "kt-error",
		role: "alert",
		children: ["The component library could not be read: ", n]
	});
	if (!t) return /* @__PURE__ */ f("p", {
		className: "kt-dim",
		children: "Reading the component library…"
	});
	let a = r ? t.find((e) => e.name === r) : void 0;
	return a ? /* @__PURE__ */ f(ji, {
		api: e,
		c: a,
		onBack: () => i(null)
	}) : /* @__PURE__ */ p(d, { children: [/* @__PURE__ */ p("p", {
		className: "kt-dim",
		children: [
			t.length,
			" ",
			t.length === 1 ? "component" : "components",
			" · ",
			t.filter((e) => e.card).length,
			" recipe ",
			t.filter((e) => e.card).length === 1 ? "card" : "cards",
			" · stills taken from the component sample vdlc-hf-kit-demo"
		]
	}), /* @__PURE__ */ f("ul", {
		className: "kt-comps",
		"aria-label": "Components",
		children: t.map((e) => /* @__PURE__ */ f("li", { children: /* @__PURE__ */ p("button", {
			type: "button",
			className: "kt-comp",
			onClick: () => i(e.name),
			"aria-label": `Component ${e.name}${e.card ? ": view recipe card" : ": no recipe card"}`,
			"data-testid": "kt-comp",
			children: [
				/* @__PURE__ */ p("span", {
					className: "kt-preview-img",
					children: [e.preview ? /* @__PURE__ */ f("img", {
						src: v.libPreview(e.name),
						alt: "",
						loading: "lazy",
						decoding: "async"
					}) : /* @__PURE__ */ f("span", {
						className: "kt-media-noimg",
						children: "Not in the component sample"
					}), e.preview_at !== null && /* @__PURE__ */ p("span", {
						className: "kt-preview-count",
						children: [e.preview_at.toFixed(1), " s"]
					})]
				}),
				/* @__PURE__ */ f("b", {
					className: "kt-comp-name kt-mono",
					children: e.name
				}),
				/* @__PURE__ */ f("span", {
					className: "kt-comp-what",
					children: /* @__PURE__ */ f(wi, { text: e.what })
				}),
				/* @__PURE__ */ p("span", {
					className: "kt-comp-row",
					children: [
						/* @__PURE__ */ f("span", {
							className: "kt-dim",
							children: "Parameters"
						}),
						" ",
						/* @__PURE__ */ f(wi, { text: e.params })
					]
				}),
				/* @__PURE__ */ p("span", {
					className: "kt-comp-row",
					children: [
						/* @__PURE__ */ f("span", {
							className: "kt-dim",
							children: "Forms"
						}),
						" ",
						/* @__PURE__ */ f(wi, { text: e.forms })
					]
				})
			]
		}) }, e.name))
	})] });
}
function ji({ api: e, c: t, onBack: n }) {
	let [r, a] = s(null), [o, c] = s("");
	return i(() => {
		if (!t.card) return;
		let n = !0;
		return e.get(v.libCard(t.name)).then((e) => n && a(e)).catch((e) => n && c(Q(e))), () => {
			n = !1;
		};
	}, [
		e,
		t.name,
		t.card
	]), /* @__PURE__ */ p("article", {
		className: "kt-comp-card",
		"aria-label": `Recipe card of component ${t.name}`,
		"data-testid": "kt-comp-card",
		children: [
			/* @__PURE__ */ p("div", {
				className: "kt-comp-card-bar",
				children: [
					/* @__PURE__ */ f("button", {
						type: "button",
						className: "kt-btn is-small",
						onClick: n,
						children: "‹ All components"
					}),
					/* @__PURE__ */ f("b", { children: r?.title || t.name }),
					t.card && /* @__PURE__ */ f("code", {
						className: "kt-dim",
						children: t.card
					})
				]
			}),
			/* @__PURE__ */ p("div", {
				className: "kt-comp-card-top",
				children: [t.preview && /* @__PURE__ */ f("img", {
					className: "kt-comp-card-img",
					src: v.libPreview(t.name),
					alt: `${t.name} in the component sample`
				}), /* @__PURE__ */ p("dl", {
					className: "kt-comp-facts",
					children: [
						/* @__PURE__ */ f("dt", { children: "What it does" }),
						/* @__PURE__ */ f("dd", { children: /* @__PURE__ */ f(wi, { text: t.what }) }),
						/* @__PURE__ */ f("dt", { children: "Parameters" }),
						/* @__PURE__ */ f("dd", { children: /* @__PURE__ */ f(wi, { text: t.params }) }),
						/* @__PURE__ */ f("dt", { children: "Forms" }),
						/* @__PURE__ */ f("dd", { children: /* @__PURE__ */ f(wi, { text: t.forms }) }),
						/* @__PURE__ */ f("dt", { children: "Source" }),
						/* @__PURE__ */ f("dd", { children: /* @__PURE__ */ f(wi, { text: t.source }) }),
						/* @__PURE__ */ f("dt", { children: "Sample" }),
						/* @__PURE__ */ p("dd", { children: [/* @__PURE__ */ f(wi, { text: t.sample }), t.preview_at !== null && /* @__PURE__ */ p("span", {
							className: "kt-dim",
							children: [
								"(still at ",
								t.preview_at.toFixed(2),
								" s",
								t.preview_scene ? `, ${t.preview_scene}` : "",
								")"
							]
						})] })
					]
				})]
			}),
			t.card ? r ? /* @__PURE__ */ f("div", {
				className: "kt-md msg-content kt-comp-md",
				children: /* @__PURE__ */ f(m, { content: r.text })
			}) : o ? /* @__PURE__ */ p("p", {
				className: "kt-error",
				role: "alert",
				children: ["The recipe card could not be read: ", o]
			}) : /* @__PURE__ */ f("p", {
				className: "kt-dim",
				children: "Reading the recipe card…"
			}) : /* @__PURE__ */ f("p", {
				className: "kt-dim",
				children: "This component has no recipe card yet."
			})
		]
	});
}
var Mi = {
	Verified: "ok",
	"Can do": "info",
	"Needs parts": "warn"
}, Ni = (e, t) => e.missing.includes(t.need) || t.state === "none";
function Pi({ api: e }) {
	let { data: t, err: n } = Ei(e, v.libForms());
	if (n) return /* @__PURE__ */ p("p", {
		className: "kt-error",
		role: "alert",
		children: ["The forms inventory could not be run: ", n]
	});
	if (!t) return /* @__PURE__ */ f("p", {
		className: "kt-dim",
		children: "Taking inventory (tools/capabilities.py)…"
	});
	let r = (e) => t.rows.filter((t) => t.level === e).length;
	return /* @__PURE__ */ p(d, { children: [/* @__PURE__ */ p("p", {
		className: "kt-dim",
		"data-testid": "kt-forms-summary",
		children: [
			t.rows.length,
			" ",
			t.rows.length === 1 ? "form" : "forms",
			": Verified ",
			r("Verified"),
			" · Can do ",
			r("Can do"),
			" · Needs parts ",
			r("Needs parts"),
			t.at ? ` · inventory taken ${t.at}` : "",
			t.generic_components?.length ? ` · generic components ${t.generic_components.join(", ")}` : ""
		]
	}), /* @__PURE__ */ f("div", {
		className: "kt-lib-tablewrap",
		children: /* @__PURE__ */ p("table", {
			className: "kt-lib-table kt-forms",
			"aria-label": "Forms",
			children: [/* @__PURE__ */ f("thead", { children: /* @__PURE__ */ p("tr", { children: [
				/* @__PURE__ */ f("th", { children: "Form" }),
				/* @__PURE__ */ f("th", { children: "Readiness" }),
				/* @__PURE__ */ f("th", { children: "Samples" }),
				/* @__PURE__ */ f("th", { children: "Recipe cards" }),
				/* @__PURE__ */ f("th", { children: "Components" }),
				/* @__PURE__ */ f("th", { children: "Parts needed" })
			] }) }), /* @__PURE__ */ f("tbody", { children: t.rows.map((e) => /* @__PURE__ */ p("tr", {
				"data-testid": "kt-form-row",
				"data-form": e.form,
				children: [
					/* @__PURE__ */ p("td", { children: [
						/* @__PURE__ */ f("b", { children: e.name }),
						/* @__PURE__ */ f("br", {}),
						/* @__PURE__ */ f("code", {
							className: "kt-dim",
							children: e.form
						}),
						" ",
						e.group && /* @__PURE__ */ p("span", {
							className: "kt-tag",
							children: ["Group ", e.group]
						})
					] }),
					/* @__PURE__ */ p("td", { children: [/* @__PURE__ */ f("span", {
						className: `kt-pill tone-${Mi[e.level] ?? "idle"}`,
						children: e.level
					}), e.status && e.status !== e.level && /* @__PURE__ */ f("div", {
						className: "kt-dim kt-forms-status",
						children: /* @__PURE__ */ f(wi, { text: e.status })
					})] }),
					/* @__PURE__ */ f("td", {
						className: "kt-forms-samples",
						children: e.samples ? /* @__PURE__ */ f(wi, { text: e.samples }) : /* @__PURE__ */ f("span", {
							className: "kt-dim",
							children: "None"
						})
					}),
					/* @__PURE__ */ f("td", {
						className: "kt-num",
						children: e.cards
					}),
					/* @__PURE__ */ p("td", {
						title: e.components.join(", ") || void 0,
						children: [/* @__PURE__ */ f("span", {
							className: "kt-num",
							children: e.components.length
						}), e.components.length > 0 && /* @__PURE__ */ p("span", {
							className: "kt-dim kt-forms-comps",
							children: [" ", e.components.join(", ")]
						})]
					}),
					/* @__PURE__ */ f("td", { children: /* @__PURE__ */ f("ul", {
						className: "kt-needs",
						children: e.needs.map((t) => /* @__PURE__ */ p("li", {
							className: `kt-need${Ni(e, t) ? " is-missing" : t.state === "have" ? " is-ok" : ""}`,
							title: t.source || void 0,
							children: [
								t.name,
								": ",
								t.state
							]
						}, t.need))
					}) })
				]
			}, e.form)) })]
		})
	})] });
}
function Fi(e) {
	return e == null || !Number.isFinite(e) ? "—" : e < 1 ? `${Math.max(1, Math.round(e * 60))} s` : `${e < 10 ? e.toFixed(1) : Math.round(e)} min`;
}
var Ii = (e) => e == null || !Number.isFinite(e) ? "—" : `${Math.round(e * 100)}%`;
function Li({ api: e }) {
	let { data: t, err: n } = Ei(e, v.libPrefs());
	if (n) return /* @__PURE__ */ p("p", {
		className: "kt-error",
		role: "alert",
		children: ["The preference library could not be read: ", n]
	});
	if (!t) return /* @__PURE__ */ f("p", {
		className: "kt-dim",
		children: "Reading the preference library (tools/prefs.py)…"
	});
	let r = (e) => e === "global.md" ? "All" : e === "unsorted.md" ? "Unsorted (not used automatically; sort it first, then move it)" : e.startsWith("purpose-") ? `Purpose: ${t.purposes[e.slice(8, -3)] ?? e.slice(8, -3)}` : e.startsWith("style-") ? `Style: ${e.slice(6, -3)}` : e;
	return /* @__PURE__ */ p(d, { children: [/* @__PURE__ */ p("p", {
		className: "kt-dim",
		children: [
			t.cards.length,
			" in all. A \"Trial\" card that was used in two finished runs without being overturned becomes \"Stable\". To change or delete one: open the matching file in ",
			/* @__PURE__ */ p("code", { children: [t.dir, "/"] }),
			" and edit it, or delete the whole card."
		]
	}), /* @__PURE__ */ f("div", {
		className: "kt-lib-tablewrap",
		children: /* @__PURE__ */ p("table", {
			className: "kt-lib-table",
			"aria-label": "Preferences",
			children: [/* @__PURE__ */ f("thead", { children: /* @__PURE__ */ p("tr", { children: [
				/* @__PURE__ */ f("th", { children: "ID" }),
				/* @__PURE__ */ f("th", { children: "Status" }),
				/* @__PURE__ */ f("th", { children: "Request" }),
				/* @__PURE__ */ f("th", { children: "Applies to" }),
				/* @__PURE__ */ f("th", { children: "Source" }),
				/* @__PURE__ */ f("th", { children: "Confirmed" })
			] }) }), /* @__PURE__ */ f("tbody", { children: t.cards.map((e) => /* @__PURE__ */ p("tr", { children: [
				/* @__PURE__ */ f("td", { children: e.id }),
				/* @__PURE__ */ f("td", { children: e.status }),
				/* @__PURE__ */ f("td", { children: e.text || e.title }),
				/* @__PURE__ */ f("td", { children: r(e.file) }),
				/* @__PURE__ */ f("td", {
					className: "kt-dim",
					children: e.source
				}),
				/* @__PURE__ */ p("td", { children: [
					e.confirmed,
					" ",
					e.confirmed === 1 ? "time" : "times"
				] })
			] }, e.id)) })]
		})
	})] });
}
function Ri({ api: e }) {
	let { data: t, err: n } = Ei(e, v.libStats());
	if (n) return /* @__PURE__ */ p("p", {
		className: "kt-error",
		role: "alert",
		children: ["The run statistics could not be run: ", n]
	});
	if (!t) return /* @__PURE__ */ f("p", {
		className: "kt-dim",
		children: "Calculating (tools/runstats.py)…"
	});
	let r = [...Object.keys(t.versions)].sort((e, n) => Number(n === t.latest) - Number(e === t.latest) || n.localeCompare(e));
	if (!r.length) return /* @__PURE__ */ f("p", {
		className: "kt-dim",
		children: "No finished runs to calculate from yet."
	});
	let [i, ...a] = r;
	return /* @__PURE__ */ p(d, { children: [
		/* @__PURE__ */ p("p", {
			className: "kt-dim",
			children: [
				"Basis: all rounds of a node in one run are added up; time excludes queueing and waiting for approval; the median is taken. Calculated ",
				t.generated_at,
				"."
			]
		}),
		/* @__PURE__ */ f(zi, {
			v: t.versions[i],
			id: i
		}),
		a.map((e) => /* @__PURE__ */ p("details", {
			className: "kt-stats-ref",
			children: [/* @__PURE__ */ p("summary", { children: [t.versions[e].label, " (reference: the nodes differ, so counted separately)"] }), /* @__PURE__ */ f(zi, {
				v: t.versions[e],
				id: e
			})]
		}, e))
	] });
}
function zi({ v: e, id: t }) {
	let n = e.summary ?? {};
	return /* @__PURE__ */ p("section", {
		className: "kt-stats",
		"aria-label": `${e.label} each node`,
		"data-testid": `kt-stats-${t}`,
		children: [/* @__PURE__ */ p("p", {
			className: "kt-stats-sum",
			children: [
				/* @__PURE__ */ f("b", { children: e.label }),
				" · ",
				e.runs,
				" ",
				e.runs === 1 ? "run" : "runs",
				n.g0_wall_min ? ` · to the Kickoff gate ${Fi(n.g0_wall_min.median)}, ${B(n.g0_credits?.median)} credits` : "",
				n.wall_min ? ` · whole run ${Fi(n.wall_min.median)} (team working ${Fi(n.team_min?.median)}), ${B(n.credits?.median)} credits` : ""
			]
		}), /* @__PURE__ */ f("div", {
			className: "kt-lib-tablewrap",
			children: /* @__PURE__ */ p("table", {
				className: "kt-lib-table",
				children: [/* @__PURE__ */ f("thead", { children: /* @__PURE__ */ p("tr", { children: [
					/* @__PURE__ */ f("th", { children: "Node" }),
					/* @__PURE__ */ f("th", { children: "Type" }),
					/* @__PURE__ */ f("th", {
						className: "kt-num",
						children: "Runs"
					}),
					/* @__PURE__ */ f("th", {
						className: "kt-num",
						children: "Typical time"
					}),
					/* @__PURE__ */ f("th", {
						className: "kt-num",
						children: "Typical credits"
					}),
					/* @__PURE__ */ f("th", {
						className: "kt-num",
						children: "Rounds per run"
					}),
					/* @__PURE__ */ f("th", {
						className: "kt-num",
						children: "Send-back rate"
					}),
					/* @__PURE__ */ f("th", {
						className: "kt-num",
						children: "Success rate"
					})
				] }) }), /* @__PURE__ */ f("tbody", { children: e.roles.map((e) => /* @__PURE__ */ p("tr", {
					"data-testid": "kt-stats-row",
					"data-role": e.key,
					children: [
						/* @__PURE__ */ p("td", { children: [
							e.title,
							" ",
							/* @__PURE__ */ f("code", {
								className: "kt-dim",
								children: e.key
							}),
							e.gate && /* @__PURE__ */ p("span", {
								className: "kt-tag",
								children: ["Gate ", e.gate]
							})
						] }),
						/* @__PURE__ */ f("td", { children: e.node === "tool" ? "Tool" : "agent" }),
						/* @__PURE__ */ p("td", {
							className: "kt-num",
							children: [e.runs, e.skipped ? ` (skipped ${e.skipped})` : ""]
						}),
						/* @__PURE__ */ f("td", {
							className: "kt-num",
							children: Fi(e.lane_min?.median)
						}),
						/* @__PURE__ */ f("td", {
							className: "kt-num",
							children: e.node === "tool" && !e.lane_credits ? "none" : B(e.lane_credits?.median)
						}),
						/* @__PURE__ */ f("td", {
							className: "kt-num",
							children: e.attempts_per_lane ? e.attempts_per_lane.median : "—"
						}),
						/* @__PURE__ */ f("td", {
							className: "kt-num",
							children: Ii(e.bounce_rate)
						}),
						/* @__PURE__ */ f("td", {
							className: "kt-num",
							children: Ii(e.success_rate)
						})
					]
				}, e.key)) })]
			})
		})]
	});
}
//#endregion
//#region src/board/Setup.tsx
var Bi = "\n.kt-setup { display: grid; gap: 10px; }\n.kt-setup h2 { margin: 0; font-size: 1.05em; }\n.kt-setup-list { margin: 0; padding: 0; list-style: none; display: grid; gap: 6px; }\n.kt-setup-item { display: grid; grid-template-columns: 1.4em 1fr; gap: 8px; align-items: baseline; }\n.kt-setup-item small { display: block; color: var(--muted); }\n.kt-setup-mark { font-weight: 700; }\n.kt-setup-mark.ok { color: var(--kt-ok); }\n.kt-setup-mark.no { color: var(--kt-bad); }\n.kt-setup-mark.opt { color: var(--muted); }\n.kt-setup-actions { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }\n.kt-setup-err { color: var(--kt-bad); margin: 0; }\n.kt-link { appearance: none; background: none; border: 0; padding: 0; font: inherit; color: var(--accent); cursor: pointer; text-decoration: underline; }\n";
function Vi({ api: e, onReady: t }) {
	let [r, a] = s(null), [o, c] = s(!1), [l, u] = s(""), [d, m] = s(""), [h, g] = s(!1), _ = n(async () => {
		try {
			let n = await e.get("/api/apps/video-builder-team/setup/status");
			return a(n), n.ready && t?.(), n;
		} catch (e) {
			return m(Q(e)), null;
		}
	}, [e, t]);
	i(() => {
		_();
	}, [_]);
	let v = n(async () => {
		c(!0), m("");
		try {
			let t = await e.get("/api/apps/video-builder-team/setup/plan"), n = 0;
			for (let r of t.steps) {
				u(`${r.label} (${n + 1}/${t.steps.length})`);
				let i = await e.post(r.path, r.body);
				if (r.then) {
					let t = i?.source?.id ?? i?.id;
					if (!t) throw Error(`${r.label}: Kiro Crew did not return an id`);
					await e.post(r.then.path.replace("{id}", encodeURIComponent(String(t))), r.then.body);
				}
				n += 1;
			}
		} catch (e) {
			m(Q(e));
		} finally {
			u(""), c(!1), await _();
		}
	}, [e, _]);
	if (!r || r.ready) return null;
	let y = r.checks.filter((e) => e.required).every((e) => e.ok), b = !r.workspace.exists || r.members.missing.length > 0 || !r.knowledge.exists, x = [
		...r.checks.map((e) => ({
			key: e.id,
			ok: e.ok,
			required: e.required,
			label: `${e.label}${!e.required && !e.ok ? " (optional)" : ""}`,
			note: e.ok ? e.detail : e.fix || e.detail
		})),
		{
			key: "workspace",
			ok: r.workspace.exists,
			required: !0,
			label: `Kiro Crew workspace ${r.workspace.name}`,
			note: ""
		},
		{
			key: "members",
			ok: r.members.missing.length === 0,
			required: !0,
			label: `Team members: ${r.members.wanted - r.members.missing.length} of ${r.members.wanted}`,
			note: ""
		},
		...r.knowledge.name ? [{
			key: "knowledge",
			ok: r.knowledge.exists,
			required: !0,
			label: `Knowledge source ${r.knowledge.name}`,
			note: ""
		}] : []
	], S = x.filter((e) => !e.ok), C = h ? x : S;
	return /* @__PURE__ */ p("section", {
		className: "kt-card kt-setup",
		"data-testid": "kt-setup",
		"aria-label": "Setup",
		children: [
			/* @__PURE__ */ f("h2", { children: "Set up Video Builder team" }),
			/* @__PURE__ */ p("p", {
				className: "kt-dim",
				children: [
					S.length === 1 ? "1 item still needs attention" : `${S.length} items still need attention`,
					" before the team can make a film.",
					" ",
					/* @__PURE__ */ f("button", {
						type: "button",
						className: "kt-link",
						onClick: () => g(!h),
						children: h ? "Show only what is missing" : `Show all ${x.length} checks`
					})
				]
			}),
			/* @__PURE__ */ f("ul", {
				className: "kt-setup-list",
				children: C.map((e) => /* @__PURE__ */ p("li", {
					className: "kt-setup-item",
					"data-ok": e.ok,
					children: [/* @__PURE__ */ f("span", {
						className: `kt-setup-mark ${e.ok ? "ok" : e.required ? "no" : "opt"}`,
						"aria-hidden": !0,
						children: e.ok ? "✓" : e.required ? "✗" : "–"
					}), /* @__PURE__ */ p("span", { children: [e.label, e.note && /* @__PURE__ */ f("small", { children: e.note })] })]
				}, e.key))
			}),
			r.crew_error && /* @__PURE__ */ p("p", {
				className: "kt-setup-err",
				children: ["Could not read Kiro Crew: ", r.crew_error]
			}),
			d && /* @__PURE__ */ f("p", {
				className: "kt-setup-err",
				role: "alert",
				children: d
			}),
			/* @__PURE__ */ p("div", {
				className: "kt-setup-actions",
				children: [
					b && !r.crew_error && /* @__PURE__ */ f("button", {
						type: "button",
						className: "kt-btn",
						onClick: v,
						disabled: o,
						children: o ? "Setting up…" : "Add to Kiro Crew"
					}),
					/* @__PURE__ */ f("button", {
						type: "button",
						className: "kt-btn",
						onClick: () => void _(),
						disabled: o,
						children: "Check again"
					}),
					o && l && /* @__PURE__ */ f("span", { children: l }),
					!y && /* @__PURE__ */ f("span", {
						className: "kt-dim",
						children: "Fix the missing tools above, then check again."
					})
				]
			})
		]
	});
}
//#endregion
//#region src/AppBar.tsx
var Hi = "\n.kt-app { display: flex; flex-direction: column; min-height: 100%; color: var(--text); font-family: var(--font-body, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif); }\n.kt-appbar { display: flex; align-items: center; gap: 6px 18px; flex-wrap: wrap; padding: 12px 20px 10px; border-bottom: 1px solid var(--border); font-size: 14px; }\n.kt-appbar h1 { margin: 0; font-size: 14px; font-weight: 700; color: var(--muted); letter-spacing: .04em; white-space: nowrap; }\n";
function Ui() {
	return /* @__PURE__ */ f("header", {
		className: "kt-appbar",
		"data-testid": "kt-appbar",
		children: /* @__PURE__ */ f("h1", { children: "Video Builder team" })
	});
}
//#endregion
//#region src/kit.ts
var Wi = ".kt-kpi", Gi = ".kt-card, .kt-experts, .kt-kb, .kt-sign, .kt-start", Ki = `
.kt-root { --kit-r: 16px; --kit-r-cell: 10px; --kit-pad-kpi: 16px 18px; --kit-pad-block: 16px 20px; --kit-gap-row: 12px; --kit-gap-block: 16px;
  --kit-ok: color-mix(in srgb, var(--kt-ok) 55%, var(--border)); --kit-wait: color-mix(in srgb, var(--kt-approve) 55%, var(--border));
  --kit-run: color-mix(in srgb, var(--kt-run) 55%, var(--border)); --kit-bad: color-mix(in srgb, var(--kt-bad) 55%, var(--border)); gap: var(--kit-gap-block); }
${`${Wi}, ${Gi}, .kt-graph, .kt-lane`} { border-radius: var(--kit-r); border: 1px solid var(--border); }
${Wi}, ${Gi} { background-color: var(--card); }
${Wi} { position: relative; overflow: hidden; padding: var(--kit-pad-kpi); }
.kt-kpi::after { content: ''; position: absolute; inset: 0; pointer-events: none; border-radius: inherit;
  background: radial-gradient(90% 70% at 100% 0%, color-mix(in srgb, var(--text) 4%, transparent), transparent 70%); }
${Gi} { padding: var(--kit-pad-block); margin: 0; }
.kt-kpis { gap: var(--kit-gap-row); align-items: stretch; }
.kt-kb-chip { border-radius: var(--kit-r-cell); }

.kt-kpi-label { font-size: .93em; font-weight: 650; color: var(--muted); letter-spacing: .04em; }
.kt-kpi-big { font-size: 2.85em; font-weight: 800; letter-spacing: -.03em; line-height: 1.1; font-variant-numeric: tabular-nums; color: var(--text-strong); text-shadow: none; }
.kt-kpi-of { font-weight: 700; letter-spacing: 0; color: var(--muted); }
.kt-kpi-of { font-size: 1.43em; } /* beside the number */
.kt-card-head h2, .kt-experts-title, .kt-kb-head b, .kt-sign-head h2 { margin: 0; font-size: 1.1em; font-weight: 700; color: var(--text-strong); letter-spacing: 0; }
.kt-kb-head b { display: inline-flex; align-items: center; gap: 6px; }
.kt-kb-head b .kt-role-icon { color: var(--kt-info); }
.kt-sign-done > .kt-role-icon { vertical-align: -3px; color: var(--kt-ok); }

/* a border says a state */
/* (under .kt-root: a state outranks the frame rules above) */
.kt-root .kt-kpi-tests.is-green, .kt-root .kt-wall.is-green, .kt-root .kt-sign.is-signed { border-color: var(--kit-ok); }
.kt-root .kt-sign:not(.is-signed) { border-color: var(--kit-wait); }
.kt-kpi-tests.is-green .kt-kpi-big { color: var(--kt-ok); }
/* only a run in progress glows */
.kt-root.is-live .kt-kpi-tests.is-green, .kt-root.is-live .kt-wall.is-green { box-shadow: 0 0 34px -12px var(--kt-ok); }
`, qi = /^r[0-9a-z]{4,12}$/, Ji = /^[a-z][a-z0-9-]{0,23}$/, Yi = /^[a-z][a-z0-9_-]{0,31}$/, Xi = [
	"signoff",
	"tests",
	"cost",
	"lanes"
], Zi = (e) => {
	let t = Number(e ?? "x");
	return e !== null && e !== "" && Number.isFinite(t) && t >= 0 ? Math.round(t) : void 0;
};
function Qi(e) {
	let t = new URLSearchParams(e), n = {}, r = t.get("run") ?? "";
	if (qi.test(r) && (n.run = r), n.run) {
		for (let e of ["gate", "role"]) {
			let r = t.get(e) ?? "";
			Ji.test(r) && (n[e] = r);
		}
		let e = t.get("phase") ?? "";
		Yi.test(e) && (n.phase = e);
		let r = Zi(t.get("at"));
		r !== void 0 && (n.at = r);
		let i = Number(t.get("replay"));
		[
			10,
			30,
			60,
			120
		].includes(i) && (n.replay = i);
		let a = t.get("focus") ?? "";
		Xi.includes(a) && (n.focus = a);
	}
	return t.get("new") && (n.new = !0), n;
}
function $i(e) {
	let t = new URLSearchParams();
	for (let n of [
		"run",
		"phase",
		"gate",
		"role",
		"at",
		"replay",
		"focus"
	]) {
		let r = e[n];
		r !== void 0 && t.set(n, String(r));
	}
	e.new && t.set("new", "1");
	let n = t.toString();
	return n ? `?${n}` : "";
}
//#endregion
//#region src/main.tsx
var ea = {
	run: null,
	flips: {},
	flashes: {},
	bumps: {},
	merges: /* @__PURE__ */ new Set(),
	fresh: /* @__PURE__ */ new Set(),
	announce: ""
};
function ta(e, t) {
	if (t.first || e.run !== t.run) return {
		...ea,
		run: t.run
	};
	let n = { ...e.flips };
	for (let e of t.flips) n[e.id] = (n[e.id] ?? 0) + 1;
	let r = { ...e.flashes };
	for (let e of t.flashes) r[e.target] = {
		n: (r[e.target]?.n ?? 0) + 1,
		tone: e.tone
	};
	let i = { ...e.bumps };
	for (let e of t.lanes) i[e.key] = (i[e.key] ?? 0) + 1;
	return {
		run: t.run,
		flips: n,
		flashes: r,
		bumps: i,
		merges: new Set(t.merges),
		fresh: new Set(t.fresh.map((e) => e.seq)),
		announce: t.announce ?? e.announce
	};
}
function na(e) {
	let t = null, n = -Infinity;
	for (let r of e.roles) {
		if (!A.has(r.status) && r.status !== "queued") continue;
		let e = r.agent?.last_activity ?? r.agent?.started ?? r.started_at ?? 0;
		e > n && (n = e, t = r.key);
	}
	if (t) return t;
	for (let t = e.events.length - 1; t >= 0; t--) {
		let n = e.events[t].role;
		if (n && e.roles.some((e) => e.key === n)) return n;
	}
	return null;
}
var ra = (e) => `${e.roles.map((e) => `${e.key}${e.status === "skipped" ? "-" : ""}<${e.depends_on.join(",")}`).join(";")}|${e.edges.map((e) => e.join(">")).join(";")}|${(e.phases ?? []).map((e) => `${e.key}:${e.gates.join(",")}`).join(";")}|${(e.experts ?? []).map((e) => e.key).join(",")}`;
function ia({ pollMs: e = g, entry: t, onPick: r, inApp: c = !1 } = {}) {
	let u = l(), m = $e(), [h, _] = s(t?.run ?? null), [y, b] = s(t?.gate ?? t?.role ?? null), [x, S] = s(t?.phase ?? null), [C, w] = s(!1), [T, E] = s(!!t?.new), [D, O] = s(!1), [A, j] = s(null), [M, P] = s(null), [F, I] = s(""), [L, R] = s(!1), [z, B] = s(ea), ee = o(null), te = o(null), ne = o(!1), re = n((e) => {
		e.items.length && ee.current?.(e.items), B((t) => ta(t, e));
	}, []), { board: V, error: ie, missing: ae, loading: oe, receivedAt: H, reload: U } = vt(u, {
		run: h,
		pollMs: e,
		onDiff: n((e) => void (ne.current || re(e)), [re])
	}), W = Xr(u, V?.run ?? null, re);
	ne.current = !!W.id;
	let G = !!W.run, K = W.run ?? V?.run ?? null, se = k(K);
	i(() => {
		x && K && !se.some((e) => e.key === x) && S(null);
	}, [
		K?.id,
		se,
		x
	]), i(() => B(ea), [W.id]);
	let ce = o(!1), le = o(!1);
	i(() => {
		if (ce.current || !t?.run || V?.run?.id !== t.run) return;
		ce.current = !0, le.current = !N(V.run.status) && (t.at !== void 0 || !!t.phase), (t.replay || le.current) && W.start();
		let e = t.focus === "signoff" ? "#kt-signoff" : t.focus === "tests" ? "[data-testid=\"kt-wall\"]" : t.focus === "cost" ? ".kt-kpis" : t.focus === "lanes" ? "[data-testid=\"kt-lanes\"]" : t.gate || t.role || t.phase || le.current ? "[data-testid=\"kt-graph\"]" : "";
		e && setTimeout(() => te.current?.querySelector(e)?.scrollIntoView({
			behavior: "smooth",
			block: "start"
		}), 50);
	}, [V?.run?.id]);
	let ue = o(!1);
	i(() => {
		if (!W.id || !W.span || ue.current || (ue.current = !0, t?.replay && W.setSpeed(t.replay), !le.current || !V?.run || !W.span)) return;
		let e = V.run, n = W.span, r = t?.at === void 0 ? null : e.started_at + t.at;
		if (r === null && x) {
			let t = e.roles.filter((e) => e.phase === x && e.started_at).map((e) => e.started_at);
			r = t.length ? Math.min(...t) : null;
		}
		r !== null && (W.seek(Math.max(n.start, Math.min(r, n.end))), t?.replay || W.pause()), setTimeout(() => te.current?.querySelector(t?.focus === "signoff" ? "#kt-signoff" : "[data-testid=\"kt-graph\"]")?.scrollIntoView?.({
			behavior: "smooth",
			block: "start"
		}), 200);
	}, [W.id, W.span]), i(() => {
		V && !V.run && V.runs.length > 0 && h && _(null);
	}, [V, h]);
	let de = K ? ra(K) : "", fe = a(() => {
		if (!K) return null;
		let e = pe(K.roles, K.edges);
		return ke(e.roles, e.edges, {
			phases: k(K),
			experts: K.experts
		});
	}, [de]), q = a(() => ({
		at: V?.at ?? Date.now() / 1e3,
		receivedAt: H || Date.now()
	}), [V?.at, H]), me = W.clock ?? q, he = n((e) => b((t) => t === e ? null : e), []), ge = C && K ? na(K) : null;
	i(() => {
		let e = (e) => {
			e.key === "Escape" && (M ? P(null) : (b(null), S(null)));
		};
		return window.addEventListener("keydown", e), () => window.removeEventListener("keydown", e);
	}, [M]);
	let _e = n(async (e, t, n) => {
		let r = {
			requirement: e,
			...t?.length ? { attachments: t } : {},
			...n ? { settings: n } : {}
		}, i = await u.post(v.runs(), r), a = typeof i?.run == "string" ? i.run : null;
		E(!1), b(null), _(a), U();
	}, [u, U]), ve = n(async () => {
		K && (await u.post(v.stop(K.id), {}), O(!1), U());
	}, [
		u,
		K,
		U
	]), J = n((e) => {
		_(e), b(null), S(null), O(!1), P(null), r?.(e);
	}, [r]), ye = n((e, t) => P({
		role: e,
		path: t ?? null
	}), []), be = n(async (e) => {
		if (K) {
			I("");
			try {
				await u.post(v.retry(K.id), e ? { roles: [e] } : {});
			} catch (e) {
				I(Q(e));
			}
			U();
		}
	}, [
		u,
		K,
		U
	]), [xe, Se] = s(null), [Ce, we] = s(null), Te = n(async (e, t) => {
		if (!K || !A) return;
		let n = await u.post(v.gate(K.id), {
			role: A.role,
			decision: A.decision,
			note: e,
			...t ? { answers: t } : {}
		});
		j(null);
		let r = Array.isArray(n?.branches) ? n.branches : [];
		if (A.decision === "approve" && r.length > 0) {
			let e = K.roles.find((e) => e.key === A.role);
			Se({
				gate: e?.gate_label || e?.title || A.role,
				branches: r,
				error: n?.error ?? ""
			}), J(r[0].id);
		}
		U();
	}, [
		u,
		K,
		A,
		U,
		J
	]), Y = A && K ? K.roles.find((e) => e.key === A.role) : void 0, Ee = K?.id;
	i(() => {
		j(null), O(!1);
	}, [Ee]);
	let De = Y && K ? Y.depends_on.map((e) => K.roles.find((t) => t.key === e)).find((e) => e && e.writable.length > 0 && e.status !== "skipped")?.title ?? "" : "", Oe = Y && K && Y.writable.length > 0 ? K.roles.filter((e) => e.phase === Y.phase && e.writable.length > 0 && (e.status === "merged" || e.key === Y.key)).map((e) => ({
		key: e.key,
		title: e.title,
		icon: e.icon,
		onOpen: () => ye(e.key)
	})) : [], Ae = n(async (e, t) => {
		K && (await u.post(v.signoff(K.id), {
			by: e,
			note: t
		}), U());
	}, [
		u,
		K,
		U
	]), [je, Me] = s(null), Ne = !!V;
	i(() => {
		if (!Ne) return;
		let e = !0;
		return u.get(v.styles()).then((t) => e && Me(t)).catch(() => e && Me(null)), () => {
			e = !1;
		};
	}, [u, Ne]);
	let Pe = n((e) => u.post(v.route(), { requirement: e }), [u]), Fe = n(async (e) => {
		await u.post(v.hide(e), {}), _(null), U();
	}, [u, U]), [Ie, Le] = s(!1), [Re, ze] = s(!1), [Be, Ve] = s(""), He = n(async () => {
		Ve("Cleaning up…");
		try {
			let e = await u.post(v.cleanup(), {});
			Ve(`Cleaned up ${e.sessions} finished sessions and collapsed ${e.folders} empty folders`);
		} catch (e) {
			Ve(Q(e));
		}
	}, [u]);
	return /* @__PURE__ */ p("div", {
		ref: te,
		className: `kt-root${C ? " is-following" : ""}${K && N(K.status) ? " is-live" : ""}`,
		"data-testid": "kt-root",
		"data-motion": m ? "reduce" : void 0,
		children: [
			/* @__PURE__ */ f("style", { children: Wn }),
			/* @__PURE__ */ f("style", { children: Ki }),
			/* @__PURE__ */ f("style", { children: Bi }),
			/* @__PURE__ */ p(at.Provider, {
				value: me,
				children: [
					/* @__PURE__ */ f(Qt, {
						board: V,
						run: K,
						follow: C,
						startOpen: T,
						onSelect: J,
						onFollow: () => w((e) => !e),
						onStart: () => E((e) => !e),
						onStop: () => O(!0),
						onOutputs: (e) => P(e),
						onRetry: K?.status === "branched" ? void 0 : () => void be(),
						onFolder: () => R((e) => !e),
						onCleanup: () => void He(),
						onHide: (e) => void Fe(e),
						onReplay: W.start,
						inApp: c,
						onMedia: () => te.current?.querySelector("#kt-media")?.scrollIntoView?.({
							behavior: m ? "auto" : "smooth",
							block: "start"
						}),
						onSamples: () => Le(!0),
						onLibrary: () => ze(!0),
						replaying: !!W.id,
						folderOpen: L
					}),
					W.id && /* @__PURE__ */ f(Zr, { rp: W }),
					xe && /* @__PURE__ */ p("div", {
						className: "kt-banner is-split",
						role: "status",
						"data-testid": "kt-split",
						children: [
							/* @__PURE__ */ p("span", { children: [
								"Split at \"",
								xe.gate,
								"\" into ",
								xe.branches.length,
								" branches: ",
								xe.branches.map((e) => `Branch ${e.label}`).join(", "),
								". You are looking at Branch ",
								xe.branches[0].label,
								". Each branch continues on its own and stops at the Greenlight gate for you to compare."
							] }),
							xe.error && /* @__PURE__ */ f("span", {
								className: "kt-warn",
								children: xe.error
							}),
							/* @__PURE__ */ f("button", {
								type: "button",
								className: "kt-btn is-small",
								onClick: () => we(xe.branches[0].id),
								children: "Compare side by side"
							}),
							/* @__PURE__ */ f("button", {
								type: "button",
								className: "kt-btn is-small",
								onClick: () => Se(null),
								"aria-label": "Dismiss",
								children: "✕"
							})
						]
					}),
					Be && /* @__PURE__ */ f("p", {
						className: "kt-dim kt-cleanup-msg",
						role: "status",
						onClick: () => Ve(""),
						children: Be
					}),
					L && K && /* @__PURE__ */ f(bt, {
						api: u,
						run: K.id,
						folder: K.folder,
						onClose: () => R(!1)
					}),
					F && /* @__PURE__ */ p("div", {
						className: "kt-banner is-error",
						role: "alert",
						children: ["Retry failed: ", F]
					}),
					ie && /* @__PURE__ */ p("div", {
						className: "kt-banner",
						role: "status",
						children: [ae ? "The backend has no board endpoint yet (GET /board returned 404)" : `Board refresh failed: ${ie}`, V ? ", showing the last data received" : ""]
					}),
					!G && /* @__PURE__ */ f(Vi, {
						api: u,
						onReady: U
					}),
					!V && oe && /* @__PURE__ */ f("p", {
						className: "kt-loading",
						children: "Connecting to the board…"
					}),
					!G && T && K && /* @__PURE__ */ f(_n, {
						onStart: _e,
						preview: Pe,
						styles: je,
						onCancel: () => E(!1),
						phases: se,
						experts: K.experts
					}),
					!G && D && K && /* @__PURE__ */ f(vn, {
						run: K,
						onConfirm: ve,
						onCancel: () => O(!1)
					}),
					A && K && (Y?.gate === "pending" || Y?.gate === "discussing") && /* @__PURE__ */ f(wn, {
						draftKey: `${K.id}:${A.role}:${A.decision}`,
						label: Y?.gate_label || Y?.title || A.role,
						who: Y?.title,
						tip: Y?.gate_tip,
						questions: Y?.questions,
						talk: Y?.talk,
						outputs: Oe.length > 1 ? Oe : [],
						decision: A.decision,
						preset: A.decision === "discuss" ? void 0 : (A.decision === "revise" ? Y?.gate_revise_preset : Y?.gate_preset) || void 0,
						split: Y && Y.writable.length === 0 ? void 0 : K.roles.filter((e) => e.key !== A.role && e.status !== "skipped" && !(e.key in K.plan_skip)).map((e) => ({
							key: e.key,
							title: e.title,
							icon: e.icon,
							assignment: e.assignment
						})),
						skips: Y && Y.writable.length > 0 ? Object.entries(K.plan_skip).map(([e, t]) => ({
							key: e,
							title: K.roles.find((t) => t.key === e)?.title ?? e,
							why: t
						})) : void 0,
						overrule: Y?.overrule,
						example: De,
						report: Y && Y.writable.length === 0 ? Y.summary || "" : void 0,
						onReport: Y && Y.writable.length === 0 ? () => ye(Y.key) : void 0,
						onConfirm: Te,
						onCancel: () => j(null)
					}, `${A.role}-${A.decision}-${Y?.talk.length ?? 0}`),
					V && !K && V.runs.length === 0 && /* @__PURE__ */ f(En, {
						onStart: _e,
						preview: Pe,
						styles: je
					}),
					V && !K && /* @__PURE__ */ f(ii, {
						api: u,
						onLibrary: () => ze(!0)
					}),
					Ie && /* @__PURE__ */ f(ai, {
						api: u,
						onClose: () => Le(!1)
					}),
					Re && /* @__PURE__ */ f(Ti, {
						api: u,
						onClose: () => ze(!1)
					}),
					Ce && /* @__PURE__ */ f(_i, {
						api: u,
						rid: Ce,
						onClose: () => we(null),
						onPick: J,
						onChanged: U
					}),
					K && fe && !(T && !G) && /* @__PURE__ */ p(d, { children: [
						K.status === "branched" && /* @__PURE__ */ f(gi, {
							run: K,
							onPick: J,
							onCompare: () => we(K.id)
						}),
						/* @__PURE__ */ f($t, {
							run: K,
							onRole: he,
							api: u
						}, `${K.id}${G ? ":replay" : ""}`),
						!G && (K.parent || (K.branches?.length ?? 0) > 0) && /* @__PURE__ */ f(hi, {
							api: u,
							run: K,
							onPick: J,
							onCompare: () => we(K.id)
						}, `branches-${K.id}`),
						/* @__PURE__ */ f(Xt, {
							run: K,
							api: u,
							onSamples: () => Le(!0)
						}, `previews-${K.id}`),
						/* @__PURE__ */ f(On, { run: K }),
						/* @__PURE__ */ f(Vr, {
							run: K,
							onRole: he
						}),
						!N(K.status) && K.status !== "branched" && K.tests.total > 0 && /* @__PURE__ */ f(Ur, {
							run: K,
							onSign: Ae
						}),
						/* @__PURE__ */ p("div", {
							className: "kt-body",
							children: [/* @__PURE__ */ p("div", {
								className: "kt-col",
								children: [
									/* @__PURE__ */ f(pr, {
										run: K,
										lay: fe,
										focus: y,
										onRole: he,
										flashes: z.flashes,
										reducedMotion: m,
										feed: ee,
										onRetry: G || K.imported || K.status === "branched" ? void 0 : (e) => void be(e),
										onGate: G ? void 0 : (e, t) => j({
											role: e,
											decision: t
										}),
										onOutputs: (e) => ye(e),
										phase: x,
										onPhase: (e) => {
											b(null), S((t) => t === e ? null : e);
										}
									}, `${K.id}${G ? ":replay" : ""}`),
									y && /* @__PURE__ */ f(sa, {
										run: K,
										focus: y,
										onClear: () => b(null)
									}),
									!y && x && /* @__PURE__ */ f(oa, {
										run: K,
										phase: x,
										onClear: () => S(null)
									}),
									/* @__PURE__ */ f(Tt, { run: K }, `media-${K.id}`),
									/* @__PURE__ */ f(mt, {
										run: K,
										fresh: z.merges,
										focus: y,
										onRole: he
									}),
									/* @__PURE__ */ f(An, {
										run: K,
										focus: y,
										phase: x,
										follow: ge,
										bumps: z.bumps,
										onRole: he,
										reducedMotion: m,
										onOutputs: ye,
										onRetry: G || K.imported || K.status === "branched" ? void 0 : (e) => void be(e)
									})
								]
							}), /* @__PURE__ */ p("aside", {
								className: "kt-side",
								"aria-label": "Checks and events",
								children: [/* @__PURE__ */ f(Ir, {
									tests: K.tests,
									roles: K.roles,
									focus: y,
									onRole: he,
									flips: z.flips
								}), /* @__PURE__ */ f(ht, {
									run: K,
									focus: y,
									onRole: he,
									fresh: z.fresh
								})]
							})]
						})
					] }),
					K && M && /* @__PURE__ */ f(kt, {
						api: u,
						run: K,
						target: M,
						onTarget: P,
						onClose: () => P(null)
					}),
					/* @__PURE__ */ f("div", {
						className: "kt-sr",
						"aria-live": "polite",
						"data-testid": "kt-announce",
						children: z.announce
					})
				]
			})
		]
	});
}
var aa = {
	approved: "Approved",
	pending: "Waiting for approval",
	discussing: "In discussion",
	ahead: "Not reached"
};
function oa({ run: e, phase: t, onClear: n }) {
	let r = k(e).find((e) => e.key === t), i = e.roles.filter((e) => e.status !== "skipped" && e.phase === t).length, a = (r?.gates ?? []).map((t) => ({
		label: t,
		...vr(t, e.roles)
	}));
	return /* @__PURE__ */ p("div", {
		className: "kt-focuschip",
		role: "status",
		"data-testid": "kt-phasebar",
		children: [
			r ? `${r.n ? `${r.n} ` : ""}${r.title}` : t,
			" · ",
			i,
			" ",
			i === 1 ? "role" : "roles",
			a.length > 0 && /* @__PURE__ */ p("span", {
				className: "kt-phasebar-gates",
				children: [" · Gates ", a.map((e, t) => /* @__PURE__ */ p("span", {
					className: `kt-phasebar-gate is-${e.state}`,
					title: e.lane ? `After ${e.lane.title}` : void 0,
					children: [
						t ? ", " : "",
						e.label,
						" (",
						aa[e.state],
						")"
					]
				}, e.label))]
			}),
			/* @__PURE__ */ f("button", {
				type: "button",
				onClick: n,
				"aria-label": "Show all",
				title: "Show all (Esc)",
				children: "✕"
			})
		]
	});
}
function sa({ run: e, focus: t, onClear: n }) {
	let r = e.roles.find((e) => e.key === t);
	return r ? /* @__PURE__ */ p("div", {
		className: "kt-focuschip",
		role: "status",
		"data-testid": "kt-focusbar",
		children: [
			/* @__PURE__ */ f(Z, {
				role: r.icon || r.key,
				size: 14
			}),
			" ",
			r.title,
			/* @__PURE__ */ f("button", {
				type: "button",
				onClick: n,
				"aria-label": "Show all",
				title: "Show all (Esc)",
				children: "✕"
			})
		]
	}) : null;
}
function ca({ pollMs: e } = {}) {
	let [t, r] = s(() => ({
		entry: Qi(window.location.search),
		n: 0
	}));
	i(() => {
		let e = () => r((e) => ({
			entry: Qi(window.location.search),
			n: e.n + 1
		}));
		return window.addEventListener("popstate", e), () => window.removeEventListener("popstate", e);
	}, []);
	let a = n((e) => {
		try {
			window.history.replaceState(window.history.state, "", `${window.location.pathname}${$i({ run: e })}`);
		} catch {}
	}, []);
	return /* @__PURE__ */ p("div", {
		className: "kt-app",
		"data-testid": "kt-app",
		children: [
			/* @__PURE__ */ f("style", { children: Hi }),
			/* @__PURE__ */ f(Ui, {}),
			/* @__PURE__ */ f(ia, {
				pollMs: e,
				entry: t.entry,
				onPick: a,
				inApp: !0
			}, t.n)
		]
	});
}
//#endregion
export { ia as TeamPage, ta as applyDiff, ca as default, na as mostActive };
