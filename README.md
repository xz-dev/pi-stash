# pi-stash

Park unfinished text in Pi without sending it or writing it to disk. Each running session has its own in-memory stack.

```sh
pi install git:github.com/xz-dev/pi-stash
```

Run `/reload` in an existing session to load the extension. To try it without installing, run `pi -e git:github.com/xz-dev/pi-stash`.

| Action | Result |
| --- | --- |
| Ctrl+S with text | Save the entire draft and clear the editor. |
| Ctrl+Q or `/stash-msg-pop` | Restore the newest draft and remove it from the stack. |
| Ctrl+S in an empty editor or `/stash-msg-list` | Choose a draft, newest first. Esc cancels. |

The footer shows `stash: N`. Restore requires an empty editor and never submits. Large pastes return as expanded text. Images and cursor positions are not saved. Switching models keeps drafts. **Reloading extensions, replacing the session or exiting Pi discards all drafts.** The extension never writes drafts to session JSONL or other files.

## Change shortcuts

Set either or both keys in `~/.pi/agent/pi-stash.json` (or `pi-stash.json` in your custom Pi agent directory), then run `/reload`:

```json
{ "shortcut": "alt+s", "popShortcut": "alt+q" }
```

Use distinct Pi key IDs. Pi may warn about Ctrl+S in pickers. Windows and WSL reserve Ctrl+Q for follow-up messages. Use the alternative keys above if a shortcut conflicts or your terminal intercepts it.

## Development

Run `npm run check` with Node 24 or later. Pi supplies the extension API at runtime.

Based on [@hank-warren/pi-stash 0.3.0](https://www.npmjs.com/package/@hank-warren/pi-stash/v/0.3.0) (MIT), with a separate pop shortcut, commands and footer count.
