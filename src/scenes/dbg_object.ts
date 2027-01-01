import { Scene } from "../game/scene";
import { Object } from "../game/object";
import { AreaTrigger } from "../game/trigger";
import { InstancedUniforms, PhongUniforms } from "../render/uniforms";
import { Mat4, Vec3 } from "../lib/vec";
import type { Player } from "../game/player";
import type { Assets } from "../assets/assets";

export class DebugObjectScene extends Scene {
	phong = new PhongUniforms();

	constructor() {
		super();

		this.name = "dbg_object";

		this.preload = {
			shaders: ["shaders/world/phong.frag.wgsl", "shaders/world/instanced.vert.wgsl"],
			textures: ["textures/default.png", "textures/house.jpg"],
			meshes: ["meshes/monke.obj", "meshes/quad.json"],
			colliders: ["meshes/monke.obj"],
			bboxes: ["meshes/monke.obj"],
		};
	}
	
	async init(assets: Assets) {
		let obj = new Object();
		obj.name = "rotating_gimbal";
		obj.model = Mat4.translate(new Vec3(0, 1, -1.5));
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		this.objects.push(obj);

		obj = new Object();
		obj.name = "bobbing_gimbal";
		obj.model = Mat4.translate(new Vec3(-1, 0, -2));
		this.objects.push(obj);

		obj = new Object();
		obj.name = "monke";
		obj.model = Mat4.translate(new Vec3(1, 0, -2));
		obj.mesh = await assets.loadMesh("meshes/monke.obj");
		obj.collider = await assets.loadCollider("meshes/monke.obj");
		obj.frag.textures = [await assets.loadTexture("textures/default.png")];
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		obj.mask = 200;
		this.objects.push(obj);


		obj = new Object();
		obj.name = "orbit_monke";
		obj.parent = this.objects[0];
		obj.model = Mat4.translate(new Vec3(10, 0, 0));
		obj.mesh = await assets.loadMesh("meshes/monke.obj");
		obj.frag.textures = [await assets.loadTexture("textures/default.png")];
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		this.objects.push(obj);

		obj = new Object();
		obj.name = "orbit_monke_child";
		obj.parent = this.objects[3];
		obj.model = Mat4.translate(new Vec3(0, 0, -4));
		obj.mesh = await assets.loadMesh("meshes/monke.obj");
		obj.frag.textures = [await assets.loadTexture("textures/default.png")];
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
		obj.mask = 100;

		let count = 1000;
		let range = 100;
		(obj.vert.uniforms as InstancedUniforms).instanceCount = count;
		for (let i=0; i<count; i++) {
			let model = Mat4.translate(new Vec3(Math.random()*range - range/2, Math.random()*range - range/2, Math.random()*range - range/2)).mul(Mat4.rotateIntrinsic(new Vec3(Math.random()*2*Math.PI, Math.random()*2*Math.PI, Math.random()*2*Math.PI)));
			(obj.vert.uniforms as InstancedUniforms).models.push(model);
			(obj.vert.uniforms as InstancedUniforms).normals.push(model.inverse().transpose());
		}
		this.objects.push(obj);

		obj = new Object();
		obj.name = "house_quad";
		obj.model = Mat4.transform(new Vec3(-5, -5, -10), new Vec3(), 10);
		obj.mesh = await assets.loadMesh("meshes/quad.json");
		obj.frag.textures = [await assets.loadTexture("textures/house.jpg")];
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		this.objects.push(obj);

		this.triggers = [];
		let t = new AreaTrigger();
		t.bbox = await assets.loadBbox("meshes/monke.obj");
		t.onEnter = () => console.log("enter");
		t.onLeave = () => console.log("leave");
		this.triggers.push(t);

	}

	async update(time: number, deltaTime: number, player: Player, assets: Assets) {
		this.objects[0].model = this.objects[0].model.mul(Mat4.rotateIntrinsic(new Vec3(0, 0, deltaTime)));
		this.objects[0].update = true;
		this.objects[1].model = Mat4.translate(new Vec3(-1, 0, -2)).mul(Mat4.translate(new Vec3(0, 1, 0).mul(Math.sin(time))));
		this.objects[1].update = true;
		this.objects[3].model = this.objects[3].model.mul(Mat4.rotateIntrinsic(new Vec3(0, deltaTime, 0)));
		this.objects[3].update = true;
		this.objects[4].update = true;

		let monke = this.getObject("monke_instanced")!;
		let monkeUniforms = monke.vert.uniforms as InstancedUniforms;
		for (let i=0; i<monkeUniforms.instanceCount; i++) {
			let model = monkeUniforms.models[i].mul(Mat4.rotateIntrinsic(new Vec3(deltaTime, deltaTime, deltaTime)));
			monkeUniforms.models[i] = model;
			monkeUniforms.normals[i] = model.inverse().transpose();
		}
		monke.update = true;

		let lightPos = new Vec3(Math.cos(time)*10, 10, Math.sin(time)*10);
		this.phong.light.pos = lightPos;
		for (let obj of this.objects) {
			obj.update = true;
		}

		if (time > 3 && this.getObjects("added_after_init").length == 0) {
			let obj = new Object();
			obj.name = "monke_late";
			obj.tags = ["added_after_init"];
			obj.model = Mat4.transform(new Vec3(-5, -5, -10), new Vec3(), 1);
			obj.mesh = await assets.loadMesh("meshes/monke.obj");
			obj.collider = await assets.loadCollider("meshes/monke.obj");
			obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
			obj.frag.uniforms = this.phong;
			this.objects.push(obj);
		}
	}
}