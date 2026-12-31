import { instantiateScene, meshes, resolutionPresets, scenes, shaderAssets, shaders, textures } from "./constants";
import type { Engine } from "../game/engine";
import { Vec2 } from "../lib/vec";
import { Scene } from "../game/scene";
import { deserializeParam, getField, serializeParam, setField, type ParamTarget, type ParamTargetType, type ParamType } from "./params";
import { engine } from "../main";
import { Uniforms } from "../render/uniforms";

/** </3 */
export class Gui {
	private engine!: Engine;
	private info: HTMLSpanElement = document.getElementById("gui-info")! as HTMLSpanElement;
	private sceneSelect: HTMLSelectElement = document.getElementById("gui-scene-select")! as HTMLSelectElement;
	private noclipSelect: HTMLSelectElement = document.getElementById("gui-noclip-select")! as HTMLSelectElement;
	private resolutionInputX: HTMLInputElement = document.getElementById("gui-resolution-input-x")! as HTMLInputElement;
	private resolutionInputY: HTMLInputElement = document.getElementById("gui-resolution-input-y")! as HTMLInputElement;
	private resolutionSelect: HTMLSelectElement = document.getElementById("gui-resolution-select")! as HTMLSelectElement;
	private fovRange: HTMLInputElement = document.getElementById("gui-fov-range")! as HTMLInputElement;
	private fovInput: HTMLInputElement = document.getElementById("gui-fov-input")! as HTMLInputElement;
	private keyboardInput: HTMLInputElement = document.getElementById("gui-keyboard-input")! as HTMLInputElement;
	private paramsTargetSelect: HTMLSelectElement = document.getElementById("gui-params-target")! as HTMLSelectElement;
	private paramsResetButton: HTMLButtonElement = document.getElementById("gui-params-reset")! as HTMLButtonElement;
	private paramsList: HTMLDivElement = document.getElementById("gui-params-list")! as HTMLDivElement;

	private inputKeyUpHandles: Map<string, number> = new Map();

	constructor(engine: Engine) {
		this.engine = engine;
		
		for (let scene of scenes.keys()) {
			this.sceneSelect.options.add(new Option(scene));
		}
		this.sceneSelect.addEventListener("change", async (e) => {
			let name = (e.target as HTMLSelectElement).value;
			await engine.setScene(await instantiateScene(name, engine.assets));
		});
		this.sceneSelect.addEventListener("keydown", (e) => {
			if (e.key.length == 1 && !e.ctrlKey) {
				e.preventDefault();
			}
		});

		for (let mode of [false, true]) {
			this.noclipSelect.options.add(new Option(mode.toString()));
		}
		this.noclipSelect.addEventListener("change", async (e) => {
			let mode = (e.target as HTMLSelectElement).value;
			engine.player.noclip = mode == "true" ? true : false;
		});
		this.noclipSelect.addEventListener("keydown", (e) => {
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

		this.paramsTargetSelect.addEventListener("change", async (e) => {
			this.reloadParamsList(engine.scene);
		});

		this.paramsResetButton.addEventListener("click", async (e) => {
			let scene = await instantiateScene(this.engine.scene.name, this.engine.assets);
			await this.engine.setScene(scene);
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
			} else if (e.key.toLowerCase() == "n") {
				this.noclipSelect.value = this.noclipSelect.options[(this.noclipSelect.selectedIndex + 1) % this.noclipSelect.options.length].value;
				this.noclipSelect.dispatchEvent(new Event("change"));
			} else if (e.key.toLowerCase() == "m") {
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

	updateNoclipSelect(noclip: boolean) {
		this.noclipSelect.value = noclip.toString();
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

	makeParamRow(target: ParamTarget, targetType: ParamTargetType, field: string, type: ParamType, updateParent: () => void | Promise<void>): HTMLDivElement {
		let row = document.createElement("div");
		let label = document.createElement("span");

		row.className = "row";
		label.textContent = `${field}: `;

		let shortType = type.slice(0, 1);
		if (type.includes("shader") || type.includes("texture") || type.includes("mesh") || type.includes("collider")) {
			shortType = shortType.toUpperCase();
		}
		if (type.includes("vec")) {
			shortType += type.slice(3, 4);
		}
		if (type.includes("mat")) {
			shortType += type.slice(3, 4);
		}
		if (type.includes("[]")) {
			shortType += "[]";
		}
		if (type.includes("?")) {
			shortType += "?";
		}
		label.textContent += shortType;

		const onChange = async (e: Event) => {
			let el = e.target as HTMLInputElement | HTMLSelectElement;
			let val = await deserializeParam(el.value, type, this.engine.assets);
			el.value = serializeParam(val, type);
			setField(target, field, val);
			await updateParent();
			this.reloadParamsList(this.engine.scene);
		}

		if (type.includes("shader")) {
			let select = document.createElement("select");

			let validPaths = shaders;
			if (targetType == "post") {
				validPaths = validPaths.filter(p => p.includes("post/"))
				validPaths = validPaths.filter(p => p.includes(".frag.wgsl"))
			} else {
				validPaths = validPaths.filter(p => p.includes("world/"))
				if (targetType == "vert") {
					validPaths = validPaths.filter(p => p.includes(".vert.wgsl"))
				} else {
					validPaths = validPaths.filter(p => p.includes(".frag.wgsl"))
				}
			}

			for (let p of validPaths) {
				select.options.add(new Option(p));
			}

			select.value = serializeParam(getField(target, field), type);
			select.addEventListener("change", onChange);

			row.appendChild(label);
			row.appendChild(select);
			return row;

		} else {
			let input = document.createElement("input");
			
			if (type.endsWith("?")) {
				input.title += "undefined\n";
			}
			if (type.includes("texture")) {
				input.title += textures.join("\n");
			}
			if (type.includes("mesh") || type.includes("collider")) {
				input.title += meshes.join("\n");
			}

			input.value = serializeParam(getField(target, field), type);
			input.addEventListener("change", onChange);

			row.appendChild(label);
			row.appendChild(input);
			return row;
		}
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

		this.paramsTargetSelect.options.add(new Option(`scene`));
		for (let obj of scene.objects) {
			this.paramsTargetSelect.options.add(new Option(`object ${obj.id} ${obj.name}`));
		}
		this.reloadParamsList(scene);
	}

	reloadParamsList(scene: Scene) {
		this.paramsList.textContent = "";

		if (this.paramsTargetSelect.value.startsWith("scene")) {
			if (scene.params.size > 0) {
				this.paramsList.appendChild(this.makeParamRowHeader("--scene params"));
				for (let [field, [type, action]] of scene.params.entries()) {
					this.paramsList.appendChild(this.makeParamRow(scene, "scene", field, type, 
						async () => {
							if (action == "update") {
								for (let o of scene.objects) o.update = true;
							}
							if (action == "reload") {
								await engine.setScene(scene);
							}
						}
					));
				}
			}
			if (scene.post.params.size > 0) {
				this.paramsList.appendChild(this.makeParamRowHeader("--post params"));
				for (let [field, [type, action]] of scene.post.params.entries()) {
					this.paramsList.appendChild(this.makeParamRow(scene.post, "post", field, type, 
						async () => {
							if (type == "shader") {
								let newUniforms = new (shaderAssets.get(scene.post.shader.path)?.[0] ?? Uniforms)();
								if (scene.post.uniforms.name != newUniforms.name) scene.post.uniforms = newUniforms;
								let newTextures = await Promise.all((shaderAssets.get(scene.post.shader.path)?.[1] ?? []).map(t => engine.assets.loadTexture(t)));
								if (scene.post.textures.length != newTextures.length) scene.post.textures = newTextures;
							}
							if (action == "reload") {
            					await engine.setPost(scene.post);
							}
						}
					));
				}
			}
			if (scene.post.uniforms.params.size > 0) {
				this.paramsList.appendChild(this.makeParamRowHeader("--post uniforms"));
				for (let [field, [type, _action]] of scene.post.uniforms.params.entries()) {
					this.paramsList.appendChild(this.makeParamRow(scene.post.uniforms, "post_uniforms", field, type, 
						() => {
							// post uniforms always update on next frame
						}
					));
				}
			}

		} else {
			let id: number = Number(this.paramsTargetSelect.value.split(" ")[1]);
			let object = scene.objects.find(o => o.id == id);

			if (object == undefined) {
				this.paramsList.appendChild(this.makeParamRowHeader("invalid object"));
				return;
			}

			if (object.params.size > 0) {
				this.paramsList.appendChild(this.makeParamRowHeader("--object params"));
				for (let [field, [type, action]] of object.params.entries()) {
					this.paramsList.appendChild(this.makeParamRow(object, "object", field, type, 
						() => {
							// reload assets
							if (action == "update") {
								object.update = true;
							}
							if (action == "reload") {
								object.reload = true;
								object.update = true;
							}
						}
					));
				}
			}
			if (object.vert.params.size > 0) {
				this.paramsList.appendChild(this.makeParamRowHeader("--vert params"));
				for (let [field, [type, action]] of object.vert.params.entries()) {
					this.paramsList.appendChild(this.makeParamRow(object.vert, "vert", field, type, 
						async () => {
							if (type == "shader") {
								let newUniforms = new (shaderAssets.get(object.vert.shader.path)?.[0] ?? Uniforms)();
								if (object.vert.uniforms.name != newUniforms.name) object.vert.uniforms = newUniforms;
								let newTextures = await Promise.all((shaderAssets.get(object.vert.shader.path)?.[1] ?? []).map(t => engine.assets.loadTexture(t)));
								if (object.vert.textures.length != newTextures.length) object.vert.textures = newTextures;
							}
							if (action == "update") {
								object.update = true;
							}
							if (action == "reload") {
								object.reload = true;
								object.update = true;
							}
						}
					));
				}
			}
			if (object.vert.uniforms.params.size > 0) {
				this.paramsList.appendChild(this.makeParamRowHeader("--vert uniforms"));
				for (let [field, [type, action]] of object.vert.uniforms.params.entries()) {
					this.paramsList.appendChild(this.makeParamRow(object.vert.uniforms, "vert_uniforms", field, type, 
						() => {
							// update uniforms
							if (action == "update") {
								object.update = true;
							}
							if (action == "reload") {
								object.reload = true;
								object.update = true;
							}
						}
					));
				}
			}
			if (object.frag.params.size > 0) {
				this.paramsList.appendChild(this.makeParamRowHeader("--frag params"));
				for (let [field, [type, action]] of object.frag.params.entries()) {
					this.paramsList.appendChild(this.makeParamRow(object.frag, "frag", field, type, 
						async () => {
							if (type == "shader") {
								let newUniforms = new (shaderAssets.get(object.frag.shader.path)?.[0] ?? Uniforms)();
								if (object.frag.uniforms.name != newUniforms.name) object.frag.uniforms = newUniforms;
								let newTextures = await Promise.all((shaderAssets.get(object.frag.shader.path)?.[1] ?? []).map(t => engine.assets.loadTexture(t)));
								if (object.frag.textures.length != newTextures.length) object.frag.textures = newTextures;
							}
							if (action == "update") {
								object.update = true;
							}
							if (action == "reload") {
								object.reload = true;
								object.update = true;
							}
						}
					));
				}
			}
			if (object.frag.uniforms.params.size > 0) {
				this.paramsList.appendChild(this.makeParamRowHeader("--frag uniforms"));
				for (let [field, [type, action]] of object.frag.uniforms.params.entries()) {
					this.paramsList.appendChild(this.makeParamRow(object.frag.uniforms, "frag_uniforms", field, type, 
						() => {
							// update uniforms
							if (action == "update") {
								object.update = true;
							}
							if (action == "reload") {
								object.reload = true;
								object.update = true;
							}
						}
					));
				}
			}
		}
	}

}
