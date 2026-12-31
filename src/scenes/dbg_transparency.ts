import { Scene } from "../game/scene";
import { Object } from "../game/object";
import { PhongUniforms } from "../render/uniforms";
import { Mat4, Vec3, Vec4 } from "../lib/vec";
import type { Player } from "../game/player";
import type { Assets } from "../assets/assets";

export class DebugTransparencyScene extends Scene {
	phong = new PhongUniforms();

	constructor() {
		super();

		this.name = "dbg_transparency";
		this.spawnPos = new Vec3(0, 0, 5);

		this.phong.light.pos = new Vec3(0, 10, 0);

		this.preload = {
			shaders: ["world/phong.frag.wgsl", "world/skybox.frag.wgsl"],
			textures: ["default.png", "test_trans.png"],
			meshes: ["monke.obj", "uvsphere.obj", "cube.obj", "quad.obj"],
		};
	}
	
	async init(assets: Assets) {
		let obj = new Object();
		obj.name = "monke_opaque";
		obj.model = Mat4.transform(new Vec3(-3, 0, 0), new Vec3(), 1);
		obj.mesh = await assets.loadMesh("monke.obj");
		obj.frag.textures = [await assets.loadTexture("test_trans.png")];
		obj.color = new Vec4(0.8, 0.8, 0.8, 1.0);
		obj.frag.shader = await assets.loadShader("world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		obj.z_sort = true;
		this.objects.push(obj);

		obj = new Object();
		obj.name = "monke_transparent";
		obj.model = Mat4.transform(new Vec3(0, 0, 0), new Vec3(), 1);
		obj.mesh = await assets.loadMesh("monke.obj");
		obj.frag.textures = [await assets.loadTexture("default.png")];
		obj.color = new Vec4(0.8, 0.8, 0.8, 0.2);
		obj.cull = 1.0;
		obj.frag.shader = await assets.loadShader("world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		obj.z_sort = true;
		this.objects.push(obj);

		obj = new Object();
		obj.name = "monke_frontcull";
		obj.model = Mat4.transform(new Vec3(3, 0, 0), new Vec3(), 1);
		obj.mesh = await assets.loadMesh("monke.obj");
		obj.frag.textures = [await assets.loadTexture("default.png")];
		obj.color = new Vec4(0.8, 0.8, 0.8, 1.0);
		obj.cull = -1.0;
		obj.frag.shader = await assets.loadShader("world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		obj.z_sort = true;
		this.objects.push(obj);

		obj = new Object();
		obj.name = "sphere_red";
		obj.model = Mat4.transform(new Vec3(-0.5, 3, 0), new Vec3(), 1);
		obj.mesh = await assets.loadMesh("uvsphere.obj");
		obj.frag.textures = [await assets.loadTexture("default.png")];
		obj.color = new Vec4(1.0, 0.0, 0.0, 0.3);
		obj.cull = 1.0;
		obj.frag.shader = await assets.loadShader("world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		obj.z_sort = true;
		this.objects.push(obj);

		obj = new Object();
		obj.name = "sphere_blue";
		obj.model = Mat4.transform(new Vec3(0.5, 3, 0), new Vec3(), 1);
		obj.mesh = await assets.loadMesh("uvsphere.obj");
		obj.frag.textures = [await assets.loadTexture("default.png")];
		obj.color = new Vec4(0.0, 0.0, 1.0, 0.3);
		obj.cull = 1.0;
		obj.frag.shader = await assets.loadShader("world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		obj.z_sort = true;
		this.objects.push(obj);

		obj = new Object();
		obj.name = "skybox";
		obj.model = Mat4.transform(new Vec3(0, -5, 0), new Vec3(), 20);
		obj.mesh = await assets.loadMesh("cube.obj");
		obj.frag.textures = [await assets.loadTexture("default.png")];
		obj.color = new Vec4(0.8, 0.8, 0.8, 1.0);
		obj.frag.shader = await assets.loadShader("world/skybox.frag.wgsl");
		obj.z = 1000.0;
		this.objects.push(obj);

		obj = new Object();
		obj.name = "floor";
		obj.model = Mat4.transform(new Vec3(0, -5, 0), new Vec3(), 10);
		obj.mesh = await assets.loadMesh("quad.obj");
		obj.frag.textures = [await assets.loadTexture("default.png")];
		obj.color = new Vec4(0.8, 0.8, 0.8, 1.0);
		obj.frag.shader = await assets.loadShader("world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		obj.z = 900.0;
		this.objects.push(obj);
	}

	async update(time: number, deltaTime: number, player: Player, assets: Assets) {

	}
}