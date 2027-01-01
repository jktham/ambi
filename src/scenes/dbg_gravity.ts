import { Scene } from "../game/scene";
import { Object } from "../game/object";
import { Mat4, Vec2, Vec3 } from "../lib/vec";
import type { Player } from "../game/player";
import { PhongUniforms } from "../render/uniforms";
import type { Assets } from "../assets/assets";
import { rad } from "../lib/math";

export class DebugGravityScene extends Scene {
	phong = new PhongUniforms();

	constructor() {
		super();

		this.name = "dbg_gravity";
		this.spawnPos = new Vec3(0, 2.0, 6);
	
		this.phong.light.pos = new Vec3(600, 1000, 400);

		this.preload = {
			shaders: ["shaders/world/phong.frag.wgsl", "shaders/world/skybox.frag.wgsl"],
			textures: ["textures/default.png"],
			meshes: ["meshes/cube.obj", "meshes/quad.obj"],
			colliders: ["meshes/cube.obj", "meshes/quad.obj"],
		};
	}

	async init(assets: Assets) {
		// walls
		let obj = new Object();
		obj.name = "wall_back";
		obj.model = Mat4.transform(new Vec3(-10, 2, -15), new Vec3(0, 0, 0), new Vec3(5, 2, 1));
		obj.mesh = await assets.loadMesh("meshes/quad_v.obj");
		obj.collider = await assets.loadCollider("meshes/quad_v.obj");
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		this.objects.push(obj);

		obj = new Object();
		obj.name = "wall_left";
		obj.model = Mat4.transform(new Vec3(-15, 2, -10), new Vec3(0, rad(90), 0), new Vec3(5, 2, 1));
		obj.mesh = await assets.loadMesh("meshes/quad_v.obj");
		obj.collider = await assets.loadCollider("meshes/quad_v.obj");
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		this.objects.push(obj);

		// cubes
		obj = new Object();
		obj.name = "step_0";
		obj.model = Mat4.transform(new Vec3(5, 0, -10), new Vec3(), new Vec3(1, 1, 1));
		obj.mesh = await assets.loadMesh("meshes/cube.obj");
		obj.collider = await assets.loadCollider("meshes/cube.obj");
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		this.objects.push(obj);

		obj = new Object();
		obj.name = "step_1";
		obj.model = Mat4.transform(new Vec3(10, 1.6, -10), new Vec3(), new Vec3(1, 1, 1));
		obj.mesh = await assets.loadMesh("meshes/cube.obj");
		obj.collider = await assets.loadCollider("meshes/cube.obj");
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		this.objects.push(obj);

		obj = new Object();
		obj.name = "step_2";
		obj.model = Mat4.transform(new Vec3(15, 3.2, -10), new Vec3(), new Vec3(1, 1, 1));
		obj.mesh = await assets.loadMesh("meshes/cube.obj");
		obj.collider = await assets.loadCollider("meshes/cube.obj");
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		this.objects.push(obj);

		// ramps
		obj = new Object();
		obj.name = "ramp_30";
		obj.model = Mat4.transform(new Vec3(5, 1, 0), new Vec3(rad(30), 0, 0), new Vec3(1, 1, 4));
		obj.mesh = await assets.loadMesh("meshes/cube.obj");
		obj.collider = await assets.loadCollider("meshes/cube.obj");
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		this.objects.push(obj);

		obj = new Object();
		obj.name = "ramp_46";
		obj.model = Mat4.transform(new Vec3(10, 1, 0), new Vec3(rad(46), 0, 0), new Vec3(1, 1, 4));
		obj.mesh = await assets.loadMesh("meshes/cube.obj");
		obj.collider = await assets.loadCollider("meshes/cube.obj");
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		this.objects.push(obj);

		obj = new Object();
		obj.name = "ramp_80";
		obj.model = Mat4.transform(new Vec3(15, 3, 0), new Vec3(rad(80), 0, 0), new Vec3(1, 1, 4));
		obj.mesh = await assets.loadMesh("meshes/cube.obj");
		obj.collider = await assets.loadCollider("meshes/cube.obj");
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		this.objects.push(obj);

		// shapes
		obj = new Object();
		obj.name = "monke";
		obj.model = Mat4.transform(new Vec3(-5, 2, 0), new Vec3(0, 0, 0), new Vec3(1, 1, 1));
		obj.mesh = await assets.loadMesh("meshes/monke.obj");
		obj.collider = await assets.loadCollider("meshes/monke.obj");
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		this.objects.push(obj);

		obj = new Object();
		obj.name = "sphere";
		obj.model = Mat4.transform(new Vec3(-10, 2, 0), new Vec3(0, 0, 0), new Vec3(1, 1, 1));
		obj.mesh = await assets.loadMesh("meshes/uvsphere.obj");
		obj.collider = await assets.loadCollider("meshes/uvsphere.obj");
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		this.objects.push(obj);

		// floor, skybox
		obj = new Object();
		obj.name = "floor";
		obj.model = Mat4.transform(new Vec3(0, 0, 0), new Vec3(), 20);
		obj.mesh = await assets.loadMesh("meshes/quad.obj");
		obj.collider = await assets.loadCollider("meshes/quad.obj");
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		this.objects.push(obj);

		obj = new Object();
		obj.name = "skybox";
		obj.model = Mat4.transform(new Vec3(0, 0, 0), new Vec3(), 200);
		obj.mesh = await assets.loadMesh("meshes/cube.obj");
		obj.frag.shader = await assets.loadShader("shaders/world/skybox.frag.wgsl");
		this.objects.push(obj);
	}

	async update(time: number, deltaTime: number, player: Player, assets: Assets) {
		if (player.position.y < -100) {
			player.position = player.position.add(new Vec3(0, 200, 0));
		}
	}

	async handleInput(keys: Set<string>, cursor: Vec2, cursorChange: Vec2, time: number, deltaTime: number, player: Player, assets: Assets) {
        player.moveWalk(keys, deltaTime, this.objects, this.gravity);
        player.rotate(cursorChange);
	}
}