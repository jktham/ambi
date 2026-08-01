import { Scene } from "../scene";
import { Object } from "../object";
import { PhongUniforms } from "../uniforms";
import { Mat4, Vec3, Vec4 } from "../vec";
import type { Player } from "../player";
import { Trigger } from "../trigger";
import { Bbox } from "../bbox";
import type { Assets } from "../assets";

export class DebugTriggerScene extends Scene {
	phong = new PhongUniforms();

	constructor() {
		super();

		this.name = "dbg_trigger";
		this.spawnPos = new Vec3(0, 0, 5);

		this.phong.light.pos = new Vec3(0, 10, 0);

		this.preload = {
			shaders: ["world/phong.frag.wgsl", "world/skybox.frag.wgsl"],
			textures: ["default.png"],
			meshes: ["cube.obj", "monke.obj", "quad.obj"],
			bboxes: ["cube.obj", "monke.obj"],
		};
	}
	
	async init(assets: Assets) {
		// simple cube, manual bbox
		let obj = new Object();
		obj.tags = ["1"];
		obj.model = Mat4.transform(new Vec3(-3, 0, 0), new Vec3(), 1);
		obj.mesh = await assets.loadMesh("cube.obj");
		obj.textures = [await assets.loadTexture("default.png")];
		obj.color = new Vec4(0.2, 0.2, 0.8, 0.5);
		obj.fragShader = await assets.loadShader("world/phong.frag.wgsl");
		obj.fragUniforms = this.phong;
		obj.z_sort = true;
		this.objects.push(obj);

		let trg = new Trigger();
		trg.bbox = new Bbox([new Vec3(-3, 0, 0).sub(new Vec3(1, 1, 1)), new Vec3(-3, 0, 0).add(new Vec3(1, 1, 1))]);
		trg.onEnter = () => {
			let target = this.getObject("1")!;
			target.color = new Vec4(0.2, 0.8, 0.2, 0.5);
			target.update = true;
		}
		trg.onLeave = () => {
			let target = this.getObject("1")!;
			target.color = new Vec4(0.8, 0.2, 0.2, 0.5);
			target.update = true;
		}
		this.triggers.push(trg);

		// mesh, mesh bbox
		obj = new Object();
		obj.tags = ["2"];
		obj.model = Mat4.transform(new Vec3(0, 0, 0), new Vec3(), 1);
		obj.mesh = await assets.loadMesh("monke.obj");
		obj.textures = [await assets.loadTexture("default.png")];
		obj.color = new Vec4(0.2, 0.2, 0.8, 0.5);
		obj.fragShader = await assets.loadShader("world/phong.frag.wgsl");
		obj.fragUniforms = this.phong;
		obj.z_sort = true;
		this.objects.push(obj);

		trg = new Trigger();
		trg.bbox = await assets.loadBbox("monke.obj");
		trg.model = obj.model;
		trg.onEnter = () => {
			let target = this.getObject("2")!;
			target.color = new Vec4(0.2, 0.8, 0.2, 0.5);
			target.update = true;
		}
		trg.onLeave = () => {
			let target = this.getObject("2")!;
			target.color = new Vec4(0.8, 0.2, 0.2, 0.5);
			target.update = true;
		}
		this.triggers.push(trg);

		// transformed cube, mesh bbox
		obj = new Object();
		obj.tags = ["3"];
		obj.model = Mat4.transform(new Vec3(3, 0, 0), new Vec3(Math.PI / 4.0, Math.PI / 4.0, Math.PI / 4.0), 0.6);
		obj.mesh = await assets.loadMesh("cube.obj");
		obj.textures = [await assets.loadTexture("default.png")];
		obj.color = new Vec4(0.2, 0.2, 0.8, 0.5);
		obj.fragShader = await assets.loadShader("world/phong.frag.wgsl");
		obj.fragUniforms = this.phong;
		obj.z_sort = true;
		this.objects.push(obj);

		trg = new Trigger();
		trg.bbox = await assets.loadBbox(obj.mesh.path);
		trg.model = obj.model;
		trg.onEnter = () => {
			let target = this.getObject("3")!;
			target.color = new Vec4(0.2, 0.8, 0.2, 0.5);
			target.update = true;
		}
		trg.onLeave = () => {
			let target = this.getObject("3")!;
			target.color = new Vec4(0.8, 0.2, 0.2, 0.5);
			target.update = true;
		}
		this.triggers.push(trg);

		// moving
		obj = new Object();
		obj.tags = ["4"];
		obj.model = Mat4.transform(new Vec3(0, 0, -5), new Vec3(), 1);
		obj.mesh = await assets.loadMesh("cube.obj");
		obj.collider = await assets.loadCollider("cube.obj");
		obj.textures = [await assets.loadTexture("default.png")];
		obj.color = new Vec4(0.2, 0.2, 0.8, 0.5);
		obj.fragShader = await assets.loadShader("world/phong.frag.wgsl");
		obj.fragUniforms = this.phong;
		obj.z_sort = true;
		this.objects.push(obj);

		trg = new Trigger();
		trg.bbox = await assets.loadBbox(obj.mesh.path);
		trg.model = obj.model;
		trg.onEnter = () => {
			let target = this.getObject("4")!;
			target.color = new Vec4(0.2, 0.8, 0.2, 0.5);
			target.update = true;
		}
		trg.onLeave = () => {
			let target = this.getObject("4")!;
			target.color = new Vec4(0.8, 0.2, 0.2, 0.5);
			target.update = true;
		}
		this.triggers.push(trg);

		// bbox intersect test
		obj = new Object();
		obj.tags = ["5"];
		obj.model = Mat4.transform(new Vec3(0, 1.8, -5), new Vec3(Math.PI / 4.0, Math.PI / 4.0, Math.PI / 2.0), 0.6);
		obj.mesh = await assets.loadMesh("cube.obj");
		obj.collider = await assets.loadCollider("cube.obj");
		obj.textures = [await assets.loadTexture("default.png")];
		obj.color = new Vec4(0.2, 0.2, 0.8, 0.5);
		obj.fragShader = await assets.loadShader("world/phong.frag.wgsl");
		obj.fragUniforms = this.phong;
		obj.z_sort = true;
		this.objects.push(obj);

		// skybox
		obj = new Object();
		obj.model = Mat4.transform(new Vec3(0, -5, 0), new Vec3(), 20);
		obj.mesh = await assets.loadMesh("cube.obj");
		obj.textures = [await assets.loadTexture("default.png")];
		obj.color = new Vec4(0.8, 0.8, 0.8, 1.0);
		obj.fragShader = await assets.loadShader("world/skybox.frag.wgsl");
		obj.z = 1000.0;
		this.objects.push(obj);

		// floor
		obj = new Object();
		obj.model = Mat4.transform(new Vec3(0, -5, 0), new Vec3(), 10);
		obj.mesh = await assets.loadMesh("quad.obj");
		obj.textures = [await assets.loadTexture("default.png")];
		obj.color = new Vec4(0.8, 0.8, 0.8, 1.0);
		obj.fragShader = await assets.loadShader("world/phong.frag.wgsl");
		obj.fragUniforms = this.phong;
		obj.z = 900.0;
		this.objects.push(obj);
	}

	async update(time: number, deltaTime: number, player: Player, assets: Assets) {
		// move 4
		let obj4 = this.getObject("4")!;
		let origin = Mat4.transform(new Vec3(0, 0, -5), new Vec3(0, 0, Math.PI / 4.0), 1);
		let offset = Mat4.translate(new Vec3(1, 0, 0).mul(Math.sin(time*0.5)*5.0));
		obj4.model.data = offset.mul(origin).data; // dont change reference, so trigger model gets updated as well
		obj4.update = true;

		let obj5 = this.getObject("5")!;
		if (obj5.collider!.bbox.intersectsBbox(obj5.model, obj4.collider!.bbox, obj4.model)) {
			obj5.color = new Vec4(0.2, 0.8, 0.2, 0.5);
			obj5.update = true;
		} else {
			obj5.color = new Vec4(0.8, 0.2, 0.2, 0.5);
			obj5.update = true;
		}

	}
}