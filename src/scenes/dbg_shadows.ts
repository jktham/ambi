import { Scene } from "../game/scene";
import { Object } from "../game/object";
import { Mat4, Vec3, Vec4 } from "../lib/vec";
import type { Player } from "../game/player";
import { Camera } from "../game/camera";
import { PhongUniforms } from "../render/uniforms";
import type { Assets } from "../assets/assets";

export class DebugShadowsScene extends Scene {
	phong = new PhongUniforms();
	shadow_bias = 0.000005;

	constructor() {
		super();

		this.name = "dbg_shadows";
		this.spawnPos = new Vec3(0, -2, 6);
		
		this.shadowCamera = new Camera();
		this.shadowCamera!.fov = 80.0;
		this.shadowCamera!.near = 0.01;
		this.shadowCamera!.far = 100.0;

		this.preload = {
			shaders: ["shaders/world/phong_shadow.frag.wgsl", "shaders/world/skybox.frag.wgsl"],
			textures: ["textures/test_trans2.png", "textures/default.png"],
			meshes: ["meshes/cube.obj", "meshes/monke.obj", "meshes/quad.obj"],
		};
	}

	async init(assets: Assets) {
		let obj = new Object();
		obj.name = "cube_left";
		obj.model = Mat4.transform(new Vec3(-4, -2, 0), new Vec3(), 1);
		obj.mesh = await assets.loadMesh("meshes/cube.obj");
		obj.frag.textures = [await assets.loadTexture("textures/test_trans2.png"), await assets.loadTexture("$shadowmap")];
		obj.color = new Vec4(0.8, 0.8, 0.8, 1.0);
		obj.frag.shader = await assets.loadShader("shaders/world/phong_shadow.frag.wgsl");
		obj.frag.uniforms = this.phong;
		obj.frag.config.x = this.shadow_bias;
		obj.z_sort = true;
		this.objects.push(obj);

		obj = new Object();
		obj.name = "cube_center";
		obj.model = Mat4.transform(new Vec3(0, -4, 0), new Vec3(), 1);
		obj.mesh = await assets.loadMesh("meshes/cube.obj");
		obj.frag.textures = [await assets.loadTexture("textures/default.png"), await assets.loadTexture("$shadowmap")];
		obj.color = new Vec4(0.8, 0.8, 0.8, 1.0);
		obj.frag.shader = await assets.loadShader("shaders/world/phong_shadow.frag.wgsl");
		obj.frag.uniforms = this.phong;
		obj.frag.config.x = this.shadow_bias;
		obj.z_sort = true;
		this.objects.push(obj);

		obj = new Object();
		obj.name = "monke_right";
		obj.model = Mat4.transform(new Vec3(4, -2, 0), new Vec3(), 1);
		obj.mesh = await assets.loadMesh("meshes/monke.obj");
		obj.frag.textures = [await assets.loadTexture("textures/default.png"), await assets.loadTexture("$shadowmap")];
		obj.color = new Vec4(0.8, 0.8, 0.8, 1.0);
		obj.frag.shader = await assets.loadShader("shaders/world/phong_shadow.frag.wgsl");
		obj.frag.uniforms = this.phong;
		obj.frag.config.x = this.shadow_bias;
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
		obj.shadows = false;
		this.objects.push(obj);

		obj = new Object();
		obj.name = "floor";
		obj.model = Mat4.transform(new Vec3(0, -5, 0), new Vec3(), 10);
		obj.mesh = await assets.loadMesh("meshes/quad.obj");
		obj.frag.textures = [await assets.loadTexture("textures/default.png"), await assets.loadTexture("$shadowmap")];
		obj.color = new Vec4(0.8, 0.8, 0.8, 1.0);
		obj.frag.shader = await assets.loadShader("shaders/world/phong_shadow.frag.wgsl");
		obj.frag.uniforms = this.phong;
		obj.frag.config.x = this.shadow_bias;
		obj.z = 900.0;
		this.objects.push(obj);
	}

	async update(time: number, deltaTime: number, player: Player, assets: Assets) {
		let lightPos = new Vec3(20*Math.cos(time/2), 20, 20*Math.sin(time/2));
		this.phong.light.pos = lightPos;
		for (let obj of this.objects) {
			obj.update = true;
		}

		this.shadowCamera!.model = Mat4.translate(lightPos).mul(Mat4.lookIn(lightPos.negate()));
		this.shadowCamera!.updateMatrices();

	}
}