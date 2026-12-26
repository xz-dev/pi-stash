import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { registerStash } from "../stash.ts";

function setup(t, config) {
	const dir = mkdtempSync(join(tmpdir(), "pi-stash-"));
	t.after(() => rmSync(dir, { recursive: true, force: true }));
	if (config) writeFileSync(join(dir, "pi-stash.json"), JSON.stringify(config));
	const actions = new Map();
	const ui = {
		text: "",
		getEditorText: () => ui.text,
		setEditorText: text => { ui.text = text; },
		setStatus: (_, value) => { ui.status = value; },
		setWidget: (_, lines) => { ui.hint = lines?.[0]; },
		notify: (_, level) => { ui.level = level; },
	};
	registerStash({
		registerShortcut: (key, { handler }) => actions.set(key, () => handler({ ui })),
		registerCommand: (name, { handler }) => actions.set(name, () => handler("", { ui })),
		on: (event, handler) => actions.set(event, () => handler({}, { ui })),
	}, dir);
	return { ui, dir, run: name => actions.get(name)() };
}

test("shortcuts and commands share a memory-only stack and preserve active input", async t => {
	t.mock.timers.enable({ apis: ["setTimeout"] });
	const { ui, dir, run } = setup(t);
	const first = `  first\n${"文".repeat(5000)}\t `;
	ui.text = first;
	run("ctrl+s");
	assert.equal(ui.text, "");
	assert.equal(ui.hint, "Draft saved. Total: 1");
	t.mock.timers.tick(1000);
	ui.text = "second";
	run("ctrl+s");
	t.mock.timers.tick(1000);
	assert.equal(ui.hint, "Draft saved. Total: 2");
	assert.equal(ui.status, "stash: 2");
	ui.text = "busy";
	run("ctrl+q");
	assert.equal(ui.text, "busy");
	assert.equal(ui.level, "warning");
	ui.text = "";
	run("ctrl+q");
	assert.equal(ui.text, "second");
	assert.equal(ui.hint, "Draft restored. Remaining: 1");
	assert.equal(ui.status, "stash: 1");
	ui.text = "";
	await run("stash-msg-pop");
	assert.equal(ui.text, first);
	assert.equal(ui.hint, "Draft restored. Remaining: 0");
	t.mock.timers.tick(2000);
	assert.equal(ui.hint, undefined);
	assert.equal(ui.status, undefined);
	assert.deepEqual(readdirSync(dir), []);
});

test("custom keys, cancel, selective restore and shutdown", async t => {
	const { ui, run } = setup(t, { shortcut: "alt+s", popShortcut: "alt+q" });
	for (const text of ["old", "new"]) {
		ui.text = text;
		run("alt+s");
	}
	ui.select = async () => undefined;
	await run("alt+s");
	assert.equal(ui.status, "stash: 2");
	ui.select = async (_, options) => options[1];
	await run("stash-msg-list");
	assert.equal(ui.text, "old");
	assert.equal(ui.hint, "Draft restored. Remaining: 1");
	ui.text = "";
	run("alt+q");
	assert.equal(ui.text, "new");
	run("alt+s");
	run("session_shutdown");
	assert.equal(ui.hint, undefined);
	run("alt+q");
	assert.equal(ui.text, "");
	assert.equal(ui.status, undefined);
});

test("reject conflicting bindings", t => {
	assert.throws(() => setup(t, { popShortcut: "Ctrl+S" }), /different/);
});
