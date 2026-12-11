// Whether a line of source looks like where a name is defined, as plain code
// with no Herdr imports, so `node scripts/files-check.js` runs the rules the
// panel runs. The panel lists such lines first among a word's matches and
// jumps straight to the only one. It is a line test, not a parser: each
// language gets the common declaration forms of JS/TS, Dart, PHP, Python, Go,
// Rust and Kotlin, and every other file never has definitions.

/** The characters of a name, as a regex class body (JS `u` flag and rust regex alike). */
export const WORD = "\\p{L}\\p{M}\\p{Nd}_$";

const LANGUAGES = {
  js: "js", mjs: "js", cjs: "js", jsx: "js", ts: "js", tsx: "js", mts: "js", cts: "js",
  dart: "dart",
  php: "php",
  py: "py", pyi: "py",
  go: "go",
  rs: "rs",
  kt: "kt", kts: "kt",
};

/** The definition rules a file follows, from its extension: "js" | "dart" | "php" | "py" | "go" | "rs" | "kt", or null. */
export function languageOf(path) {
  const base = path.slice(Math.max(path.lastIndexOf("/"), path.lastIndexOf("\\")) + 1);
  const dot = base.lastIndexOf(".");
  return dot < 0 ? null : LANGUAGES[base.slice(dot + 1).toLowerCase()] ?? null;
}

const IS_NAME = new RegExp(`^[${WORD}]+$`, "u");
// Not followed by a name character: the name ends here.
const END = `(?![${WORD}])`;
// A type or identifier as it stands before a name (`int`, `Future<void>`, `Map<K, V>?`, `a.B`).
const TYPE = `[\\p{L}_$][${WORD}.]*(?:<[^()=;]*>)?\\??`;
// The bare method form (js, dart) never takes these: they head statements and calls.
const KEYWORDS = new Set("if for while switch catch with return function do else try new await typeof delete void yield super".split(" "));

const ANNOTATIONS = {
  js: new RegExp(`^(?:@[\\p{L}_$][${WORD}.]*(?:\\([^)]*\\))?\\s*)+`, "u"),
  php: /^(?:#\[[^\]]*\]\s*)+/,
};
ANNOTATIONS.dart = ANNOTATIONS.kt = ANNOTATIONS.js;
ANNOTATIONS.rs = ANNOTATIONS.php;

const JS_MODIFIERS = "(?:(?:public|private|protected|static|readonly|abstract|override|async|get|set|declare)\\s+)*";
const KT_MODIFIERS = "(?:(?:public|private|protected|internal|open|abstract|override|final|data|sealed|inline|value|enum|annotation|companion|suspend|operator|infix|tailrec|lateinit|const|inner|external|expect|actual)\\s+)*";
const RS_VISIBILITY = "(?:pub(?:\\s*\\([^)]*\\))?\\s+)?";

// Per language, the forms for the escaped name `n`: regexes tested on the
// trimmed line, except `untrimmed` ones; `method` ones refuse a keyword name.
const FORMS = {
  js: (n) => [
    `^(?:export\\s+(?:default\\s+)?)?(?:declare\\s+)?(?:abstract\\s+)?(?:async\\s+)?function(?:\\s*\\*\\s*|\\s+)${n}${END}`,
    `^(?:export\\s+(?:default\\s+)?)?(?:declare\\s+)?(?:abstract\\s+)?(?:class|interface|enum|namespace)\\s+${n}${END}`,
    `^(?:export\\s+)?(?:declare\\s+)?const\\s+enum\\s+${n}${END}`,
    `^(?:export\\s+)?(?:declare\\s+)?type\\s+${n}\\s*(?:<.*>)?\\s*=`,
    `^(?:export\\s+)?(?:declare\\s+)?(?:const|let|var)\\s+${n}\\s*[=:;]`,
    { method: `^${JS_MODIFIERS}#?${n}\\s*(?:<[^()]*>)?\\s*\\([^()]*\\)\\s*(?::[^{]*)?\\{\\s*$` },
    `^${JS_MODIFIERS}#?${n}\\??\\s*(?:=(?!=)|:)\\s*(?:async\\s+)?(?:function${END}|\\([^()]*\\)\\s*=>|[${WORD}]+\\s*=>)`,
  ],
  dart: (n) => [
    `^(?:(?:abstract|sealed|base|final|interface|mixin)\\s+)*(?:class|mixin|enum|typedef|extension\\s+type|extension)\\s+${n}${END}`,
    `^(?:(?:static|late|external)\\s+)*(?:final|const|var)\\s+(?:${TYPE}\\s+)?${n}\\s*[=;]`,
    { method: `^(?:(?:static|external|factory|abstract)\\s+)*(?:${TYPE}\\s+)?(?:(?:get|set)\\s+)?${n}\\s*(?:<[^()]*>)?\\s*\\([^()]*\\)\\s*(?:async\\*?|sync\\*)?\\s*(?:\\{|=>)` },
    `^(?:(?:static|external|abstract)\\s+)*(?:${TYPE}\\s+)?get\\s+${n}\\s*(?:\\{|=>)`,
  ],
  php: (n) => [
    `^(?:(?:abstract|final|readonly)\\s+)*(?:class|interface|trait|enum)\\s+${n}${END}`,
    `^(?:(?:public|private|protected|static|abstract|final)\\s+)*function\\s+&?\\s*${n}\\s*\\(`,
    `^(?:(?:public|private|protected|final)\\s+)*const\\s+(?:[\\p{L}_\\\\][${WORD}\\\\]*\\s+)?${n}\\s*=`,
    `^define\\(\\s*(['"])${n}\\1`,
    `^(?:public|private|protected|var)(?:\\s+(?:static|readonly))*(?:\\s+\\??[\\p{L}_\\\\][${WORD}\\\\|]*)?\\s+${n}${END}`,
  ],
  py: (n) => [
    `^(?:async\\s+)?def\\s+${n}\\s*\\(`,
    `^class\\s+${n}\\s*[(:]`,
    `^type\\s+${n}\\s*=`,
    { untrimmed: `^${n}\\s*(?::[^=]*)?=(?!=)` },
  ],
  go: (n) => [
    `^func\\s+${n}\\s*[(\\[]`,
    `^func\\s*\\([^()]*\\)\\s*${n}\\s*\\(`,
    `^(?:type|var|const)\\s+${n}${END}`,
  ],
  rs: (n) => [
    `^${RS_VISIBILITY}(?:(?:const|async|unsafe|extern(?:\\s+"[^"]*")?)\\s+)*fn\\s+${n}${END}`,
    `^${RS_VISIBILITY}(?:struct|enum|trait|type|union|mod)\\s+${n}${END}`,
    `^${RS_VISIBILITY}(?:const|static(?:\\s+mut)?)\\s+${n}${END}`,
    `^macro_rules!\\s*${n}${END}`,
  ],
  kt: (n) => [
    `^${KT_MODIFIERS}fun\\s+(?:<[^>]*>\\s*)?(?:[\\p{L}_][${WORD}]*(?:<[^>]*>)?\\??\\.)*${n}\\s*\\(`,
    `^${KT_MODIFIERS}(?:class|interface|object|typealias|fun\\s+interface)\\s+${n}${END}`,
    `^${KT_MODIFIERS}(?:val|var)\\s+${n}${END}`,
  ],
};

// The forms built for the last name asked about, per language: a search asks
// about one name for many lines, so this one entry is all the cache there is.
let built = { name: null, forms: {} };

function formsFor(lang, name) {
  if (built.name !== name) built = { name, forms: {} };
  if (!built.forms[lang]) {
    const keyword = KEYWORDS.has(name);
    built.forms[lang] = FORMS[lang](name.replace(/\$/g, "\\$")).flatMap((form) => {
      if (typeof form === "string") return [{ re: new RegExp(form, "u"), untrimmed: false }];
      if (form.method) return keyword ? [] : [{ re: new RegExp(form.method, "u"), untrimmed: false }];
      return [{ re: new RegExp(form.untrimmed, "u"), untrimmed: true }];
    });
  }
  return built.forms[lang];
}

/** Whether `line`, one line of the file at `path`, looks like where `name` is defined. */
export function isDefinition(line, name, path) {
  const lang = languageOf(path);
  if (!lang || !IS_NAME.test(name)) return false;
  let text = line.trimStart();
  if (ANNOTATIONS[lang]) text = text.replace(ANNOTATIONS[lang], "");
  return formsFor(lang, name).some(({ re, untrimmed }) => re.test(untrimmed ? line : text));
}
