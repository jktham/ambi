import { Scene } from "../game/scene";
import { Object } from "../game/object";
import { PhongUniforms } from "../render/uniforms";
import { Mat4, Vec2, Vec3, Vec4 } from "../lib/vec";
import type { Player } from "../game/player";
import type { Assets, MeshPath, ShaderPath, TexturePath } from "../assets/assets";
import { generateTextMesh } from "../assets/generate";
import { engine } from "../main";

export class DebugReloadScene extends Scene {
	phong = new PhongUniforms();

	index = 0;

	constructor() {
		super();

		this.name = "dbg_reload";
		this.spawnPos = new Vec3(0, 0, 5);

		this.phong.light.pos = new Vec3(0, 10, 0);

		this.preload = {
			shaders: ["shaders/world/skybox.frag.wgsl", "shaders/world/base.frag.wgsl", "shaders/world/rainbow.frag.wgsl"],
			textures: ["textures/default.png", "textures/house.jpg", "textures/materials/brick.jpg", "textures/error.png", "fonts/noto_outline.png"],
			meshes: ["meshes/quad.obj", "meshes/cube.obj", "meshes/monke.obj", "meshes/icosphere.obj"],
			fonts: ["fonts/noto_outline.fnt"]
		};
	}

	reset() {
		this.objects = [];
		this.triggers = [];
		this.index = 0;
	}
	
	async init(assets: Assets) {
		let obj = new Object();
		obj.name = "text_hint";
		obj.tags = ["lookat"];
		obj.model = Mat4.transform(new Vec3(0, 2, 0), new Vec3(), 1.0);
		obj.mesh = generateTextMesh(":text1.obj", await assets.loadFont("fonts/noto_outline.fnt"), "[E] to cycle assets", 0.5, "center");
		obj.frag.textures = [await assets.loadTexture("fonts/noto_outline.png")];
		this.objects.push(obj);

		assets.meshes.set(obj.mesh.path, obj.mesh);

		obj = new Object();
		obj.name = "cube_reload";
		obj.tags = ["reload"];
		obj.model = Mat4.transform(new Vec3(0, 0, 0), new Vec3(), 1.0);
		obj.mesh = await assets.loadMesh("meshes/cube.obj");
		obj.frag.textures = [await assets.loadTexture("textures/default.png")];
		this.objects.push(obj);

		// skybox
		obj = new Object();
		obj.name = "skybox";
		obj.model = Mat4.transform(new Vec3(0, -5, 0), new Vec3(), 100);
		obj.mesh = await assets.loadMesh("meshes/cube.obj");
		obj.frag.textures = [await assets.loadTexture("textures/default.png")];
		obj.color = new Vec4(0.8, 0.8, 0.8, 1.0);
		obj.frag.shader = await assets.loadShader("shaders/world/skybox.frag.wgsl");
		obj.z = 1000.0;
		this.objects.push(obj);

		// floor
		obj = new Object();
		obj.name = "floor";
		obj.model = Mat4.transform(new Vec3(0, -5, 0), new Vec3(), 10);
		obj.mesh = await assets.loadMesh("meshes/quad.obj");
		obj.frag.textures = [await assets.loadTexture("textures/default.png")];
		obj.color = new Vec4(0.8, 0.8, 0.8, 1.0);
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		obj.z = 900.0;
		this.objects.push(obj);
	}

	async update(time: number, deltaTime: number, player: Player, assets: Assets) {
		for (let obj of this.getObjects("lookat")) {
			let dir = obj.model.translation().mul(new Vec3(1, 0, 1)).sub(player.position.mul(new Vec3(1, 0, 1)));
			obj.model = Mat4.translate(obj.model.translation()).mul(Mat4.lookIn(dir));
			obj.update = true;
		}
	}

	async handleInput(keys: Set<string>, cursor: Vec2, cursorChange: Vec2, time: number, deltaTime: number, player: Player, assets: Assets) {
        player.moveFly(keys, deltaTime);
        player.rotate(cursorChange);
		
		if (keys.has("e")) {
			this.index++;
			let meshes: MeshPath[] = ["meshes/cube.obj", "meshes/monke.obj", "meshes/icosphere.obj"];
			let textures: TexturePath[] = ["textures/default.png", "textures/house.jpg", "textures/materials/brick.jpg", "textures/error.png"];
			let shaders: ShaderPath[] = ["shaders/world/base.frag.wgsl", "shaders/world/rainbow.frag.wgsl"];

			for (let obj of this.getObjects("reload")) {
				obj.mesh = await assets.loadMesh(meshes[this.index % meshes.length]);
				obj.frag.textures[0] = await assets.loadTexture(textures[this.index % textures.length]);
				obj.frag.shader = await assets.loadShader(shaders[this.index % shaders.length]);
				obj.reload = true;
			}

			engine.gui.reloadParamsList(this);
			keys.delete("e");
		}
	}
}