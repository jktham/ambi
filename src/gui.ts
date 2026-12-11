import { cameraModes, type CameraMode } from "./player";
import { postShaders, resolutionPresets, scenes } from "./presets";
import type { Engine } from "./engine";
import { Uniforms } from "./uniforms";
import { Vec2 } from "./vec";
import type { FragShaderPath, ShaderPath, TexturePath } from "./assets";

/** </3 */
export class Gui {
	private info: HTMLSpanElement = document.getElementById("gui-info")! as HTMLSpanElement;
	private sceneSelect: HTMLSelectElement = document.getElementById("gui-scene-select")! as HTMLSelectElement;
	private postSelect: HTMLSelectElement = document.getElementById("gui-post-select")! as HTMLSelectElement;
	private cameraModeSelect: HTMLSelectElement = document.getElementById("gui-camera-mode-select")! as HTMLSelectElement;
	private resolutionInputX: HTMLInputElement = document.getElementById("gui-resolution-input-x")! as HTMLInputElement;
	private resolutionInputY: HTMLInputElement = document.getElementById("gui-resolution-input-y")! as HTMLInputElement;
	private resolutionSelect: HTMLSelectElement = document.getElementById("gui-resolution-select")! as HTMLSelectElement;
	private fovRange: HTMLInputElement = document.getElementById("gui-fov-range")! as HTMLInputElement;
	private fovInput: HTMLInputElement = document.getElementById("gui-fov-input")! as HTMLInputElement;
	private keyboardInput: HTMLInputElement = document.getElementById("gui-keyboard-input")! as HTMLInputElement;

	private inputKeyUpHandles: Map<string, number> = new Map();

	constructor(engine: Engine) {
		for (let scene of scenes.keys()) {
			this.sceneSelect.options.add(new Option(scene));
		}
		this.sceneSelect.addEventListener("change", async (e) => {
			await engine.setScene((e.target as HTMLSelectElement).value);
		});
		this.sceneSelect.addEventListener("keydown", (e) => {
			if (e.key.length == 1 && !e.ctrlKey) {
				e.preventDefault();
			}
		});
		for (let postShader of postShaders.keys()) {
			this.postSelect.options.add(new Option(postShader));
		}
		this.postSelect.addEventListener("change", async (e) => {
			let value = (e.target as HTMLSelectElement).value as FragShaderPath | "scene";
			await engine.setPost(value, (postShaders.get(value)?.[0] ?? new Uniforms()), postShaders.get(value)?.[1] ?? []); // TODO
		});
		this.postSelect.addEventListener("keydown", (e) => {
			if (e.key.length == 1 && !e.ctrlKey) {
				e.preventDefault();
			}
		});

		for (let mode of cameraModes) {
			this.cameraModeSelect.options.add(new Option(mode));
		}
		this.cameraModeSelect.addEventListener("change", async (e) => {
			let mode = (e.target as HTMLSelectElement).value as CameraMode;
			engine.setCameraMode(mode);
		});
		this.cameraModeSelect.addEventListener("keydown", (e) => {
			if (e.key.length == 1 && !e.ctrlKey) {
				e.preventDefault();
			}
		});

		[this.resolutionInputX, this.resolutionInputY].map(i => i.addEventListener("change", async (e) => {
			let resolution = new Vec2(Math.max(1, Number(this.resolutionInputX.value) || 1), Math.max(1, Number(this.resolutionInputY.value) || 1));
			await engine.setResolution(resolution);
		}));

		this.resolutionSelect.options.add(new Option("custom", ""));
		for (let [k, v] of resolutionPresets) {
			this.resolutionSelect.options.add(new Option(k, v));
		}
		this.resolutionSelect.addEventListener("change", async (e) => {
			if (this.resolutionSelect.value == "") return;
			let data = this.resolutionSelect.value.split("x").map(Number);
			let resolution = new Vec2(data[0], data[1]);
			await engine.setResolution(resolution);
		});
		this.resolutionSelect.addEventListener("keydown", (e) => {
			if (e.key.length == 1 && !e.ctrlKey) {
				e.preventDefault();
			}
		});

		this.fovRange.value = engine.player.camera.fov.toString();
		this.fovInput.value = engine.player.camera.fov.toString();
		this.fovRange.addEventListener("input", (e) => {
			let value = Number((e.target as HTMLInputElement).value);
			this.fovInput.value = value.toString();
			engine.player.camera.fov = value;
		});
		this.fovInput.addEventListener("input", (e) => {
			let value = Number((e.target as HTMLInputElement).value);
			this.fovRange.value = value.toString();
			engine.player.camera.fov = value;
		});

		this.keyboardInput.addEventListener("input", (e) => {
			let key = (e.target as HTMLInputElement).value.toLowerCase();
			let shift = (e.target as HTMLInputElement).value != key;
			(e.target as HTMLInputElement).value = "";

			dispatchEvent(new KeyboardEvent("keydown", {key: key}));

			let handle = this.inputKeyUpHandles.get(key);
			if (handle) {
				clearTimeout(handle);
			}
			this.inputKeyUpHandles.set(key, setTimeout(() => {
				dispatchEvent(new KeyboardEvent("keyup", {key: key}));
			}, 500));

			if (shift) {
				dispatchEvent(new KeyboardEvent("keydown", {key: "shift"}));

				let handle = this.inputKeyUpHandles.get("shift");
				if (handle) {
					clearTimeout(handle);
				}
				this.inputKeyUpHandles.set("shift", setTimeout(() => {
					dispatchEvent(new KeyboardEvent("keyup", {key: "shift"}));
				}, 500));
			}
		});

		addEventListener("keydown", async (e) => {
			if ((e.target as HTMLElement).nodeName == "INPUT") {
				return;
			}
			if (!isNaN(Number(e.key)) && Number(e.key) < this.sceneSelect.options.length && e.key != " ") {
				this.sceneSelect.value = this.sceneSelect.options[Number(e.key)].value;
				this.sceneSelect.dispatchEvent(new Event("change"));
			} else if (e.key.toLowerCase() == "p") {
				this.postSelect.value = this.postSelect.options[(this.postSelect.selectedIndex + 1) % this.postSelect.options.length].value;
				this.postSelect.dispatchEvent(new Event("change"));
			} else if (e.key.toLowerCase() == "m") {
				this.cameraModeSelect.value = this.cameraModeSelect.options[(this.cameraModeSelect.selectedIndex + 1) % this.cameraModeSelect.options.length].value;
				this.cameraModeSelect.dispatchEvent(new Event("change"));
			} else if (e.key.toLowerCase() == "n") {
				this.sceneSelect.value = this.sceneSelect.options[(this.sceneSelect.selectedIndex + 1) % this.sceneSelect.options.length].value;
				this.sceneSelect.dispatchEvent(new Event("change"));
			}
		});
	}

	updateInfoText(text: string) {
		this.info.innerHTML = text.replace("\n", "<br>");
	}

	updateSceneSelect(name: string) {
		this.sceneSelect.value = name;
	}

	updatePostSelect(currentShaderPath: ShaderPath | "scene", sceneShader: ShaderPath, uniforms: Uniforms, texturePaths: TexturePath[]) {
		this.postSelect.value = currentShaderPath;
		if (currentShaderPath == "scene") {
			this.postSelect.options[0].label = `scene (${sceneShader})`;
		}
	}

	updateCameraModeSelect(cameraMode: CameraMode) {
		this.cameraModeSelect.value = cameraMode;
	}

	updateResolutionInput(resolution: Vec2) {
		this.resolutionInputX.value = resolution.x.toString();
		this.resolutionInputY.value = resolution.y.toString();
		let res = `${resolution.x}x${resolution.y}`;
		if ([...resolutionPresets.values()].includes(res)) {
			this.resolutionSelect.value = res;
		} else {
			this.resolutionSelect.value = "";
		}
		
	}

}
