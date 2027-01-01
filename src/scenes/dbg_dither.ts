import { Scene } from "../game/scene";
import { Object } from "../game/object";
import { PhongUniforms, PostDitherUniforms } from "../render/uniforms";
import { Mat4, Vec2, Vec3, Vec4 } from "../lib/vec";
import type { Player } from "../game/player";
import type { Assets } from "../assets/assets";

export class DebugDitherScene extends Scene {
	phong = new PhongUniforms();

	constructor() {
		super();

		this.name = "dbg_dither";
		this.resolution = new Vec2(320, 180);
		this.spawnPos = new Vec3(0, 0, 5);

		this.post.uniforms = new PostDitherUniforms();

		this.preload = {
			shaders: ["shaders/post/dither.frag.wgsl", "shaders/world/phong.frag.wgsl"],
			textures: ["textures/noise/blue_0.png", "textures/default.png"],
			meshes: ["meshes/monke.obj", "meshes/cube.obj", "meshes/quad.obj"],
		};
	}

	async constructorAsync(assets: Assets) {
		this.post.shader = await assets.loadShader("shaders/post/dither.frag.wgsl");
		this.post.textures = [await assets.loadTexture("textures/noise/blue_0.png")];
	}
	
	async init(assets: Assets) {
		let obj = new Object();
		obj.name = "monke_left";
		obj.model = Mat4.transform(new Vec3(-3, 0, 0), new Vec3(), 1);
		obj.mesh = await assets.loadMesh("meshes/monke.obj");
		obj.frag.textures = [await assets.loadTexture("textures/default.png")];
		obj.color = new Vec4(0.5, 0.5, 0.5, 1.0);
		obj.mask = 1;
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		this.objects.push(obj);

		obj = new Object();
		obj.name = "monke_center";
		obj.model = Mat4.transform(new Vec3(0, 0, 0), new Vec3(), 1);
		obj.mesh = await assets.loadMesh("meshes/monke.obj");
		obj.frag.textures = [await assets.loadTexture("textures/default.png")];
		obj.color = new Vec4(0.5, 0.5, 0.5, 1.0);
		obj.mask = 2;
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		this.objects.push(obj);

		obj = new Object();
		obj.name = "monke_right";
		obj.model = Mat4.transform(new Vec3(3, 0, 0), new Vec3(), 1);
		obj.mesh = await assets.loadMesh("meshes/monke.obj");
		obj.frag.textures = [await assets.loadTexture("textures/default.png")];
		obj.color = new Vec4(0.5, 0.5, 0.5, 1.0);
		obj.mask = 3;
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		this.objects.push(obj);

		obj = new Object();
		obj.name = "skybox";
		obj.model = Mat4.transform(new Vec3(0, -5, 0), new Vec3(), 20);
		obj.mesh = await assets.loadMesh("meshes/cube.obj");
		obj.frag.textures = [await assets.loadTexture("textures/default.png")];
		obj.color = new Vec4(0.5, 0.5, 0.5, 1.0);
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		this.objects.push(obj);

		obj = new Object();
		obj.name = "floor";
		obj.model = Mat4.transform(new Vec3(0, -5, 0), new Vec3(), 10);
		obj.mesh = await assets.loadMesh("meshes/quad.obj");
		obj.frag.textures = [await assets.loadTexture("textures/default.png")];
		obj.color = new Vec4(0.5, 0.5, 0.5, 1.0);
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		this.objects.push(obj);
	}

	async update(time: number, deltaTime: number, player: Player, assets: Assets) {
		let lightPos = new Vec3(20*Math.cos(time/2), 60, 20*Math.sin(time/2));
		this.phong.light.pos = lightPos;
		for (let obj of this.objects) {
			obj.update = true;
		}

	}
}