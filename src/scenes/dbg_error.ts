import { Scene } from "../game/scene";
import { Object } from "../game/object";
import { PhongUniforms } from "../render/uniforms";
import { Mat4, Vec3, Vec4 } from "../lib/vec";
import type { Player } from "../game/player";
import type { Assets } from "../assets/assets";

export class DebugErrorScene extends Scene {
	phong = new PhongUniforms();

	constructor() {
		super();

		this.name = "dbg_error";
		this.spawnPos = new Vec3(0, 0, 5);

		this.phong.light.pos = new Vec3(0, 10, 0);

		this.preload = {
			shaders: ["shaders/world/phong.frag.wgsl", "shaders/world/skybox.frag.wgsl", "shaders/world/err_shader.frag.glsl" as any],
			textures: ["textures/default.png", "textures/err_texture.png"],
			meshes: ["meshes/cube.obj", "meshes/err_mesh.obj", "meshes/quad.obj"],
			colliders: ["meshes/err_collider.obj"],
		};
	}
	
	async init(assets: Assets) {
		let obj = new Object();
		obj.name = "cube_err_intercept";
		obj.model = Mat4.transform(new Vec3(-9, 0, 0), new Vec3(), 1);
		obj.mesh = await assets.loadMesh("meshes/cube.obj");
		obj.frag.textures = [await assets.loadTexture("$framebuffer" as any)]; // unintercepted
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		this.objects.push(obj);

		obj = new Object();
		obj.name = "cube_err_texture";
		obj.model = Mat4.transform(new Vec3(-6, 0, 0), new Vec3(), 1);
		obj.mesh = await assets.loadMesh("meshes/cube.obj");
		obj.frag.textures = [await assets.loadTexture("textures/err_texture.png")]; // does not exist
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		this.objects.push(obj);

		obj = new Object();
		obj.name = "cube_err_mesh";
		obj.model = Mat4.transform(new Vec3(-3, 0, 0), new Vec3(), 1);
		obj.mesh = await assets.loadMesh("meshes/err_mesh.obj"); // does not exist
		obj.frag.textures = [await assets.loadTexture("textures/default.png")];
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		this.objects.push(obj);

		obj = new Object();
		obj.name = "cube_err_dynamic";
		obj.model = Mat4.transform(new Vec3(-3, 0, 0), new Vec3(), 1);
		obj.mesh = await assets.loadMesh(":err_dynamic" as any); // does not exist
		obj.frag.textures = [await assets.loadTexture("textures/default.png")];
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		this.objects.push(obj);

		obj = new Object();
		obj.name = "cube_center";
		obj.model = Mat4.transform(new Vec3(0, 0, 0), new Vec3(), 1);
		obj.mesh = await assets.loadMesh("meshes/cube.obj");
		obj.frag.textures = [await assets.loadTexture("textures/default.png")];
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		this.objects.push(obj);

		obj = new Object();
		obj.name = "cube_right";
		obj.model = Mat4.transform(new Vec3(3, 0, 0), new Vec3(), 1);
		obj.mesh = await assets.loadMesh("meshes/cube.obj");
		obj.frag.textures = [await assets.loadTexture("textures/default.png")];
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		this.objects.push(obj);

		obj = new Object();
		obj.name = "cube_err_collider";
		obj.model = Mat4.transform(new Vec3(6, 0, 0), new Vec3(), 1);
		obj.mesh = await assets.loadMesh("meshes/cube.obj");
		obj.collider = await assets.loadCollider("meshes/err_collider.obj"); // does not exist
		obj.frag.textures = [await assets.loadTexture("textures/default.png")];
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		this.objects.push(obj);

		obj = new Object();
		obj.name = "cube_err_shader";
		obj.model = Mat4.transform(new Vec3(9, 0, 0), new Vec3(), 1);
		obj.mesh = await assets.loadMesh("meshes/cube.obj");
		obj.frag.textures = [await assets.loadTexture("textures/default.png")];
		obj.frag.shader = await assets.loadShader("shaders/world/err_shader.frag.glsl" as any); // invalid type, does not exist
		obj.frag.uniforms = this.phong;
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