import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";
import type { KeyId } from "@earendil-works/pi-tui";

export function registerStash(pi: ExtensionAPI, agentDir: string) {
	const drafts: { text: string }[] = [];
	const { shortcut, popShortcut } = readKeys(join(agentDir, "pi-stash.json"));

	function update(ctx: ExtensionContext) {
		ctx.ui.setStatus("pi-stash", drafts.length ? `stash: ${drafts.length}` : undefined);
	}

	function restore(ctx: ExtensionContext, index: number) {
		const draft = drafts[index];
		if (!draft) return ctx.ui.notify("No stashed drafts.", "info");
		if (ctx.ui.getEditorText()) return ctx.ui.notify("Stash or clear the current draft first.", "warning");
		ctx.ui.setEditorText(draft.text);
		drafts.splice(index, 1);
		update(ctx);
	}

	function pop(ctx: ExtensionContext) {
		restore(ctx, drafts.length - 1);
	}

	async function list(ctx: ExtensionContext) {
		if (!drafts.length) return ctx.ui.notify("No stashed drafts.", "info");
		const snapshot = drafts.slice().reverse();
		const options = snapshot.map(({ text }, i) => `#${i + 1}  ${text.trim().slice(0, 80).replace(/\s+/g, " ")}`);
		const choice = await ctx.ui.select("Restore draft (newest first)", options);
		if (choice === undefined) return;
		// The session may have closed while the selector was open.
		const index = drafts.indexOf(snapshot[options.indexOf(choice)]);
		if (index >= 0) restore(ctx, index);
	}

	pi.registerShortcut(shortcut, {
		description: "Stash the editor draft or browse drafts when empty",
		handler(ctx) {
			const text = ctx.ui.getEditorText();
			if (!text) return list(ctx);
			drafts.push({ text });
			ctx.ui.setEditorText("");
			update(ctx);
		},
	});
	const description = "Restore the newest stashed draft without sending it";
	pi.registerShortcut(popShortcut, { description, handler: pop });
	pi.registerCommand("stash-msg-pop", { description, handler: async (_, ctx) => pop(ctx) });
	pi.registerCommand("stash-msg-list", { description: "Choose a stashed draft", handler: (_, ctx) => list(ctx) });
	pi.on("session_shutdown", (_, ctx) => {
		drafts.length = 0;
		update(ctx);
	});
}

function readKeys(path: string) {
	const config: unknown = existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : {};
	if (!config || typeof config !== "object" || Array.isArray(config)) throw new Error(`Expected an object in ${path}`);
	function key(value: unknown): KeyId {
		if (typeof value !== "string" || !value.trim()) throw new Error(`Expected a shortcut string in ${path}`);
		return value.trim().toLowerCase() as KeyId;
	}
	const shortcut = key("shortcut" in config ? config.shortcut : "ctrl+s");
	const popShortcut = key("popShortcut" in config ? config.popShortcut : "ctrl+q");
	if (shortcut === popShortcut) throw new Error(`Choose different stash and pop shortcuts in ${path}`);
	return { shortcut, popShortcut };
}
