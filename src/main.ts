import { Engine } from "./engine";
import { instantiateScene } from "./gui_values";

const canvas = document.getElementById("canvas") as HTMLCanvasElement;
const params = new URLSearchParams(window.location.search);

export const engine = new Engine(canvas);
engine.run(instantiateScene(params.get("scene") || "pier"));
