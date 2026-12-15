import { cameraModes, type CameraMode } from "./player";
import { instantiateScene, resolutionPresets, scenes } from "./presets";
import type { Engine } from "./engine";
import { Vec2 } from "./vec";
import { Scene } from "./scene";
import { deserializeParam, getField, serializeParam, setField, updateParent, type ParamParent, type ParamParentType, type ParamTarget, type ParamTargetType, type ParamType } from "./params";

/** </3 */
export class Gui {
	private engine!: Engine;
	private info: HTMLSpanElement = document.getElementById("gui-info")! as HTMLSpanElement;
	private sceneSelect: HTMLSelectElement = document.getElementById("gui-scene-select")! as HTMLSelectElement;
	private cameraModeSelect: HTMLSelectElement = document.getElementById("gui-camera-mode-select")! as HTMLSelectElement;
	private resolutionInputX: HTMLInputElement = document.getElementById("gui-resolution-input-x")! as HTMLInputElement;
	private resolutionInputY: HTMLInputElement = document.getElementById("gui-resolution-input-y")! as HTMLInputElement;
	private resolutionSelect: HTMLSelectElement = document.getElementById("gui-resolution-select")! as HTMLSelectElement;
	private fovRange: HTMLInputElement = document.getElementById("gui-fov-range")! as HTMLInputElement;
	private fovInput: HTMLInputElement = document.getElementById("gui-fov-input")! as HTMLInputElement;
	private keyboardInput: HTMLInputElement = document.getElementById("gui-keyboard-input")! as HTMLInputElement;
	private paramsTargetSelect: HTMLSelectElement = document.getElementById("gui-params-target")! as HTMLSelectElement;
	private paramsList: HTMLDivElement = document.getElementById("gui-params-list")! as HTMLDivElement;

	private inputKeyUpHandles: Map<string, number> = new Map();

	constructor(engine: Engine) {
		this.engine = engine;
		
		for (let scene of scenes.keys()) {
			this.sceneSelect.options.add(new Option(scene));
		}
		this.sceneSelect.addEventListener("change", async (e) => {
			let name = (e.target as HTMLSelectElement).value;
			await engine.setScene(instantiateScene(name));
		});
		this.sceneSelect.addEventListener("keydown", (e) => {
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

	makeParamRow(parent: ParamParent, parentType: ParamParentType, target: ParamTarget, targetType: ParamTargetType, field: string, type: ParamType): HTMLDivElement {
		let row = document.createElement("div");
		let label = document.createElement("span");
		let input = document.createElement("input");
		row.className = "row";

		label.textContent = `${field}: ${type}`;
		input.value = serializeParam(getField(target, field), type);
		input.addEventListener("change", async e => {
			let val = await deserializeParam(input.value, type, this.engine.assets);
			input.value = serializeParam(val, type);
			setField(target, field, val);
			await updateParent(this.engine, parent, parentType, target, targetType, val, field, type);
			this.reloadParamsList(this.engine.scene);
		});

		row.appendChild(label);
		row.appendChild(input);
		return row;
	}

	makeParamRowHeader(title: string): HTMLDivElement {
		let row = document.createElement("div");
		let label = document.createElement("span");
		row.className = "row";

		row.textContent = title;

		row.appendChild(label);
		return row;
	}

	updateParamsTargetSelect(scene: Scene) {
		this.paramsTargetSelect.textContent = "";

		this.paramsTargetSelect.options.add(new Option(`scene ${scene.name}`));
		for (let obj of scene.objects) {
			this.paramsTargetSelect.options.add(new Option(`obj ${obj.id}`));
		}
		this.reloadParamsList(scene);

		this.paramsTargetSelect.addEventListener("change", async (e) => {
			this.reloadParamsList(scene);
		});
	}

	reloadParamsList(scene: Scene) {
		this.paramsList.textContent = "";

		if (this.paramsTargetSelect.value.startsWith("scene")) {
			this.paramsList.appendChild(this.makeParamRowHeader("scene params: " + scene.name));
			for (let [field, type] of scene.params.entries()) {
				this.paramsList.appendChild(this.makeParamRow(scene, "scene", scene, "scene", field, type));
			}
			this.paramsList.appendChild(this.makeParamRowHeader("post params: " + scene.post.shader.path));
			for (let [field, type] of scene.post.params.entries()) {
				this.paramsList.appendChild(this.makeParamRow(scene, "scene", scene.post, "post", field, type));
			}
			this.paramsList.appendChild(this.makeParamRowHeader("post uniform params: " + scene.post.uniforms.name));
			for (let [field, type] of scene.post.uniforms.params.entries()) {
				this.paramsList.appendChild(this.makeParamRow(scene, "scene", scene.post.uniforms, "post_uniforms", field, type));
			}

		} else {
			let id: number = Number(this.paramsTargetSelect.value.split(" ")[1]);
			let object = scene.objects.find(o => o.id == id);

			if (object == undefined) {
				this.paramsList.appendChild(this.makeParamRowHeader("invalid object"));
				return;
			}

			this.paramsList.appendChild(this.makeParamRowHeader("object params: " + object.id));
			for (let [field, type] of object.params.entries()) {
				this.paramsList.appendChild(this.makeParamRow(object, "object", object, "object", field, type));
			}
			this.paramsList.appendChild(this.makeParamRowHeader("vert params: " + object.vert.shader.path));
			for (let [field, type] of object.vert.params.entries()) {
				this.paramsList.appendChild(this.makeParamRow(object, "object", object.vert, "vert", field, type));
			}
			this.paramsList.appendChild(this.makeParamRowHeader("vert uniform params: " + object.vert.uniforms.name));
			for (let [field, type] of object.vert.uniforms.params.entries()) {
				this.paramsList.appendChild(this.makeParamRow(object, "object", object.vert.uniforms, "vert_uniforms", field, type));
			}
			this.paramsList.appendChild(this.makeParamRowHeader("frag params: " + object.frag.shader.path));
			for (let [field, type] of object.frag.params.entries()) {
				this.paramsList.appendChild(this.makeParamRow(object, "object", object.frag, "frag", field, type));
			}
			this.paramsList.appendChild(this.makeParamRowHeader("frag uniform params: " + object.frag.uniforms.name));
			for (let [field, type] of object.frag.uniforms.params.entries()) {
				this.paramsList.appendChild(this.makeParamRow(object, "object", object.frag.uniforms, "frag_uniforms", field, type));
			}
		}
	}

}
