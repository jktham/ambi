import { Scene } from "../game/scene";
import { Object } from "../game/object";
import { PhongUniforms } from "../render/uniforms";
import { Mat4, Vec2, Vec3, Vec4 } from "../lib/vec";
import type { Player } from "../game/player";
import type { Assets } from "../assets/assets";
import { generateTextMesh } from "../assets/generate";

export class DebugTextScene extends Scene {
	phong = new PhongUniforms();

	constructor() {
		super();

		this.name = "dbg_text";
		this.spawnPos = new Vec3(0, 0, 5);

		this.phong.light.pos = new Vec3(0, 10, 0);

		this.preload = {
			shaders: ["shaders/world/phong.frag.wgsl", "shaders/world/skybox.frag.wgsl"],
			textures: ["textures/default.png", "fonts/arial.png", "fonts/arial_outline.png", "fonts/noto_outline.png"],
			meshes: ["meshes/quad_v.obj", "meshes/cube.obj", "meshes/quad.obj", ":abc.obj"],
			fonts: ["fonts/arial.fnt", "fonts/arial_outline.fnt", "fonts/noto_outline.fnt"],
		};
	}
	
	async init(assets: Assets) {
		let arial = await assets.loadFont("fonts/arial.fnt");
		let text1 = generateTextMesh(":text1.obj", arial, "abc\ndef-_ Y,X,\n+!?<>:)\nXYZ", 1, "left");

		let arial_outline = await assets.loadFont("fonts/arial_outline.fnt");
		let text2 = generateTextMesh(":text2.obj", arial_outline, "abc\ndef-_ Y,X,\n+!?<>:)\nXYZ", 1, "center");

		let noto_outline = await assets.loadFont("fonts/noto_outline.fnt");
		let text3 = generateTextMesh(":text3.obj", noto_outline, "abc\ndef-_ Y,X,\n+!?<>:)\nXYZ", 1, "right");

		let obj = new Object();
		obj.name = "panel_arial_notex";
		obj.model = Mat4.transform(new Vec3(-7.5, 0, -5), new Vec3(), 2);
		obj.mesh = await assets.loadMesh("meshes/quad_v.obj");
		obj.frag.textures = [await assets.loadTexture("textures/default.png")];
		obj.uv_scale = new Vec2(0.25, 0.25);
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		this.objects.push(obj);

		obj = new Object();
		obj.name = "text_arial_notex";
		obj.model = Mat4.transform(new Vec3(-9.5, 2, -4.99), new Vec3(), 1);
		obj.mesh = text1;
		obj.frag.textures = [await assets.loadTexture("textures/default.png")];
		this.objects.push(obj);

		obj = new Object();
		obj.name = "gimbal_arial_notex";
		obj.model = Mat4.transform(new Vec3(-9.5, 2, -4.99), new Vec3(), 1);
		obj.mesh = await assets.loadMesh("meshes/gimbal.obj");
		this.objects.push(obj);


		obj = new Object();
		obj.name = "panel_arial";
		obj.model = Mat4.transform(new Vec3(-2.5, 0, -5), new Vec3(), 2);
		obj.mesh = await assets.loadMesh("meshes/quad_v.obj");
		obj.frag.textures = [await assets.loadTexture("textures/default.png")];
		obj.uv_scale = new Vec2(0.25, 0.25);
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		this.objects.push(obj);

		obj = new Object();
		obj.name = "text_arial";
		obj.model = Mat4.transform(new Vec3(-4.5, 2, -4.99), new Vec3(), 1);
		obj.mesh = text1;
		obj.frag.textures = [await assets.loadTexture("fonts/arial.png")];
		this.objects.push(obj);

		obj = new Object();
		obj.name = "gimbal_arial";
		obj.model = Mat4.transform(new Vec3(-4.5, 2, -4.99), new Vec3(), 1);
		obj.mesh = await assets.loadMesh("meshes/gimbal.obj");
		this.objects.push(obj);


		obj = new Object();
		obj.name = "panel_arial_outline";
		obj.model = Mat4.transform(new Vec3(2.5, 0, -5), new Vec3(), 2);
		obj.mesh = await assets.loadMesh("meshes/quad_v.obj");
		obj.frag.textures = [await assets.loadTexture("textures/default.png")];
		obj.uv_scale = new Vec2(0.25, 0.25);
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		this.objects.push(obj);

		obj = new Object();
		obj.name = "text_arial_outline";
		obj.model = Mat4.transform(new Vec3(2.5, 2, -4.99), new Vec3(), 1);
		obj.mesh = text2;
		obj.frag.textures = [await assets.loadTexture("fonts/arial_outline.png")];
		this.objects.push(obj);

		obj = new Object();
		obj.name = "gimbal_arial_outline";
		obj.model = Mat4.transform(new Vec3(2.5, 2, -4.99), new Vec3(), 1);
		obj.mesh = await assets.loadMesh("meshes/gimbal.obj");
		this.objects.push(obj);


		obj = new Object();
		obj.name = "panel_noto_outline";
		obj.model = Mat4.transform(new Vec3(7.5, 0, -5), new Vec3(), 2);
		obj.mesh = await assets.loadMesh("meshes/quad_v.obj");
		obj.frag.textures = [await assets.loadTexture("textures/default.png")];
		obj.uv_scale = new Vec2(0.25, 0.25);
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		this.objects.push(obj);

		obj = new Object();
		obj.name = "text_noto_outline";
		obj.model = Mat4.transform(new Vec3(9.5, 2, -4.99), new Vec3(), 1);
		obj.mesh = text3;
		obj.frag.textures = [await assets.loadTexture("fonts/noto_outline.png")];
		this.objects.push(obj);

		obj = new Object();
		obj.name = "gimbal_noto_outline";
		obj.model = Mat4.transform(new Vec3(9.5, 2, -4.99), new Vec3(), 1);
		obj.mesh = await assets.loadMesh("meshes/gimbal.obj");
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