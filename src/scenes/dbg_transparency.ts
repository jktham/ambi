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
			shaders: ["shaders/world/phong.frag.wgsl", "shaders/world/skybox.frag.wgsl"],
			textures: ["textures/default.png", "textures/test_trans.png"],
			meshes: ["meshes/monke.obj", "meshes/uvsphere.obj", "meshes/cube.obj", "meshes/quad.obj"],
		};
	}
	
	async init(assets: Assets) {
		let obj = new Object();
		obj.name = "monke_opaque";
		obj.model = Mat4.transform(new Vec3(-3, 0, 0), new Vec3(), 1);
		obj.mesh = await assets.loadMesh("meshes/monke.obj");
		obj.frag.textures = [await assets.loadTexture("textures/test_trans.png")];
		obj.color = new Vec4(0.8, 0.8, 0.8, 1.0);
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		obj.z_sort = true;
		this.objects.push(obj);

		obj = new Object();
		obj.name = "monke_transparent";
		obj.model = Mat4.transform(new Vec3(0, 0, 0), new Vec3(), 1);
		obj.mesh = await assets.loadMesh("meshes/monke.obj");
		obj.frag.textures = [await assets.loadTexture("textures/default.png")];
		obj.color = new Vec4(0.8, 0.8, 0.8, 0.2);
		obj.cull = 1.0;
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		obj.z_sort = true;
		this.objects.push(obj);

		obj = new Object();
		obj.name = "monke_frontcull";
		obj.model = Mat4.transform(new Vec3(3, 0, 0), new Vec3(), 1);
		obj.mesh = await assets.loadMesh("meshes/monke.obj");
		obj.frag.textures = [await assets.loadTexture("textures/default.png")];
		obj.color = new Vec4(0.8, 0.8, 0.8, 1.0);
		obj.cull = -1.0;
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		obj.z_sort = true;
		this.objects.push(obj);

		obj = new Object();
		obj.name = "sphere_red";
		obj.model = Mat4.transform(new Vec3(-0.5, 3, 0), new Vec3(), 1);
		obj.mesh = await assets.loadMesh("meshes/uvsphere.obj");
		obj.frag.textures = [await assets.loadTexture("textures/default.png")];
		obj.color = new Vec4(1.0, 0.0, 0.0, 0.3);
		obj.cull = 1.0;
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		obj.z_sort = true;
		this.objects.push(obj);

		obj = new Object();
		obj.name = "sphere_blue";
		obj.model = Mat4.transform(new Vec3(0.5, 3, 0), new Vec3(), 1);
		obj.mesh = await assets.loadMesh("meshes/uvsphere.obj");
		obj.frag.textures = [await assets.loadTexture("textures/default.png")];
		obj.color = new Vec4(0.0, 0.0, 1.0, 0.3);
		obj.cull = 1.0;
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		obj.z_sort = true;
		this.objects.push(obj);

		obj = new Object();
		obj.name = "skybox";
		obj.model = Mat4.transform(new Vec3(0, -5, 0), new Vec3(), 20);
		obj.mesh = await assets.loadMesh("meshes/cube.obj");
		obj.frag.textures = [await assets.loadTexture("textures/default.png")];
		obj.color = new Vec4(0.8, 0.8, 0.8, 1.0);
		obj.frag.shader = await assets.loadShader("shaders/world/skybox.frag.wgsl");
		obj.z = 1000.0;
		this.objects.push(obj);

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

	}
}