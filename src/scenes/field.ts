import type { Player } from "../game/player";
import { Scene } from "../game/scene";
import { Object } from "../game/object";
import { InstancedUniforms, PostPsxFogUniforms } from "../render/uniforms";
import { rad, rnd } from "../lib/math";
import { Mat4, Vec2, Vec3, Vec4 } from "../lib/vec";
import type { Assets } from "../assets/assets";

export class FieldScene extends Scene {
	CHUNK_SIZE = 30.0;
	GRASS_COUNT = 1000;
	grassOrigins: Mat4[] = [];
	grassModels: Mat4[] = [];
	grassSwayOffsets: number[] = [];
	grassSwaySpeeds: number[] = [];
	grassSwayScales: number[] = [];

	constructor() {
		super();

		this.name = "field";
		this.resolution = new Vec2(320, 180);
		this.spawnPos = new Vec3(0, 2, 1);
		this.spawnRot = new Vec3(0, rad(90), 0);

		this.params.set("CHUNK_SIZE", ["number", "reload"]);
		this.params.set("GRASS_COUNT", ["number", "reload"]);

		// always initialize postuniforms in constructor, important for override reset
		let postUniforms = new PostPsxFogUniforms();
		postUniforms.fog_start = -5.0;
		postUniforms.fog_end = 12.0;
		postUniforms.fog_color = new Vec4(0.20, 0.20, 0.20, 1.0);
		postUniforms.glow_samples = 0;
		this.post.uniforms = postUniforms;

		this.preload = {
			shaders: ["shaders/post/psx_fog.frag.wgsl", "shaders/world/psx.frag.wgsl", "shaders/world/psx.vert.wgsl", "shaders/world/skybox.frag.wgsl", "shaders/world/psx_instanced.vert.wgsl"],
			textures: ["textures/materials/ground.jpg", "textures/default.png", "textures/materials/leaves.jpg"],
			meshes: ["meshes/field/ground.obj", "meshes/cube.obj", "meshes/field/grass.obj"],
		};
	}

	async constructorAsync(assets: Assets) {
		this.post.shader = await assets.loadShader("shaders/post/psx_fog.frag.wgsl");
	}

	reset() {
		this.objects = [];
		this.triggers = [];
		this.grassOrigins = [];
		this.grassModels = [];
		this.grassSwayOffsets = [];
		this.grassSwaySpeeds = [];
		this.grassSwayScales = [];
	}

	async init(assets: Assets) {
		for (let chunkOffset of [new Vec2(-1, -1), new Vec2(-1, 1), new Vec2(1, -1), new Vec2(1, 1)]) {
			let ground = new Object();;
			ground.name = `ground_${chunkOffset.x}_${chunkOffset.y}`;
			ground.mesh = await assets.loadMesh("meshes/field/ground.obj");
			ground.collider = await assets.loadCollider("meshes/quad.obj");
			ground.frag.textures = [await assets.loadTexture("textures/materials/ground.jpg")];
			ground.frag.shader = await assets.loadShader("shaders/world/psx.frag.wgsl");
			ground.vert.shader = await assets.loadShader("shaders/world/psx.vert.wgsl");
			ground.model = Mat4.transform(
				new Vec3(chunkOffset.x * this.CHUNK_SIZE/2, 0, chunkOffset.y * this.CHUNK_SIZE/2), 
				new Vec3(0, 0, 0), 
				this.CHUNK_SIZE
			);
			this.objects.push(ground);
		}

		let sky = new Object();
		sky.name = "sky";
		sky.model = Mat4.transform(new Vec3(0, 0, 0), new Vec3(0, 0, 0), 100);
		sky.mesh = await assets.loadMesh("meshes/cube.obj");
		sky.frag.textures = [await assets.loadTexture("textures/default.png")];
		sky.frag.shader = await assets.loadShader("shaders/world/skybox.frag.wgsl");
		sky.color = new Vec4(0.1, 0.1, 0.1, 1.0);
		this.objects.push(sky);

		for (let i=0; i<this.GRASS_COUNT; i++) {
			let origin = Mat4.transform(
				new Vec3(rnd(-this.CHUNK_SIZE/2, this.CHUNK_SIZE/2), 0, rnd(-this.CHUNK_SIZE/2, this.CHUNK_SIZE/2)), 
				new Vec3(0, rnd(0, Math.PI * 2), rnd(0, Math.PI * 0.2)), 
				rnd(0.8, 1.6)
			);
			this.grassOrigins.push(origin);
			this.grassModels.push(origin);
			this.grassSwayOffsets.push(rnd(0, Math.PI * 2.0));
			this.grassSwaySpeeds.push(rnd(0.3, 1.5));
			this.grassSwayScales.push(rnd(0.1, Math.PI * 0.1));
		}

		for (let chunkOffset of [new Vec2(-1, -1), new Vec2(-1, 1), new Vec2(1, -1), new Vec2(1, 1)]) {
			let grass = new Object();
			grass.name = `grass_${chunkOffset.x}_${chunkOffset.y}`;
			grass.tags = ["grass"];
			grass.model = Mat4.translate(new Vec3(chunkOffset.x * this.CHUNK_SIZE/2, 0, chunkOffset.y * this.CHUNK_SIZE/2));
			grass.color = new Vec4(0.6, 0.6, 0.6, 1.0);
			grass.mesh = await assets.loadMesh("meshes/field/grass.obj");
			grass.frag.textures = [await assets.loadTexture("textures/materials/leaves.jpg")];
			grass.frag.shader = await assets.loadShader("shaders/world/psx.frag.wgsl");
			grass.vert.shader = await assets.loadShader("shaders/world/psx_instanced.vert.wgsl");

			let grassUniforms = new InstancedUniforms();
			grassUniforms.instanceCount = this.GRASS_COUNT;
			
			for (let i=0; i<this.GRASS_COUNT; i++) {
				grassUniforms.models.push(this.grassModels[i]);
				grassUniforms.normals.push(this.grassModels[i].inverse().transpose());
			}
			grass.vert.uniforms = grassUniforms;
			this.objects.push(grass);
		}
	}

	async update(time: number, deltaTime: number, player: Player, assets: Assets) {
		for (let i=0; i<this.GRASS_COUNT; i++) {
			let sway = Mat4.rotateIntrinsic(new Vec3(0, 0, Math.sin(this.grassSwaySpeeds[i] * time + this.grassSwayOffsets[i]) * this.grassSwayScales[i]));
			this.grassModels[i] = this.grassOrigins[i].mul(sway);
		}

		let grass = this.getObjects("grass")!;
		for (let g of grass) {
			let grassUniforms = g.vert.uniforms as InstancedUniforms;
			for (let i=0; i<this.GRASS_COUNT; i++) {
				grassUniforms.models[i] = this.grassModels[i];
				// grassUniforms.normals[i] = this.grassModels[i].inverse().transpose();
			}
			g.update = true;
		}

		if (player.position.x > this.CHUNK_SIZE/2) player.position.x -= this.CHUNK_SIZE;
		if (player.position.x < -this.CHUNK_SIZE/2) player.position.x += this.CHUNK_SIZE;
		if (player.position.z > this.CHUNK_SIZE/2) player.position.z -= this.CHUNK_SIZE;
		if (player.position.z < -this.CHUNK_SIZE/2) player.position.z += this.CHUNK_SIZE;
	}

	async handleInput(keys: Set<string>, cursor: Vec2, cursorChange: Vec2, time: number, deltaTime: number, player: Player, assets: Assets) {
        player.moveWalk(keys, deltaTime, this.objects, this.gravity);
        player.rotate(cursorChange);
	}
}
