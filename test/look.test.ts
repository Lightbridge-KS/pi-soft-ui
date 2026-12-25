// The look is written on markup that is Pi Roam's: a part it renames would lose its style without a word. Every
// attribute and class name the styles select must still be drawn by Pi Roam, by its design system, or by the plugin.
import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import { findPackageJSON } from "node:module";
import { dirname, join } from "node:path";
import { it } from "node:test";

const root = join(import.meta.dirname, "..");
const piRoam = packageFolder("@earendil-works/pi-roam");
const elanorStyles = readFileSync(join(packageFolder("@earendil-works/elanor-react"), "dist/elanor.min.css"), "utf8");
const styles = textOf(root, "src/**/*.css").replaceAll(/\/\*.*?\*\//gs, "");
const drawn = textOf(root, "src/**/*.tsx") + textOf(piRoam, "plugins/**/*.{ts,tsx}") + elanorStyles;

it("selects only attributes that something draws", () => {
	const names = new Set(Array.from(styles.matchAll(/\[(data-[a-z-]+)/g), ([, name]) => name ?? ""));
	assert.ok(names.size > 40, `found ${names.size} attributes`);
	const gone = [...names].filter((name) => !new RegExp(`\\b${name}(?![a-z-])`).test(drawn));
	assert.deepEqual(gone, []);
});

it("selects only classes that Pi Roam's and Elanor's modules have", () => {
	const names = new Set(Array.from(styles.matchAll(/\[class\*="([^"]+)"/g), ([, name]) => name ?? ""));
	assert.ok(names.size > 10, `found ${names.size} classes`);
	assert.deepEqual(
		[...names].filter((name) => !inElanor(name) && !inPiRoam(name)),
		[],
	);
});

/** `modal-module_popup`: a class of Elanor's, before its hash. */
function inElanor(name: string): boolean {
	return elanorStyles.includes(`.${name}__`);
}

/** `_make_step_kindIcon`: the class `kindIcon` of a `make-step.module.css` among Pi Roam's plugins. */
function inPiRoam(name: string): boolean {
	const [, file, local] = /^_(\w+)_([a-zA-Z]+)$/.exec(name) ?? [];
	if (file === undefined) return false;
	const text = textOf(piRoam, `plugins/**/${file.replaceAll("_", "-")}.module.css`);
	return new RegExp(`\\.${local}\\b`).test(text);
}

function textOf(folder: string, pattern: string): string {
	return globSync(pattern, { cwd: folder })
		.map((file) => readFileSync(join(folder, file), "utf8"))
		.join("\n");
}

/** The folder of a package this one develops against. */
function packageFolder(name: string): string {
	const manifest = findPackageJSON(name, import.meta.url);
	assert.ok(manifest, `${name} is not installed`);
	return dirname(manifest);
}
