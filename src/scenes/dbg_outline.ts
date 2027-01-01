import { Scene } from "../game/scene";
import { Object } from "../game/object";
import { PhongUniforms, PostOutlineUniforms } from "../render/uniforms";
import { Mat4, Vec2, Vec3, Vec4 } from "../lib/vec";
import type { Player } from "../game/player";
import type { Assets } from "../assets/assets";

export class DebugOutlineScene extends Scene {
	phong = new PhongUniforms();

	constructor() {
		super();

		this.name = "dbg_outline";
		this.resolution = new Vec2(1920, 1080);
		this.spawnPos = new Vec3(0, 0, 5);

		let postUniforms = new PostOutlineUniforms();
		postUniforms.scale[0] = 2;
		postUniforms.scale[1] = 1;
		postUniforms.scale[2] = 2;
		postUniforms.scale[3] = 8;
		postUniforms.mode[0] = 1;
		postUniforms.mode[1] = 1;
		postUniforms.color[1] = new Vec4(1, 0, 0, 1);
		postUniforms.color[2] = new Vec4(0, 1, 0, 1);
		postUniforms.color[3] = new Vec4(0, 0, 1, 1);
		this.post.uniforms = postUniforms;

		this.preload = {
			shaders: ["shaders/post/outline.frag.wgsl", "shaders/world/phong.frag.wgsl"],
			textures: ["textures/default.png"],
			meshes: ["meshes/monke.obj", "meshes/cube.obj", "meshes/quad.obj"],
		};
	}

	async constructorAsync(assets: Assets) {
		this.post.shader = await assets.loadShader("shaders/post/outline.frag.wgsl");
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
		obj.name = "monke_rotate";
		obj.tags = ["rotate"];
		obj.model = Mat4.transform(new Vec3(0, 3, 0), new Vec3(), 1);
		obj.mesh = await assets.loadMesh("meshes/monke.obj");
		obj.frag.textures = [await assets.loadTexture("textures/default.png")];
		obj.color = new Vec4(0.5, 0.5, 0.5, 0.0);
		obj.mask = 4;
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
		
		for (let obj of this.getObjects("rotate")) {
			obj.model = Mat4.rotateIntrinsic(new Vec3(0, 1, 0).mul(deltaTime)).mul(obj.model);
			obj.update = true;
		}

	}
}