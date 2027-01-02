import type { Player } from "../game/player";
import { Scene } from "../game/scene";
import { Object } from "../game/object";
import { AreaTrigger, PortalTrigger, Trigger } from "../game/trigger";
import { InstancedUniforms, PhongUniforms, PostOutlineUniforms, RayspheresUniforms } from "../render/uniforms";
import { clamp, rad, rnd, rndarr, rndint, rndseed, rndvec3, rndvec4 } from "../lib/math";
import { Mat4, Vec2, Vec3, Vec4 } from "../lib/vec";
import { engine } from "../main";
import type { Assets, TexturePath } from "../assets/assets";
import { generateTextMesh } from "../assets/generate";
import { Camera } from "../game/camera";
import { instantiateScene } from "../gui/constants";

const MASK_OUTLINE_NONE = 13;
const MASK_OUTLINE_EXT_ONLY = 14;
const MASK_OUTLINE_WHITE = 15;

const N_ROOMS = 11;
const FIRST_ROOM = 0;

export class MuseumScene extends Scene {
	roomSlots: number[] = [0, 1, 2, 3, 4]; // CNESW
	roomObjects: Object[][] = Array(N_ROOMS).fill(0).map(_ => []); // different [] objects
	roomTriggers: Trigger[][] = Array(N_ROOMS).fill(0).map(_ => []);

	phong = new PhongUniforms();

	playerPosSmooth = new Vec3();

	portalScenes = [
		["pier", "field"], 
		["brutal", "dbg_object"], 
		["dbg_dither", "dbg_outline"], 
		["dbg_portals", "echo"]
	];

	constructor() {
		super();

		this.name = "museum";
		this.resolution = new Vec2(1920, 1080);
		this.spawnPos = new Vec3(0.001, 2, 0.001);
		this.portalCameras = [new Camera()];

		let postUniforms = new PostOutlineUniforms();
		postUniforms.scale.fill(2);
		postUniforms.mode.fill(1);
		postUniforms.color = postUniforms.color.map(_ => new Vec4(0, 0, 0, 1));
		postUniforms.scale[MASK_OUTLINE_NONE] = 0;
		postUniforms.mode[MASK_OUTLINE_EXT_ONLY] = 0;
		postUniforms.color[MASK_OUTLINE_WHITE] = new Vec4(1, 1, 1, 1);
		this.post.uniforms = postUniforms;

		this.phong.light.pos = new Vec3(400, 1200, 800);
		this.phong.material.ambient = Vec3.splat(0.8);
		this.phong.material.diffuse = Vec3.splat(0.2);
		this.phong.material.specular = Vec3.splat(0.0);

		for (let [field, [type, _action]] of this.phong.params) {
			this.params.set("phong." + field, [type, "update"]); // update all object buffers
		}

		// initial room shuffle
		let rooms = Array(N_ROOMS).fill(0).map((_, i) => i).filter(v => v != FIRST_ROOM);
		this.roomSlots[0] = FIRST_ROOM;
		for (let i=1; i<5; i++) {
			let index = rndint(0, rooms.length);
			this.roomSlots[i] = rooms[index];
			rooms = rooms.filter(v => v != rooms[index]);
		}

		this.preload = {
			shaders: ["shaders/post/outline.frag.wgsl", "shaders/world/rainbow.frag.wgsl", "shaders/world/glitch.vert.wgsl", "shaders/world/explode.vert.wgsl", "shaders/world/phong.frag.wgsl", "shaders/world/rayspheres.frag.wgsl", "shaders/world/wireframe.frag.wgsl", "shaders/world/skybox.frag.wgsl", "shaders/world/px_rainbow.frag.wgsl", "shaders/world/pulse.frag.wgsl", "shaders/world/base.frag.wgsl", "shaders/world/ripple.vert.wgsl", "shaders/world/noise.frag.wgsl", "shaders/world/instanced.vert.wgsl", "shaders/world/portal.frag.wgsl"],
			textures: ["textures/colors/white.png", "textures/test_trans.png", "textures/test_trans2.png", "textures/error.png", "textures/materials/brick.jpg", "fonts/noto_outline.png", "textures/skybox/pure_clouds.jpg", "textures/skybox/pure_cloudy.jpg", "textures/skybox/pure_stars.jpg", "textures/skybox/desert_stars.jpg"],
			meshes: ["meshes/museum/monke_lod0.obj", "meshes/museum/monke_lod1.obj", "meshes/museum/monke_lod2.obj", "meshes/museum/monke_lod3.obj", "meshes/museum/monke_lod4.obj", "meshes/museum/monke_lod5.obj", "meshes/museum/monke_lod6.obj", "meshes/monke.obj", "meshes/museum/tree.obj", "meshes/cube.obj", "meshes/quad_v.obj", "meshes/uvsphere.obj", "meshes/icosphere.obj", "meshes/torus.obj", "meshes/cube.obj", "meshes/quad.obj", "meshes/grid.obj", "meshes/error.obj", "meshes/museum/room.obj", "meshes/museum/tunnel.obj", "meshes/museum/pillar.obj", "meshes/museum/portal_h.obj", "meshes/museum/portal_frame.obj"],
			colliders: ["meshes/cube.obj", "meshes/museum/room.obj", "meshes/museum/tunnel.obj", "meshes/museum/pillar.obj", "meshes/museum/portal_frame.obj", "meshes/museum/tree_collider.obj"],
			bboxes: ["meshes/museum/portal_h.obj", "meshes/museum/portal_v.obj"],
			fonts: ["fonts/noto_outline.fnt"],
		};
	}

	async constructorAsync(assets: Assets) {
		this.post.shader = await assets.loadShader("shaders/post/outline.frag.wgsl");
	}

	reset() {
		this.objects = [];
		this.triggers = [];
		this.roomObjects = Array(N_ROOMS).fill(0).map(_ => []);
		this.roomTriggers = Array(N_ROOMS).fill(0).map(_ => []);
		this.playerPosSmooth = new Vec3();
	}

	async init(assets: Assets) {
		// room 0: doors
		let r = 0;
		let o = await this.createRoomBase(assets);
		this.roomObjects[r].push(...o);
		
		let [o2, t] = await this.createDoors(assets, this.portalScenes);
		this.roomObjects[r].push(...o2);
		this.roomTriggers[r].push(...t);

		o = await this.createWindows(assets);
		this.roomObjects[r].push(...o);


		// room 1: shaky monke
		r = 1;
		o = await this.createRoomBase(assets);
		this.roomObjects[r].push(...o);

		for (let i=0; i<7; i++) {
			let obj = new Object();
			obj.name = `monke_lod${i}`;
			obj.tags = [`lod${i}`, "lookatplayersmooth"];
			obj.model = Mat4.transform(new Vec3(0, 5, 0), new Vec3(0, 0, 0), 3);
			obj.mesh = await assets.loadMesh(`meshes/museum/monke_lod${i}.obj`);
			obj.frag.textures[0] = await assets.loadTexture("textures/colors/white.png");
			obj.mask = 0;
			obj.frag.shader = await assets.loadShader("shaders/world/rainbow.frag.wgsl");
			obj.vert.shader = await assets.loadShader("shaders/world/glitch.vert.wgsl");
			this.roomObjects[r].push(obj);
		}

		for (let i=0; i<12; i++) {
			let obj = new Object();
			obj.name = `monke_explode_${i}`;
			obj.tags = ["rotate", "explode"];
			obj.model = Mat4.transform(rndvec3(new Vec3(-16, 1, -16), new Vec3(16, 18, 16)), rndvec3().mul(Math.PI), rnd(0.4, 0.8));
			obj.mesh = await assets.loadMesh(`meshes/monke.obj`);
			obj.frag.textures[0] = await assets.loadTexture("textures/colors/white.png");
			obj.mask = 0;
			obj.frag.shader = await assets.loadShader("shaders/world/rainbow.frag.wgsl");
			obj.vert.shader = await assets.loadShader("shaders/world/explode.vert.wgsl");
			obj.vert.config.x = 1.0; // explode scale
			this.roomObjects[r].push(obj);
		}


		// room 2: tree orbs
		r = 2;
		o = await this.createRoomBase(assets);
		this.roomObjects[r].push(...o);

		let obj = new Object();
		obj.name = "tree";
		obj.model = Mat4.transform(new Vec3(0, 1, 0), new Vec3(0, 0, 0), 0.9);
		obj.mesh = await assets.loadMesh("meshes/museum/tree.obj");
		obj.z_sort = true;
		obj.color = new Vec4(1, 1, 1, 1);
		obj.collider = await assets.loadCollider("meshes/museum/tree_collider.obj");
		obj.frag.textures[0] = await assets.loadTexture("textures/colors/white.png");
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		this.roomObjects[r].push(obj);

		obj = new Object();
		obj.name = "orbs_center";
		obj.model = Mat4.transform(new Vec3(0, 4, 0), new Vec3(0, 0, 0), 1);
		obj.mesh = await assets.loadMesh("meshes/cube.obj");
		obj.z = 0.001;
		obj.color = new Vec4(1, 1, 1, 1);
		obj.frag.textures[0] = await assets.loadTexture("textures/colors/white.png");
		obj.mask = MASK_OUTLINE_EXT_ONLY;
		obj.frag.shader = await assets.loadShader("shaders/world/rayspheres.frag.wgsl");
		let rayspheresUniforms = new RayspheresUniforms();
		rayspheresUniforms.sphere_count = 1;
		rayspheresUniforms.spheres = [{
				pos: new Vec4(0, 0, 0, 0.8),
				color: new Vec4(1, 1, 1, 1),
		}];
		rayspheresUniforms.background_color = new Vec4(0, 0, 0, 0);
		rayspheresUniforms.light.pos = this.phong.light.pos;
		rayspheresUniforms.material.ambient = this.phong.material.ambient;
		rayspheresUniforms.material.diffuse = this.phong.material.diffuse;
		rayspheresUniforms.material.specular = this.phong.material.specular;
		rayspheresUniforms.material.specular_exponent = this.phong.material.specular_exponent;
		obj.frag.uniforms = rayspheresUniforms;
		this.roomObjects[r].push(obj);

		obj = new Object();
		obj.name = "orbs_west";
		obj.model = Mat4.transform(new Vec3(-10, 2, 0), new Vec3(0, rad(-90), 0), 1);
		obj.mesh = await assets.loadMesh("meshes/quad_v.obj");
		obj.z_sort = true;
		obj.color = new Vec4(1, 1, 1, 1);
		obj.frag.textures[0] = await assets.loadTexture("textures/colors/white.png");
		obj.mask = MASK_OUTLINE_EXT_ONLY;
		obj.frag.shader = await assets.loadShader("shaders/world/rayspheres.frag.wgsl");
		rayspheresUniforms = new RayspheresUniforms();
		rayspheresUniforms.sphere_count = 1;
		rayspheresUniforms.spheres = [{
				pos: new Vec4(0, 2, -10, 0.8),
				color: new Vec4(1, 0, 0, 1),
		}];
		rayspheresUniforms.background_color = new Vec4(1.0, 0, 0, 0.1);
		rayspheresUniforms.light.pos = this.phong.light.pos;
		rayspheresUniforms.material.ambient = this.phong.material.ambient;
		rayspheresUniforms.material.diffuse = this.phong.material.diffuse;
		rayspheresUniforms.material.specular = this.phong.material.specular;
		rayspheresUniforms.material.specular_exponent = this.phong.material.specular_exponent;
		obj.frag.uniforms = rayspheresUniforms;
		this.roomObjects[r].push(obj);

		obj = new Object();
		obj.name = "orbs_east";
		obj.model = Mat4.transform(new Vec3(10, 2, 0), new Vec3(0, rad(90), 0), 1);
		obj.mesh = await assets.loadMesh("meshes/quad_v.obj");
		obj.z_sort = true;
		obj.color = new Vec4(1, 1, 1, 1);
		obj.frag.textures[0] = await assets.loadTexture("textures/colors/white.png");
		obj.mask = MASK_OUTLINE_EXT_ONLY;
		obj.frag.shader = await assets.loadShader("shaders/world/rayspheres.frag.wgsl");
		rayspheresUniforms = new RayspheresUniforms();
		rayspheresUniforms.sphere_count = 1;
		rayspheresUniforms.spheres = [{
				pos: new Vec4(0, 2, -10, 0.8),
				color: new Vec4(0, 0, 1, 1),
		}];
		rayspheresUniforms.background_color = new Vec4(0, 0, 1.0, 0.1);
		rayspheresUniforms.light.pos = this.phong.light.pos;
		rayspheresUniforms.material.ambient = this.phong.material.ambient;
		rayspheresUniforms.material.diffuse = this.phong.material.diffuse;
		rayspheresUniforms.material.specular = this.phong.material.specular;
		rayspheresUniforms.material.specular_exponent = this.phong.material.specular_exponent;
		obj.frag.uniforms = rayspheresUniforms;
		this.roomObjects[r].push(obj);

		obj = new Object();
		obj.name = "orbs_north";
		obj.model = Mat4.transform(new Vec3(0, 2, -10), new Vec3(0, rad(180), 0), 1);
		obj.mesh = await assets.loadMesh("meshes/quad_v.obj");
		obj.z_sort = true;
		obj.color = new Vec4(1, 1, 1, 1);
		obj.frag.textures[0] = await assets.loadTexture("textures/colors/white.png");
		obj.mask = MASK_OUTLINE_EXT_ONLY;
		obj.frag.shader = await assets.loadShader("shaders/world/rayspheres.frag.wgsl");
		rayspheresUniforms = new RayspheresUniforms();
		rayspheresUniforms.sphere_count = 1;
		rayspheresUniforms.spheres = [{
				pos: new Vec4(0, 2, -10, 0.8),
				color: new Vec4(0, 1, 0, 1),
		}];
		rayspheresUniforms.background_color = new Vec4(0, 1.0, 0, 0.1);
		rayspheresUniforms.light.pos = this.phong.light.pos;
		rayspheresUniforms.material.ambient = this.phong.material.ambient;
		rayspheresUniforms.material.diffuse = this.phong.material.diffuse;
		rayspheresUniforms.material.specular = this.phong.material.specular;
		rayspheresUniforms.material.specular_exponent = this.phong.material.specular_exponent;
		obj.frag.uniforms = rayspheresUniforms;
		this.roomObjects[r].push(obj);

		obj = new Object();
		obj.name = "orbs_south";
		obj.model = Mat4.transform(new Vec3(0, 2, 10), new Vec3(0, rad(0), 0), 1);
		obj.mesh = await assets.loadMesh("meshes/quad_v.obj");
		obj.z_sort = true;
		obj.color = new Vec4(1, 1, 1, 1);
		obj.frag.textures[0] = await assets.loadTexture("textures/colors/white.png");
		obj.mask = MASK_OUTLINE_EXT_ONLY;
		obj.frag.shader = await assets.loadShader("shaders/world/rayspheres.frag.wgsl");
		rayspheresUniforms = new RayspheresUniforms();
		rayspheresUniforms.sphere_count = 1;
		rayspheresUniforms.spheres = [{
				pos: new Vec4(0, 2, -10, 0.0),
				color: new Vec4(0, 0, 0, 0.2),
		}];
		rayspheresUniforms.background_color = new Vec4(0, 0, 0, 0.1);
		rayspheresUniforms.light.pos = this.phong.light.pos;
		rayspheresUniforms.material.ambient = this.phong.material.ambient;
		rayspheresUniforms.material.diffuse = this.phong.material.diffuse;
		rayspheresUniforms.material.specular = this.phong.material.specular;
		rayspheresUniforms.material.specular_exponent = this.phong.material.specular_exponent;
		obj.frag.uniforms = rayspheresUniforms;
		this.roomObjects[r].push(obj);


		// room 3: trans cubes
		r = 3;
		o = await this.createRoomBase(assets);
		this.roomObjects[r].push(...o);

		obj = new Object();
		obj.name = "trans_cube_center";
		obj.model = Mat4.transform(new Vec3(0, 2, 0), new Vec3(0, 0, 0), 1);
		obj.mesh = await assets.loadMesh("meshes/cube.obj");
		obj.color = new Vec4(0, 0.2, 1, 0.4);
		obj.collider = await assets.loadCollider("meshes/cube.obj");
		obj.frag.textures[0] = await assets.loadTexture("textures/colors/white.png");
		obj.mask = 0;
		obj.cull = 1.0;
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		this.roomObjects[r].push(obj);
		
		obj = new Object();
		obj.name = "trans_cube_east";
		obj.model = Mat4.transform(new Vec3(10, 2, 0), new Vec3(0, 0, 0), 1);
		obj.mesh = await assets.loadMesh("meshes/cube.obj");
		obj.color = new Vec4(1, 0, 0.86, 0.0001);
		obj.collider = await assets.loadCollider("meshes/cube.obj");
		obj.frag.textures[0] = await assets.loadTexture("textures/test_trans.png");
		obj.mask = 0;
		obj.cull = 0.0;
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		this.roomObjects[r].push(obj);
		
		obj = new Object();
		obj.name = "trans_cube_west";
		obj.model = Mat4.transform(new Vec3(-10, 2, 0), new Vec3(0, 0, 0), 1);
		obj.mesh = await assets.loadMesh("meshes/cube.obj");
		obj.color = new Vec4(0, 0, 1, 1);
		obj.collider = await assets.loadCollider("meshes/cube.obj");
		obj.frag.textures[0] = await assets.loadTexture("textures/test_trans2.png");
		obj.mask = 0;
		obj.cull = 0.0;
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		this.roomObjects[r].push(obj);
		
		obj = new Object();
		obj.name = "trans_cube_south";
		obj.model = Mat4.transform(new Vec3(0, 2, 10), new Vec3(0, 0, 0), 1);
		obj.mesh = await assets.loadMesh("meshes/cube.obj");
		obj.color = new Vec4(0, 0, 0, 0.1);
		obj.collider = await assets.loadCollider("meshes/cube.obj");
		obj.frag.textures[0] = await assets.loadTexture("textures/colors/white.png");
		obj.mask = 0;
		obj.cull = -1.0;
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		this.roomObjects[r].push(obj);
		
		obj = new Object();
		obj.name = "wireframe_cube_north";
		obj.model = Mat4.transform(new Vec3(0, 2, -10), new Vec3(0, 0, 0), 1);
		obj.mesh = await assets.loadMesh("meshes/cube.obj");
		obj.color = new Vec4(0, 0, 0, 1);
		obj.collider = await assets.loadCollider("meshes/cube.obj");
		obj.frag.textures[0] = await assets.loadTexture("textures/colors/white.png");
		obj.mask = MASK_OUTLINE_NONE;
		obj.cull = 0.0;
		obj.frag.shader = await assets.loadShader("shaders/world/wireframe.frag.wgsl");
		obj.frag.config.x = 4.0; // line width
		this.roomObjects[r].push(obj);


		// room 4: rayspheres
		r = 4;
		o = await this.createRoomBase(assets);
		this.roomObjects[r].push(...o);

		obj = new Object();
		obj.name = "rayspheres_cube";
		obj.tags = ["spheres"];
		obj.model = Mat4.transform(new Vec3(0, 5, 0), new Vec3(0, 0, 0), new Vec3(4, 4, 4));
		obj.mesh = await assets.loadMesh("meshes/cube.obj");
		obj.color = new Vec4(1, 1, 1, 1);
		obj.frag.textures[0] = await assets.loadTexture("textures/colors/white.png");
		obj.mask = MASK_OUTLINE_EXT_ONLY;
		obj.frag.shader = await assets.loadShader("shaders/world/rayspheres.frag.wgsl");
		rayspheresUniforms = new RayspheresUniforms();
		rayspheresUniforms.sphere_count = 16;
		rayspheresUniforms.spheres = new Array(rayspheresUniforms.sphere_count).fill(0).map((_, i) => {
			return {
				pos: rndvec4(new Vec4(-2, -4, -2, 0.5), new Vec4(2, 4, 2, 1.5)),
				color: rndvec4(new Vec4(0, 0, 0, 1), new Vec4(1, 1, 1, 1)),
			};
		});
		rayspheresUniforms.background_color = new Vec4(0, 0, 0, 1);
		rayspheresUniforms.light.pos = this.phong.light.pos;
		rayspheresUniforms.material.ambient = Vec3.splat(0.5);
		rayspheresUniforms.material.diffuse = Vec3.splat(0.4);
		rayspheresUniforms.material.specular = Vec3.splat(0.1);
		rayspheresUniforms.material.specular_exponent = 32.0;
		obj.frag.uniforms = rayspheresUniforms;
		this.roomObjects[r].push(obj);


		// room 5: sky orb
		r = 5;
		o = await this.createRoomBase(assets);
		this.roomObjects[r].push(...o);

		obj = new Object();
		obj.name = "sky_orb";
		obj.tags = ["pulse"];
		obj.model = Mat4.transform(new Vec3(0, 10, 0), new Vec3(0, 0, 0), 7);
		obj.mesh = await assets.loadMesh("meshes/uvsphere.obj");
		obj.frag.shader = await assets.loadShader("shaders/world/skybox.frag.wgsl");
		this.roomObjects[r].push(obj);


		// room 6: rainbow cube
		r = 6;
		o = await this.createRoomBase(assets);
		this.roomObjects[r].push(...o);

		obj = new Object();
		obj.name = "rainbow_cube_frame";
		obj.model = Mat4.transform(new Vec3(0, 12, 0), new Vec3(rad(35.26), 0, rad(45)), 4);
		obj.mesh = await assets.loadMesh("meshes/cube.obj");
		obj.color = new Vec4(0, 0, 0, 1);
		obj.frag.textures[0] = await assets.loadTexture("textures/colors/white.png");
		obj.mask = MASK_OUTLINE_WHITE;
		obj.tags = ["rotate-Y"];
		obj.cull = -1.0;
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		this.roomObjects[r].push(obj);

		obj = new Object();
		obj.name = "rainbow_monke";
		obj.model = Mat4.transform(new Vec3(0, 12, 0), rndvec3().mul(Math.PI), 2);
		obj.mesh = await assets.loadMesh("meshes/monke.obj");
		obj.frag.textures[0] = await assets.loadTexture("textures/colors/white.png");
		obj.mask = MASK_OUTLINE_NONE;
		obj.tags = ["rotateY"];
		obj.frag.shader = await assets.loadShader("shaders/world/px_rainbow.frag.wgsl");
		this.roomObjects[r].push(obj);

		obj = new Object();
		obj.name = "pedestal_nw";
		obj.model = Mat4.transform(new Vec3(-10, 2, -10), new Vec3(0, 0, 0), 1);
		obj.mesh = await assets.loadMesh("meshes/cube.obj");
		obj.color = new Vec4(0, 0, 0, 1);
		obj.collider = await assets.loadCollider("meshes/cube.obj");
		obj.frag.textures[0] = await assets.loadTexture("textures/colors/white.png");
		obj.mask = MASK_OUTLINE_WHITE;
		obj.cull = -1.0;
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		this.roomObjects[r].push(obj);

		obj = new Object();
		obj.name = "rainbow_cube";
		obj.model = Mat4.transform(new Vec3(-10, 2, -10), rndvec3().mul(Math.PI), 0.3);
		obj.mesh = await assets.loadMesh("meshes/cube.obj");
		obj.frag.textures[0] = await assets.loadTexture("textures/colors/white.png");
		obj.mask = MASK_OUTLINE_NONE;
		obj.tags = ["rotateY"];
		obj.frag.shader = await assets.loadShader("shaders/world/px_rainbow.frag.wgsl");
		this.roomObjects[r].push(obj);

		obj = new Object();
		obj.name = "pedestal_ne";
		obj.model = Mat4.transform(new Vec3(10, 2, -10), new Vec3(0, 0, 0), 1);
		obj.mesh = await assets.loadMesh("meshes/cube.obj");
		obj.color = new Vec4(0, 0, 0, 1);
		obj.collider = await assets.loadCollider("meshes/cube.obj");
		obj.frag.textures[0] = await assets.loadTexture("textures/colors/white.png");
		obj.mask = MASK_OUTLINE_WHITE;
		obj.cull = -1.0;
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		this.roomObjects[r].push(obj);

		obj = new Object();
		obj.name = "rainbow_torus";
		obj.model = Mat4.transform(new Vec3(10, 2, -10), rndvec3().mul(Math.PI), 0.5);
		obj.mesh = await assets.loadMesh("meshes/torus.obj");
		obj.frag.textures[0] = await assets.loadTexture("textures/colors/white.png");
		obj.mask = MASK_OUTLINE_NONE;
		obj.tags = ["rotateY"];
		obj.frag.shader = await assets.loadShader("shaders/world/px_rainbow.frag.wgsl");
		this.roomObjects[r].push(obj);

		obj = new Object();
		obj.name = "pedestal_sw";
		obj.model = Mat4.transform(new Vec3(-10, 2, 10), new Vec3(0, 0, 0), 1);
		obj.mesh = await assets.loadMesh("meshes/cube.obj");
		obj.color = new Vec4(0, 0, 0, 1);
		obj.collider = await assets.loadCollider("meshes/cube.obj");
		obj.frag.textures[0] = await assets.loadTexture("textures/colors/white.png");
		obj.mask = MASK_OUTLINE_WHITE;
		obj.cull = -1.0;
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		this.roomObjects[r].push(obj);

		obj = new Object();
		obj.name = "rainbow_icosphere";
		obj.model = Mat4.transform(new Vec3(-10, 2, 10), rndvec3().mul(Math.PI), 0.4);
		obj.mesh = await assets.loadMesh("meshes/icosphere.obj");
		obj.frag.textures[0] = await assets.loadTexture("textures/colors/white.png");
		obj.mask = MASK_OUTLINE_NONE;
		obj.tags = ["rotateY"];
		obj.frag.shader = await assets.loadShader("shaders/world/px_rainbow.frag.wgsl");
		this.roomObjects[r].push(obj);

		obj = new Object();
		obj.name = "pedestal_se";
		obj.model = Mat4.transform(new Vec3(10, 2, 10), new Vec3(0, 0, 0), 1);
		obj.mesh = await assets.loadMesh("meshes/cube.obj");
		obj.color = new Vec4(0, 0, 0, 1);
		obj.collider = await assets.loadCollider("meshes/cube.obj");
		obj.frag.textures[0] = await assets.loadTexture("textures/colors/white.png");
		obj.mask = MASK_OUTLINE_WHITE;
		obj.cull = -1.0;
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		this.roomObjects[r].push(obj);

		obj = new Object();
		obj.name = "rainbow_quad";
		obj.model = Mat4.transform(new Vec3(10, 2, 10), rndvec3().mul(Math.PI), 0.5);
		obj.mesh = await assets.loadMesh("meshes/quad.obj");
		obj.frag.textures[0] = await assets.loadTexture("textures/colors/white.png");
		obj.mask = MASK_OUTLINE_NONE;
		obj.tags = ["rotateY"];
		obj.frag.shader = await assets.loadShader("shaders/world/px_rainbow.frag.wgsl");
		this.roomObjects[r].push(obj);


		// room 7: wave plane
		r = 7;
		o = await this.createRoomBase(assets);
		this.roomObjects[r].push(...o);

		obj = new Object();
		obj.name = "wave_plane";
		obj.model = Mat4.transform(new Vec3(0, 0.01, 0), new Vec3(), 10.0);
		obj.mesh = await assets.loadMesh("meshes/grid.obj");
		obj.frag.textures = [await assets.loadTexture("textures/materials/brick.jpg")];
		obj.mask = 0;
		obj.uv_scale = new Vec2(4.0, 4.0);
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		obj.vert.shader = await assets.loadShader("shaders/world/ripple.vert.wgsl");
		obj.vert.config.x = 0.05; // ripple amplitude
		obj.vert.config.y = 0.25; // ripple speed
		obj.vert.config.z = 0.5; // ripple scale
		this.roomObjects[r].push(obj);


		// room 8: error
		r = 8;
		o = await this.createRoomBase(assets);
		this.roomObjects[r].push(...o);

		obj = new Object();
		obj.name = "error";
		obj.tags = ["lookatplayer", "scalewithplayer"]
		obj.model = Mat4.transform(new Vec3(0, 1.95, 0), new Vec3(), 1.0);
		obj.mesh = await assets.loadMesh("meshes/error.obj");
		obj.frag.textures = [await assets.loadTexture("textures/error.png")];
		obj.mask = MASK_OUTLINE_EXT_ONLY;
		obj.frag.shader = await assets.loadShader("shaders/world/pulse.frag.wgsl");
		obj.frag.config.x = 2.0; // speed
		obj.frag.config.y = 0.5; // min
		obj.frag.config.z = 1.0; // max
		this.roomObjects[r].push(obj);


		// room 9: framebuffer
		r = 9;
		o = await this.createRoomBase(assets);
		this.roomObjects[r].push(...o);

		obj = new Object();
		obj.name = "framebuffer_cube";
		obj.model = Mat4.transform(new Vec3(0, 2, 0), new Vec3(), new Vec3(16/9, 1, 16/9));
		obj.mesh = await assets.loadMesh("meshes/cube.obj");
		obj.frag.textures = [await assets.loadTexture("$framebuffer")];
		obj.frag.shader = await assets.loadShader("shaders/world/base.frag.wgsl");
		this.roomObjects[r].push(obj);

		// room 10: mirror
		r = 10;
		o = await this.createRoomBase(assets);
		this.roomObjects[r].push(...o);

		obj = new Object();
		obj.name = "floor_blue";
		obj.model = Mat4.transform(new Vec3(0, 0.01, 4), new Vec3(0, 0, 0), new Vec3(8, 1, 4));
		obj.mesh = await assets.loadMesh("meshes/quad.obj");
		obj.frag.textures = [await assets.loadTexture("textures/colors/white.png")];
		obj.color = Vec4.fromHex("#0065ff");
		obj.mask = MASK_OUTLINE_NONE;
		this.roomObjects[r].push(obj);

		obj = new Object();
		obj.name = "floor_orange";
		obj.model = Mat4.transform(new Vec3(0, 0.01, -4), new Vec3(0, 0, 0), new Vec3(8, 1, 4));
		obj.mesh = await assets.loadMesh("meshes/quad.obj");
		obj.frag.textures = [await assets.loadTexture("textures/colors/white.png")];
		obj.color = Vec4.fromHex("#ff5d00");
		obj.mask = MASK_OUTLINE_NONE;
		this.roomObjects[r].push(obj);

		obj = new Object();
		obj.name = "portal_frame";
		obj.model = Mat4.transform(new Vec3(0, -0.01, 0), new Vec3(0, rad(0), 0), 1);
		obj.mesh = await assets.loadMesh("meshes/museum/portal_frame.obj");
		obj.collider = await assets.loadCollider("meshes/museum/portal_frame.obj");
		obj.frag.textures[0] = await assets.loadTexture("textures/colors/white.png");
		obj.mask = 2;
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		this.roomObjects[r].push(obj);

		obj = new Object();
		obj.name = "portal";
		obj.model = Mat4.transform(new Vec3(0, 2-0.01, 0), new Vec3(0, rad(0), 0), new Vec3(1, 2, 1));
		obj.mesh = await assets.loadMesh("meshes/quad_v.obj");
		obj.frag.textures = [await assets.loadTexture("$portal_0")];
		obj.portal_visible = [false];
		obj.mask = MASK_OUTLINE_NONE;
		obj.frag.shader = await assets.loadShader("shaders/world/portal.frag.wgsl");
		this.roomObjects[r].push(obj);

		let ptf = Mat4.rotateY(rad(180));
		let trg = new PortalTrigger();
		trg.model = obj.model;
		trg.onEnter = () => {
			engine.player.position = ptf.mulVec(engine.player.position);
			engine.player.rotation = engine.player.rotation.add(new Vec3(0, rad(180), 0));
		}
		trg.onLeave = () => {
			engine.player.position = ptf.mulVec(engine.player.position);
			engine.player.rotation = engine.player.rotation.add(new Vec3(0, rad(180), 0));
		}
		this.roomTriggers[r].push(trg);

		// concat
		this.applyRoomOffsets();
		this.objects.push(...this.roomObjects.flat());
		this.triggers.push(...this.roomTriggers.flat());

		// outer rooms
		obj = new Object();
		obj.name = "outer_rooms";
		obj.model = Mat4.transform(new Vec3(0, 0, 0), new Vec3(0, 0, 0), 1);
		obj.mesh = await assets.loadMesh("meshes/museum/room.obj");
		obj.frag.textures[0] = await assets.loadTexture("textures/colors/white.png");
		obj.mask = 0;
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		obj.vert.shader = await assets.loadShader("shaders/world/instanced.vert.wgsl");
		let inst = new InstancedUniforms();
		inst.instanceCount = 4;
		inst.models = [
			Mat4.transform(new Vec3(0, 0, -88), new Vec3(0, 0, 0), 1),
			Mat4.transform(new Vec3(88, 0, 0), new Vec3(0, 0, 0), 1),
			Mat4.transform(new Vec3(0, 0, 88), new Vec3(0, 0, 0), 1),
			Mat4.transform(new Vec3(-88, 0, 0), new Vec3(0, 0, 0), 1),
		];
		inst.normals = inst.models.map(m => m.inverse().transpose());
		obj.vert.uniforms = inst;
		this.objects.push(obj);

		obj = new Object();
		obj.name = "outer_room_walls";
		obj.model = Mat4.transform(new Vec3(0, 0, 0), new Vec3(0, 0, 0), 1);
		obj.mesh = await assets.loadMesh("meshes/quad_v.obj");
		obj.frag.textures[0] = await assets.loadTexture("textures/colors/white.png");
		obj.mask = 0;
		obj.color = new Vec4(0, 0, 0, 1);
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		obj.vert.shader = await assets.loadShader("shaders/world/instanced.vert.wgsl");
		inst = new InstancedUniforms();
		inst.instanceCount = 4;
		inst.models = [
			Mat4.transform(new Vec3(0, 0, -120), new Vec3(0, 0, 0), 20),
			Mat4.transform(new Vec3(120, 0, 0), new Vec3(0, rad(90), 0), 20),
			Mat4.transform(new Vec3(0, 0, 120), new Vec3(0, 0, 0), 20),
			Mat4.transform(new Vec3(-120, 0, 0), new Vec3(0, rad(90), 0), 20),
		];
		inst.normals = inst.models.map(m => m.inverse().transpose());
		obj.vert.uniforms = inst;
		this.objects.push(obj);
	}

	async update(time: number, deltaTime: number, player: Player, assets: Assets) {
		if (player.position.z < -22) {
			player.position.z += 44;
			this.playerPosSmooth = player.position;
			this.applyRoomOffsets(-1);
			this.shuffleRooms(1);
			this.applyRoomOffsets();
		}
		if (player.position.x > 22) {
			player.position.x -= 44;
			this.playerPosSmooth = player.position;
			this.applyRoomOffsets(-1);
			this.shuffleRooms(2);
			this.applyRoomOffsets();
		}
		if (player.position.z > 22) {
			player.position.z -= 44;
			this.playerPosSmooth = player.position;
			this.applyRoomOffsets(-1);
			this.shuffleRooms(3);
			this.applyRoomOffsets();
		}
		if (player.position.x < -22) {
			player.position.x += 44;
			this.playerPosSmooth = player.position;
			this.applyRoomOffsets(-1);
			this.shuffleRooms(4);
			this.applyRoomOffsets();
		}

		let lodDistances = [10, 13, 16, 19, 22, 25, 1000];
		let lodObjects: Object[][] = [];
		for (let i=0; i<7; i++) {
			lodObjects.push(this.getObjects(`lod${i}`));
		}
		for (let i=0; i<lodObjects.length; i++) {
			for (let obj of lodObjects[i]) {
				let dist = player.position.sub(obj.model.mulVec(new Vec3(0, 0, 0))).length();
				if (i == 0) {
					obj.visible = dist < lodDistances[i] ? true : false;
					obj.collidable = dist < lodDistances[i] ? true : false;
				} else {
					obj.visible = dist < lodDistances[i] && dist >= lodDistances[i-1] ? true : false;
					obj.collidable = dist < lodDistances[i] && dist >= lodDistances[i-1] ? true : false;
				}
			}
		}

		for (let obj of this.getObjects("rotate")) {
			obj.model = obj.model.mul(Mat4.rotateIntrinsic(new Vec3(0, 0.5 * deltaTime, 0)));
			obj.update = true;
		}

		for (let obj of this.getObjects("rotateY")) {
			let translation = obj.model.translation();
			let modelWithoutTranslation = Mat4.translate(translation.mul(-1)).mul(obj.model);
			let globalYRot = Mat4.rotateIntrinsic(new Vec3(0, 0.5 * deltaTime, 0));
			obj.model = Mat4.translate(translation).mul(globalYRot).mul(modelWithoutTranslation);
			obj.update = true;
		}

		for (let obj of this.getObjects("rotate-Y")) {
			let translation = obj.model.translation();
			let modelWithoutTranslation = Mat4.translate(translation.mul(-1)).mul(obj.model);
			let globalYRot = Mat4.rotateIntrinsic(new Vec3(0, -0.25 * deltaTime, 0));
			obj.model = Mat4.translate(translation).mul(globalYRot).mul(modelWithoutTranslation);
			obj.update = true;
		}

		for (let obj of this.getObjects("explode")) {
			let dist = obj.model.translation().mul(new Vec3(1, 0.5, 1)).dist(player.position.mul(new Vec3(1, 0.5, 1)));
			obj.vert.config.x = clamp((dist - 5.0) / 2.0, 0.0, 10.0);
			obj.update = true;
		}

		for (let obj of this.getObjects("spheres")) {
			let uniforms = obj.frag.uniforms as RayspheresUniforms;
			for (let i=0; i<uniforms.sphere_count; i++) {
				uniforms.spheres[i].pos.y += rndseed(i, 0.3, 1.2) * deltaTime;
				if (uniforms.spheres[i].pos.y > 4) {
					uniforms.spheres[i].pos = rndvec4(new Vec4(-2, -4, -2, 0.5), new Vec4(2, -4, 2, 1.5));
					uniforms.spheres[i].color = rndvec4(new Vec4(0, 0, 0, 1), new Vec4(1, 1, 1, 1));
				}
			}
			obj.update = true;
		}

		for (let obj of this.getObjects("pulse")) {
			let pulse = 1.0 + Math.sin(time) * 0.05;
			let origin = obj.model.translation();
			obj.model = Mat4.transform(origin, new Vec3(0, 0, 0), 7 * pulse);
			obj.update = true;
		}

		for (let obj of this.getObjects("lookatplayer")) {
			let [t, _r, s] = obj.model.decompose();
			let dir = t.sub(player.position);
			obj.model = Mat4.translate(t).mul(Mat4.lookIn(dir).mul(Mat4.scale(s))); // negate so +z towards player
			obj.update = true;
		}

		for (let obj of this.getObjects("scalewithplayer")) {
			let [t, r, _s] = obj.model.decompose();
			let dist = player.position.dist(t);
			obj.model = Mat4.transform(t, r, dist * 0.1);
			obj.update = true;
		}

		this.playerPosSmooth = Vec3.lerp(this.playerPosSmooth, player.position, 0.05);
		for (let obj of this.getObjects("lookatplayersmooth")) {
			let [t, _r, s] = obj.model.decompose();
			let dir = t.sub(this.playerPosSmooth);
			obj.model = Mat4.translate(t).mul(Mat4.lookIn(dir).mul(Mat4.scale(s))); // negate so +z towards player
			obj.update = true;
		}

		player.updateCamera();
		let ptf = Mat4.rotateY(rad(180));
		this.portalCameras[0].model = ptf.mul(player.camera.model);
		this.portalCameras[0].aspect = player.camera.aspect;
		this.portalCameras[0].fov = player.camera.fov;
		this.portalCameras[0].updateMatrices();
	}

	async handleInput(keys: Set<string>, cursor: Vec2, cursorChange: Vec2, time: number, deltaTime: number, player: Player, assets: Assets) {
        player.moveWalk(keys, deltaTime, this.objects, this.gravity);
        player.rotate(cursorChange);
	}

	applyRoomOffsets(factor: number = 1) {
		let offsets = [
			new Vec3(0, 0, 0),
			new Vec3(0, 0, -44),
			new Vec3(44, 0, 0),
			new Vec3(0, 0, 44),
			new Vec3(-44, 0, 0),
		];
		offsets = offsets.map(v => v.mul(factor));
		let voidOffset = new Vec3(0, 50, 0).mul(factor); // unused room

		for (let r=0; r<N_ROOMS; r++) {
			let slot = this.roomSlots.findIndex(v => v == r);
			let offset = slot != -1 ? offsets[slot] : voidOffset;

			for (let obj of this.roomObjects[r]) {
				obj.visible = slot != -1; // hide unused rooms
			}
			
			for (let obj of this.roomObjects[r]) {
				let [translation, rotation, scale] = obj.model.decompose();
				obj.model = Mat4.transform(translation.add(offset), rotation, scale);
				obj.collidable = this.roomSlots[0] == r; // only collidable if in current room
				obj.z %= 100000.0;
				obj.z += this.roomSlots[0] == r ? 100000.0 : 0.0; // draw current room first, breaks on negative z!
				obj.update = true;
			}
			for (let t of this.roomTriggers[r]) {
				let [translation, rotation, scale] = t.model.decompose();
				t.model = Mat4.transform(translation.add(offset), rotation, scale);
				t.enabled = this.roomSlots[0] == r;
			}
		}

	}

	shuffleRooms(nextSlot: number) {
		let currSlot = 0;
		let prevSlot = [-1, 3, 4, 1, 2][nextSlot];

		let currRoom = this.roomSlots[currSlot];
		let nextRoom = this.roomSlots[nextSlot];

		this.roomSlots[currSlot] = nextRoom;
		this.roomSlots[prevSlot] = currRoom;

		let freeSlots = [0, 1, 2, 3, 4].filter(s => s != currSlot && s != prevSlot);
		let freeRooms = Array(N_ROOMS).fill(0).map((_, i) => i).filter(r => r != nextRoom && r != currRoom);

		for (let slot of freeSlots) {
			let randomRoom = freeRooms[rndint(0, freeRooms.length)];
			freeRooms = freeRooms.filter(r => r != randomRoom);
			this.roomSlots[slot] = randomRoom;
		}
	}

	async createRoomBase(assets: Assets): Promise<Object[]> {
		let objects: Object[] = [];

		let obj = new Object();
		obj.name = "room";
		obj.model = Mat4.transform(new Vec3(0, 0, 0), new Vec3(0, 0, 0), 1);
		obj.mesh = await assets.loadMesh("meshes/museum/room.obj");
		obj.collider = await assets.loadCollider("meshes/museum/room.obj");
		obj.frag.textures[0] = await assets.loadTexture("textures/colors/white.png");
		obj.mask = 1;
		obj.z = 1000.0;
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		objects.push(obj);
		
		let positions = [
			new Vec3(0, -0.05, -20),
			new Vec3(20, -0.05, 0),
			new Vec3(0, -0.05, 20),
			new Vec3(-20, -0.05, 0),
		];
		let rotations = [
			new Vec3(0, Math.PI * 0, 0),
			new Vec3(0, Math.PI * 1.5, 0),
			new Vec3(0, Math.PI * 1, 0),
			new Vec3(0, Math.PI * 0.5, 0),
		];
		for (let i=0; i<4; i++) {
			let obj = new Object();
			obj.name = `tunnel_${i}`;
			obj.model = Mat4.transform(positions[i], rotations[i], 1);
			obj.mesh = await assets.loadMesh("meshes/museum/tunnel.obj");
			obj.collider = await assets.loadCollider("meshes/museum/tunnel.obj");
			obj.frag.textures[0] = await assets.loadTexture("textures/colors/white.png");
			obj.mask = 2;
			obj.z = 1000.0;
			obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
			obj.frag.uniforms = this.phong;
			objects.push(obj);
		}

		positions = [
			new Vec3(17, 0, -17),
			new Vec3(17, 0, 17),
			new Vec3(-17, 0, 17),
			new Vec3(-17, 0, -17),
		];
		for (let i=0; i<4; i++) {
			let obj = new Object();
			obj.name = `pillar_${i}`;
			obj.model = Mat4.translate(positions[i]);
			obj.mesh = await assets.loadMesh("meshes/museum/pillar.obj");
			obj.collider = await assets.loadCollider("meshes/museum/pillar.obj");
			obj.frag.textures[0] = await assets.loadTexture("textures/colors/white.png");
			obj.mask = 3;
			obj.z = 1000.0;
			obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
			obj.frag.uniforms = this.phong;
			objects.push(obj);
		}

		return objects;
	}

	async createDoors(assets: Assets, scenes: string[][]): Promise<[Object[], AreaTrigger[]]> {
		let objects: Object[] = [];
		let triggers: AreaTrigger[] = [];

		let positions = [
			[new Vec3(-8, -0.05, -20), new Vec3(8, -0.05, -20)],
			[new Vec3(20, -0.05, -8), new Vec3(20, -0.05, 8)],
			[new Vec3(8, -0.05, 20), new Vec3(-8, -0.05, 20)],
			[new Vec3(-20, -0.05, 8), new Vec3(-20, -0.05, -8)],
		];
		let rotations = [
			new Vec3(0, Math.PI * 0, 0),
			new Vec3(0, Math.PI * 1.5, 0),
			new Vec3(0, Math.PI * 1, 0),
			new Vec3(0, Math.PI * 0.5, 0),
		];
		for (let i=0; i<4; i++) {
			for (let j=0; j<2; j++) {
				if (scenes[i][j] == "") {
					continue;
				}

				let obj = new Object();
				obj.name = `door_${scenes[i][j]}`;
				obj.model = Mat4.transform(positions[i][j], rotations[i], 1);
				obj.mesh = await assets.loadMesh("meshes/museum/portal_h.obj");
				obj.frag.textures[0] = await assets.loadTexture("textures/colors/white.png");
				obj.frag.shader = await assets.loadShader("shaders/world/noise.frag.wgsl");
				obj.mask = 1;
				objects.push(obj);

				obj = new Object();
				obj.name = `door_frame_${scenes[i][j]}`;
				obj.model = Mat4.transform(positions[i][j], rotations[i], 1);
				obj.mesh = await assets.loadMesh("meshes/museum/portal_frame.obj");
				obj.collider = await assets.loadCollider("meshes/museum/portal_frame.obj");
				obj.frag.textures[0] = await assets.loadTexture("textures/colors/white.png");
				obj.mask = 2;
				obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
				obj.frag.uniforms = this.phong;
				objects.push(obj);


				let scale = scenes[i][j].length < 8 ? 0.5 : 0.4;
				let font = await assets.loadFont("fonts/noto_outline.fnt");
				let text = generateTextMesh(`:text_${scenes[i][j]}.obj`, font, `${scenes[i][j]}`, scale, "center");

				obj = new Object();
				obj.name = `door_text_${scenes[i][j]}`;
				obj.model = Mat4.transform(positions[i][j], rotations[i], 1).mul(Mat4.translate(new Vec3(0, 3.75, 0.25)));
				obj.mesh = text;
				obj.frag.textures[0] = await assets.loadTexture("fonts/noto_outline.png");
				obj.mask = 3;
				obj.frag.shader = await assets.loadShader("shaders/world/rainbow.frag.wgsl");
				obj.vert.shader = await assets.loadShader("shaders/world/glitch.vert.wgsl");
				obj.vert.config.x = 0.03;
				objects.push(obj);

				let t = new AreaTrigger();
				t.bbox = await assets.loadBbox(`meshes/museum/portal_${["h", "v", "h", "v"][i]}.obj`);
				t.model = Mat4.translate(positions[i][j]);
				t.onEnter = async () => await engine.setScene(await instantiateScene(scenes[i][j], assets));
				triggers.push(t);
			}
		}
		return [objects, triggers];
	}

	async createWindows(assets: Assets): Promise<Object[]> {
		let objects: Object[] = [];
		let textures: TexturePath[][] = [
			new Array(8).fill("").map(() => rndarr(["textures/skybox/pure_clouds.jpg", "textures/skybox/pure_cloudy.jpg", "textures/skybox/pure_stars.jpg"])),
			new Array(8).fill("").map(() => rndarr(["textures/skybox/pure_clouds.jpg", "textures/skybox/pure_cloudy.jpg", "textures/skybox/pure_stars.jpg"])),
			new Array(8).fill("").map(() => rndarr(["textures/skybox/pure_clouds.jpg", "textures/skybox/pure_cloudy.jpg", "textures/skybox/pure_stars.jpg"])),
			new Array(8).fill("").map(() => rndarr(["textures/skybox/pure_clouds.jpg", "textures/skybox/pure_cloudy.jpg", "textures/skybox/pure_stars.jpg"])),
			new Array(16).fill("").map(() => rndarr(["textures/skybox/desert_stars.jpg"])),
		];

		let occupiedPositions = [
			[new Vec3(0, -0.05, -20), new Vec3(-8, -0.05, -20), new Vec3(8, -0.05, -20)],
			[new Vec3(20, -0.05, 0), new Vec3(20, -0.05, -8), new Vec3(20, -0.05, 8)],
			[new Vec3(0, -0.05, 20), new Vec3(8, -0.05, 20), new Vec3(-8, -0.05, 20)],
			[new Vec3(-20, -0.05, 0), new Vec3(-20, -0.05, 8), new Vec3(-20, -0.05, -8)],
			[new Vec3(17, 20, -17), new Vec3(17, 20, 17), new Vec3(-17, 20, 17), new Vec3(-17, 20, -17)],
		];
		let wallDimensions = [
			[new Vec3(-18, 0.5, -20), new Vec3(18, 15, -20)],
			[new Vec3(20, 0.5, -18), new Vec3(20, 15, 18)],
			[new Vec3(-18, 0.5, 20), new Vec3(18, 15, 20)],
			[new Vec3(-20, 0.5, -18), new Vec3(-20, 15, 18)],
			[new Vec3(-15, 20, -18), new Vec3(18, 20, 15)],
		];
		let wallRotations = [
			[new Vec3(0, Math.PI * 0, 0)],
			[new Vec3(0, Math.PI * 1.5, 0)],
			[new Vec3(0, Math.PI * 1, 0)],
			[new Vec3(0, Math.PI * 0.5, 0)],
			[new Vec3(Math.PI * 0.5, 0, 0), new Vec3(Math.PI * 0.5, 0, Math.PI * 0.5)],
		];

		let instances: Map<TexturePath, Mat4[]> = new Map();
		for (let i=0; i<5; i++) {
			for (let texture of textures[i]) {
				let [min, max] = wallDimensions[i];

				let position = rndvec3(min, max);
				let rotation = rndarr(wallRotations[i]);
				let dist = Math.min(...occupiedPositions[i].map(p => p.sub(position).mul(new Vec3(1, i == 4 ? 1 : 0.5, 1)).length()), 100);
				let iterations = 0;

				while (dist < (i == 4 ? 6 : 4) && iterations < 100) {
					position = rndvec3(min, max);
					dist = Math.min(...occupiedPositions[i].map(p => p.sub(position).mul(new Vec3(1, i == 4 ? 1 : 0.5, 1)).length()), 100);
					iterations++;
				}
				if (iterations >= 100) {
					continue;
				}
				occupiedPositions[i].push(position);

				if (!instances.has(texture)) {
					instances.set(texture, []);
				}
				instances.get(texture)?.push(Mat4.transform(position, rotation, 1));

			}
		}
		
		for (let [texture, models] of instances) {
			let obj = new Object();
			obj.name = `windows_${texture}`;
			obj.mesh = await assets.loadMesh("meshes/museum/portal_h.obj");
			obj.frag.textures[0] = await assets.loadTexture(texture);
			obj.frag.shader = await assets.loadShader("shaders/world/skybox.frag.wgsl");
			obj.mask = 1;
			obj.vert.shader = await assets.loadShader("shaders/world/instanced.vert.wgsl");
			obj.vert.uniforms = new InstancedUniforms();
			(obj.vert.uniforms as InstancedUniforms).instanceCount = models.length;
			(obj.vert.uniforms as InstancedUniforms).models = models;
			(obj.vert.uniforms as InstancedUniforms).normals = models.map(m => m.inverse().transpose());
			objects.push(obj);

			obj = new Object();
			obj.name = `window_frames_${texture}`;
			obj.mesh = await assets.loadMesh("meshes/museum/portal_frame.obj");
			obj.frag.textures[0] = await assets.loadTexture("textures/colors/white.png");
			obj.mask = 2;
			obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
			obj.frag.uniforms = this.phong;
			obj.vert.shader = await assets.loadShader("shaders/world/instanced.vert.wgsl");
			obj.vert.uniforms = new InstancedUniforms();
			(obj.vert.uniforms as InstancedUniforms).instanceCount = models.length;
			(obj.vert.uniforms as InstancedUniforms).models = models;
			(obj.vert.uniforms as InstancedUniforms).normals = models.map(m => m.inverse().transpose());
			objects.push(obj);
		}

		return objects;
	}
}