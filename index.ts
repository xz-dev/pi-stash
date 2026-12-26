import { getAgentDir, type ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { registerStash } from "./stash.ts";

export default function stash(pi: ExtensionAPI) {
	registerStash(pi, getAgentDir());
}
