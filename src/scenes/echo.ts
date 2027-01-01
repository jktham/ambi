import { Scene } from "../game/scene";
import { Object } from "../game/object";
import { InstancedUniforms, PhongUniforms, PostEchoUniforms } from "../render/uniforms";
import { Mat4, Vec2, Vec3, Vec4 } from "../lib/vec";
import type { Player } from "../game/player";
import type { Assets } from "../assets/assets";
import { generateTextMesh } from "../assets/generate";

export class EchoScene extends Scene {
	phong = new PhongUniforms();

	constructor() {
		super();

		this.name = "echo";
		this.spawnPos = new Vec3(0, 1.8, 0);

		this.post.uniforms = new PostEchoUniforms();

		this.phong.light.pos = new Vec3(0, 10, 0);

		this.preload = {
			shaders: ["shaders/post/echo.frag.wgsl", "shaders/world/phong.frag.wgsl", "shaders/world/instanced.vert.wgsl"],
			textures: ["textures/colors/white.png"],
			meshes: ["meshes/quad.obj", "meshes/monke.obj", "meshes/uvsphere.obj"],
		};
	}

	async constructorAsync(assets: Assets) {
		this.post.shader = await assets.loadShader("shaders/post/echo.frag.wgsl");
	}

	async init(assets: Assets) {
		let obj = new Object();
		obj.name = "text_hint";
		obj.model = Mat4.transform(new Vec3(0, 2, -2), new Vec3(), 1.0);
		obj.mesh = generateTextMesh(":text1.obj", await assets.loadFont("fonts/noto_outline.fnt"), "[E] to fire pulse", 0.5, "center");
		obj.frag.textures = [await assets.loadTexture("fonts/noto_outline.png")];
		this.objects.push(obj);

		obj = new Object();
		obj.name = "floor";
		obj.mesh = await assets.loadMesh("meshes/quad.obj");
		obj.model = Mat4.transform(new Vec3(), new Vec3(), 20);
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		this.objects.push(obj);

		obj = new Object();
		obj.name = "monke_instanced";
		obj.mesh = await assets.loadMesh("meshes/monke.obj");
		obj.vert.shader = await assets.loadShader("shaders/world/instanced.vert.wgsl");
		obj.vert.uniforms = new InstancedUniforms();
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;

		let count = 1000;
		let range = 100;
		let inst = obj.vert.uniforms as InstancedUniforms;
		inst.instanceCount = count;
		for (let i=0; i<count; i++) {
			let model = Mat4.translate(new Vec3(Math.random()*range - range/2, Math.random()*range - range/2, Math.random()*range - range/2)).mul(Mat4.rotateIntrinsic(new Vec3(Math.random()*2*Math.PI, Math.random()*2*Math.PI, Math.random()*2*Math.PI)));
			inst.models.push(model);
			inst.normals.push(model.inverse().transpose());
		}
		this.objects.push(obj);

		obj = new Object();
		obj.name = "pulse_source";
		obj.mesh = await assets.loadMesh("meshes/uvsphere.obj");
		obj.frag.textures = [await assets.loadTexture("textures/colors/white.png")];
		obj.model = Mat4.transform(new Vec3(0, 10, 0), new Vec3(), 1);
		this.objects.push(obj);
	}

	lastPulseTime = 0;
	async update(time: number, deltaTime: number, player: Player, assets: Assets) {
		let src = this.getObject("pulse_source")!;
		src.model = Mat4.transform(new Vec3(Math.cos(time)*10, 2, Math.sin(time)*10), new Vec3(), 1);
		src.update = true;
		if (this.lastPulseTime == 0 || time - this.lastPulseTime > 1.6) {
			this.sendPulse(src.model.mulVec(new Vec3()), new Vec4(Math.random(), Math.random(), Math.random(), 1), time);
			this.lastPulseTime = time;
		}
	}

	async handleInput(keys: Set<string>, cursor: Vec2, cursorChange: Vec2, time: number, deltaTime: number, player: Player, assets: Assets) {
        player.moveFly(keys, deltaTime);
        player.rotate(cursorChange);
		
		if (keys.has("e")) {
			this.sendPulse(player.position, new Vec4(1, 1, 1, 1), time);
			keys.delete("e");
		}
	}

	sendPulse(origin: Vec3, color: Vec4, time: number) {
		let u = this.post.uniforms as PostEchoUniforms;
		u.pulse_origins.unshift(new Vec3(origin.x, origin.y, origin.z));
		u.pulse_origins.pop();
		u.pulse_times.unshift(time);
		u.pulse_times.pop();
		u.pulse_colors.unshift(color);
		u.pulse_colors.pop();
	}
}