import { Scene } from "../game/scene";
import { Object } from "../game/object";
import { Mat4, Vec3, Vec4 } from "../lib/vec";
import type { Player } from "../game/player";
import { PhongUniforms, PostOutlineUniforms } from "../render/uniforms";
import { Camera } from "../game/camera";
import type { Assets } from "../assets/assets";
import { rad, rnd, rndvec3 } from "../lib/math";
import { PortalTrigger } from "../game/trigger";
import { engine } from "../main";

export class DebugPortalsScene extends Scene {
	phong = new PhongUniforms();

	constructor() {
		super();

		this.name = "dbg_portals";
		this.spawnPos = new Vec3(0, 2, 6);

		let postUniforms = new PostOutlineUniforms();
		postUniforms.mode[0] = 1; // self edges
		postUniforms.mode[1] = 0;
		postUniforms.color[0] = new Vec4(0.0, 0.0, 0.0, 1.0);
		postUniforms.color[1] = new Vec4(0.0, 0.0, 0.0, 1.0);
		postUniforms.color[2] = new Vec4(0.0, 0.0, 0.0, 0.0);
		this.post.uniforms = postUniforms;
	
		this.portalCameras = [new Camera(), new Camera(), new Camera()];

		this.phong.light.pos = new Vec3(0, 10, 0);

		this.preload = {
			shaders: ["shaders/post/outline.frag.wgsl", "shaders/world/portal.frag.wgsl", "shaders/world/phong.frag.wgsl", "shaders/world/skybox.frag.wgsl"],
			textures: ["textures/colors/white.png", "textures/default.png"],
			meshes: ["meshes/quad_v.obj", "meshes/monke.obj", "meshes/cube.obj", "meshes/quad.obj"],
		};
	}

	async constructorAsync(assets: Assets) {
		this.post.shader = await assets.loadShader("shaders/post/outline.frag.wgsl");
	}

	async init(assets: Assets) {
		let obj = new Object();
		obj.name = "portal_a";
		obj.model = Mat4.transform(new Vec3(-10, 2, 0), new Vec3(), new Vec3(3, 2, 1));
		obj.mesh = await assets.loadMesh("meshes/quad_v.obj");
		obj.frag.textures = [await assets.loadTexture("$portal_0")];
		obj.portal_visible = [true, false, true];
		obj.mask = 0;
		obj.frag.shader = await assets.loadShader("shaders/world/portal.frag.wgsl");
		this.objects.push(obj);

		let trg = new PortalTrigger();
		trg.model = obj.model;
		trg.onEnter = () => {
			console.log("a enter");
			engine.player.position.x += 20.0;
		}
		trg.onLeave = () => {
			console.log("a leave");
			engine.player.position.x += 20.0;
		}
		this.triggers.push(trg);

		obj = new Object();
		obj.name = "portal_b";
		obj.model = Mat4.transform(new Vec3(10, 2, 0), new Vec3(), new Vec3(3, 2, 1));
		obj.mesh = await assets.loadMesh("meshes/quad_v.obj");
		obj.frag.textures = [await assets.loadTexture("$portal_1")];
		obj.portal_visible = [false, true, true];
		obj.mask = 0;
		obj.frag.shader = await assets.loadShader("shaders/world/portal.frag.wgsl");
		this.objects.push(obj);

		trg = new PortalTrigger();
		trg.model = obj.model;
		trg.onEnter = () => {
			console.log("b enter");
			engine.player.position.x -= 20.0;
		}
		trg.onLeave = () => {
			console.log("b leave");
			engine.player.position.x -= 20.0;
		}
		this.triggers.push(trg);

		obj = new Object();
		obj.name = "quad_rotate";
		obj.tags = ["rotate"];
		obj.model = Mat4.transform(new Vec3(0, 1, 0), new Vec3(rad(45), 0, 0), new Vec3(1, 1, 1));
		obj.mesh = await assets.loadMesh("meshes/quad_v.obj");
		obj.frag.textures = [await assets.loadTexture("$portal_2")];
		obj.portal_visible = [true, true, true];
		obj.mask = 0;
		obj.frag.shader = await assets.loadShader("shaders/world/portal.frag.wgsl");
		this.objects.push(obj);

		trg = new PortalTrigger();
		trg.model = obj.model;
		trg.onEnter = () => {
			console.log("c enter");
			engine.player.position.y += 20.0;
		}
		trg.onLeave = () => {
			console.log("c leave");
			engine.player.position.y += 20.0;
		}
		this.triggers.push(trg);


		obj = new Object();
		obj.name = "monke_red";
		obj.tags = ["check_backside"];
		obj.model = Mat4.transform(new Vec3(-10, 2, -5), new Vec3(), 1);
		obj.mesh = await assets.loadMesh("meshes/monke.obj");
		obj.frag.textures = [await assets.loadTexture("textures/colors/white.png")];
		obj.color = new Vec4(1.0, 0.6, 0.6, 1.0);
		obj.mask = 1;
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		this.objects.push(obj);

		for (let i=0; i<20; i++) {
			let offset = new Vec3(-10, 2, 0).add(rndvec3().sub(0.5).mul(2).mul(new Vec3(10, 3, 10)));
			if (Math.abs(offset.z) < 2) offset.z = 2 * Math.sign(offset.z); // prevent intersecting portal

			obj = new Object();
			obj.name = `cube_red_${i}`;
			obj.tags = ["check_backside"];
			obj.model = Mat4.transform(offset, new Vec3(), rnd(0.2, 0.6));
			obj.mesh = await assets.loadMesh("meshes/cube.obj");
			obj.frag.textures = [await assets.loadTexture("textures/colors/white.png")];
			obj.color = new Vec4(1.0, 0.6, 0.6, 1.0);
			obj.mask = 1;
			obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
			obj.frag.uniforms = this.phong;
			this.objects.push(obj);
		}

		obj = new Object();
		obj.name = "monke_blue";
		obj.tags = ["check_backside"];
		obj.model = Mat4.transform(new Vec3(10, 2, -5), new Vec3(), 1);
		obj.mesh = await assets.loadMesh("meshes/monke.obj");
		obj.frag.textures = [await assets.loadTexture("textures/colors/white.png")];
		obj.color = new Vec4(0.6, 0.6, 1.0, 1.0);
		obj.mask = 1;
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		this.objects.push(obj);

		for (let i=0; i<20; i++) {
			let offset = new Vec3(10, 2, 0).add(rndvec3().sub(0.5).mul(2).mul(new Vec3(10, 3, 10)));
			if (Math.abs(offset.z) < 2) offset.z = 2 * Math.sign(offset.z); // prevent intersecting portal

			obj = new Object();
			obj.name = `cube_blue_${i}`;
			obj.tags = ["check_backside"];
			obj.model = Mat4.transform(offset, new Vec3(), rnd(0.2, 0.6));
			obj.mesh = await assets.loadMesh("meshes/cube.obj");
			obj.frag.textures = [await assets.loadTexture("textures/colors/white.png")];
			obj.color = new Vec4(0.6, 0.6, 1.0, 1.0);
			obj.mask = 1;
			obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
			obj.frag.uniforms = this.phong;
			this.objects.push(obj);
		}


		obj = new Object();
		obj.name = "floor_red";
		obj.model = Mat4.transform(new Vec3(-10, 0, 0), new Vec3(), 10);
		obj.mesh = await assets.loadMesh("meshes/quad.obj");
		obj.frag.textures = [await assets.loadTexture("textures/default.png")];
		obj.color = new Vec4(1.0, 0.6, 0.6, 1.0);
		obj.mask = 0;
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		obj.z = 900.0;
		this.objects.push(obj);

		obj = new Object();
		obj.name = "floor_blue";
		obj.model = Mat4.transform(new Vec3(10, 0, 0), new Vec3(), 10);
		obj.mesh = await assets.loadMesh("meshes/quad.obj");
		obj.frag.textures = [await assets.loadTexture("textures/default.png")];
		obj.color = new Vec4(0.6, 0.6, 1.0, 1.0);
		obj.mask = 0;
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		obj.z = 900.0;
		this.objects.push(obj);


		obj = new Object();
		obj.name = "skybox";
		obj.model = Mat4.transform(new Vec3(0, 0, 0), new Vec3(), 200);
		obj.mesh = await assets.loadMesh("meshes/cube.obj");
		obj.frag.textures = [await assets.loadTexture("textures/default.png")];
		obj.color = new Vec4(0.8, 0.8, 0.8, 1.0);
		obj.mask = 2;
		obj.frag.shader = await assets.loadShader("shaders/world/skybox.frag.wgsl");
		obj.z = 1000.0;
		this.objects.push(obj);
	}

	async update(time: number, deltaTime: number, player: Player, assets: Assets) {
		player.updateCamera();

		this.portalCameras[0].model = Mat4.translate(new Vec3(20, 0, 0)).mul(player.camera.model);
		this.portalCameras[0].aspect = player.camera.aspect;
		this.portalCameras[0].fov = player.camera.fov;
		this.portalCameras[0].updateMatrices();

		this.portalCameras[1].model = Mat4.translate(new Vec3(-20, 0, 0)).mul(player.camera.model);
		this.portalCameras[1].aspect = player.camera.aspect;
		this.portalCameras[1].fov = player.camera.fov;
		this.portalCameras[1].updateMatrices();

		this.portalCameras[2].model = Mat4.translate(new Vec3(0, 20, 0)).mul(player.camera.model);
		this.portalCameras[2].aspect = player.camera.aspect;
		this.portalCameras[2].fov = player.camera.fov;
		this.portalCameras[2].updateMatrices();

		// hide objects on backside of portal
		for (let obj of this.getObjects("check_backside")) {
			obj.portal_visible = [true, true, true];
			obj.portal_visible[0] = this.portalCameras[0].model.translation().z * obj.model.translation().z < 0;
			obj.portal_visible[1] = this.portalCameras[1].model.translation().z * obj.model.translation().z < 0;
			obj.portal_visible[2] = true;
		}

		for (let obj of this.getObjects("rotate")) {
			obj.model.data = Mat4.rotateIntrinsic(new Vec3(0, rad(30 * deltaTime), 0)).mul(obj.model).data;
		}

	}
}