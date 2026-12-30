import { Scene } from "../game/scene";
import { Object } from "../game/object";
import { PhongUniforms } from "../render/uniforms";
import { Mat4, Vec2, Vec3, Vec4 } from "../lib/vec";
import type { Player } from "../game/player";
import type { Assets } from "../assets/assets";
import { clamp, rad } from "../lib/math";
import { generateTextMesh } from "../assets/generate";

export class DebugRotationScene extends Scene {
	phong = new PhongUniforms();

	constructor() {
		super();

		this.name = "dbg_rotation";
		this.spawnPos = new Vec3(0, 0, 5);

		this.phong.light.pos = new Vec3(0, 10, 0);

		this.preload = {
			shaders: ["world/skybox.frag.wgsl", "world/phong.frag.wgsl"],
			textures: ["default.png", "fonts/noto_outline.png"],
			meshes: ["gimbal.obj", "cube.obj", "quad.obj"],
			fonts: ["noto_outline.fnt"],
		};
	}
	
	async init(assets: Assets) {
		let obj = new Object();
		obj.model = Mat4.transform(new Vec3(0, -2, 0), new Vec3(), 1.0);
		obj.mesh = generateTextMesh(":text1.obj", await assets.loadFont("noto_outline.fnt"), "[E] to shoot projectile", 0.5, "center");
		obj.frag.textures = [await assets.loadTexture("fonts/noto_outline.png")];
		this.objects.push(obj);

		obj = new Object();
		obj.tags = ["static"];
		obj.model = Mat4.transform(new Vec3(-6, 0, 0), new Vec3(), 1.0);
		obj.mesh = await assets.loadMesh("gimbal.obj");
		obj.frag.textures = [await assets.loadTexture("default.png")];
		this.objects.push(obj);

		obj = new Object();
		obj.model = Mat4.transform(new Vec3(-6, 2, 0), new Vec3(), 1.0);
		obj.mesh = generateTextMesh(":text2.obj", await assets.loadFont("noto_outline.fnt"), "static", 0.5, "center");
		obj.frag.textures = [await assets.loadTexture("fonts/noto_outline.png")];
		this.objects.push(obj);

		obj = new Object();
		obj.tags = ["intrinsic"];
		obj.model = Mat4.transform(new Vec3(-3, 0, 0), new Vec3(), 1.0);
		obj.mesh = await assets.loadMesh("gimbal.obj");
		obj.frag.textures = [await assets.loadTexture("default.png")];
		this.objects.push(obj);

		obj = new Object();
		obj.model = Mat4.transform(new Vec3(-3, 2, 0), new Vec3(), 1.0);
		obj.mesh = generateTextMesh(":text3.obj", await assets.loadFont("noto_outline.fnt"), "intrinsic", 0.5, "center");
		obj.frag.textures = [await assets.loadTexture("fonts/noto_outline.png")];
		this.objects.push(obj);

		obj = new Object();
		obj.tags = ["extrinsic"];
		obj.model = Mat4.transform(new Vec3(0, 0, 0), new Vec3(), 1.0);
		obj.mesh = await assets.loadMesh("gimbal.obj");
		obj.frag.textures = [await assets.loadTexture("default.png")];
		this.objects.push(obj);

		obj = new Object();
		obj.model = Mat4.transform(new Vec3(0, 2, 0), new Vec3(), 1.0);
		obj.mesh = generateTextMesh(":text4.obj", await assets.loadFont("noto_outline.fnt"), "extrinsic", 0.5, "center");
		obj.frag.textures = [await assets.loadTexture("fonts/noto_outline.png")];
		this.objects.push(obj);

		obj = new Object();
		obj.tags = ["heading"];
		obj.model = Mat4.transform(new Vec3(3, 0, 0), new Vec3(), 1.0);
		obj.mesh = await assets.loadMesh("gimbal.obj");
		obj.frag.textures = [await assets.loadTexture("default.png")];
		this.objects.push(obj);

		obj = new Object();
		obj.model = Mat4.transform(new Vec3(3, 2, 0), new Vec3(), 1.0);
		obj.mesh = generateTextMesh(":text5.obj", await assets.loadFont("noto_outline.fnt"), "heading", 0.5, "center");
		obj.frag.textures = [await assets.loadTexture("fonts/noto_outline.png")];
		this.objects.push(obj);

		obj = new Object();
		obj.tags = ["lookat"];
		obj.model = Mat4.transform(new Vec3(6, 0, 0), new Vec3(), 1.0);
		obj.mesh = await assets.loadMesh("gimbal.obj");
		obj.frag.textures = [await assets.loadTexture("default.png")];
		this.objects.push(obj);

		obj = new Object();
		obj.model = Mat4.transform(new Vec3(6, 2, 0), new Vec3(), 1.0);
		obj.mesh = generateTextMesh(":text6.obj", await assets.loadFont("noto_outline.fnt"), "lookat", 0.5, "center");
		obj.frag.textures = [await assets.loadTexture("fonts/noto_outline.png")];
		this.objects.push(obj);

		// skybox
		obj = new Object();
		obj.model = Mat4.transform(new Vec3(0, -5, 0), new Vec3(), 100);
		obj.mesh = await assets.loadMesh("cube.obj");
		obj.frag.textures = [await assets.loadTexture("default.png")];
		obj.color = new Vec4(0.8, 0.8, 0.8, 1.0);
		obj.frag.shader = await assets.loadShader("world/skybox.frag.wgsl");
		obj.z = 1000.0;
		this.objects.push(obj);

		// floor
		obj = new Object();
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
		let projectiles = this.getObjects("projectile");
		for (let obj of projectiles) {
			obj.model = obj.model.mul(Mat4.translate(new Vec3(0, 0, -1).mul(30.0 * deltaTime)));
			let d = clamp(obj.lifetime!, 0.0, 1.0);
			obj.color = Vec4.splat(d);
			obj.update = true;
		}

		let intrinsic = this.getObject("intrinsic")!;
		intrinsic.model = Mat4.translate(intrinsic.model.translation()).mul(Mat4.rotateIntrinsic(new Vec3(rad(45), rad(45*time), rad(Math.sin(time*100)*10))));
		intrinsic.update = true;

		let extrinsic = this.getObject("extrinsic")!;
		extrinsic.model = Mat4.translate(extrinsic.model.translation()).mul(Mat4.rotateExtrinsic(new Vec3(rad(45), rad(45*time), rad(Math.sin(time*100)*10))));
		extrinsic.update = true;

		let heading = this.getObject("heading")!;
		heading.model = Mat4.translate(heading.model.translation()).mul(Mat4.rotateHeading(new Vec3(rad(45), rad(45*time), rad(Math.sin(time*100)*10))));
		heading.update = true;

		let lookat = this.getObject("lookat")!;
		let dir = player.position.sub(lookat.model.translation());
		lookat.model = Mat4.translate(lookat.model.translation()).mul(Mat4.lookIn(dir));
		lookat.update = true;

		// test decompose identity
		for (let obj of this.objects) {
			obj.model = Mat4.transform(...obj.model.decompose());
		}

	}

	async handleInput(keys: Set<string>, cursor: Vec2, cursorChange: Vec2, time: number, deltaTime: number, player: Player, assets: Assets) {
        player.moveFly(keys, deltaTime);
        player.rotate(cursorChange);
		
		if (keys.has("e")) {
			let obj = new Object();
			obj.tags = ["projectile"];
			obj.lifetime = 3.0;
			obj.model = player.camera.model.mul(Mat4.transform(new Vec3(0, 0, -2), new Vec3(), 0.5));
			obj.mesh = await assets.loadMesh("gimbal.obj");
			obj.frag.textures = [await assets.loadTexture("default.png")];
			this.objects.push(obj);

			// activeKeys.delete("e");
		}
		
	}
}