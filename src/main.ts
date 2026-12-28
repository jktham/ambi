import { Engine } from "./game/engine";
import { instantiateScene } from "./gui/constants";

/** jank: check if in dev mode, to disable gzip compression */
export const DEV = import.meta.url.includes("5173");

const canvas = document.getElementById("canvas") as HTMLCanvasElement;
const params = new URLSearchParams(window.location.search);

export const engine = new Engine(canvas);
await engine.run(await instantiateScene(params.get("scene") || "pier", engine.assets));
