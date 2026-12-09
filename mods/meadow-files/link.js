// Ctrl-click on a file path in a terminal: open it in the Files panel, at its line.
// Media, archives, folders and remote paths go to the usual opener instead.
import { exec, run, setShared } from "herdr";

const ELSEWHERE = /\.(png|jpe?g|gif|webp|avif|heic|bmp|ico|pdf|mp[34]|mkv|webm|mov|avi|flac|opus|ogg|wav|m4a|zip|tar|t?gz|xz|zst|bz2|7z|rar|deb|rpm|jar|iso|apk|aab)$/i;

export async function handleLink({ link }) {
  if (link.kind !== "file" || !link.path || ELSEWHERE.test(link.path)) return "pass";
  if ((await exec("test", ["-d", link.path])).code === 0) return "pass";
  // No line: Markdown opens formatted; with one, the panel shows the source at that line.
  setShared("meadow-files.open", { path: link.path, line: link.line ?? null, at: Date.now() });
  run("layout.select", { stack: "panel-body", child: "files" });
  run("layout.show", { id: "panel" });
  return "handled";
}
