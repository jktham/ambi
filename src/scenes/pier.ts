import type { Player } from "../game/player";
import { Scene } from "../game/scene";
import { Object } from "../game/object";
import { InstancedUniforms, PostPsxFogUniforms } from "../render/uniforms";
import { Mat4, Vec2, Vec3, Vec4 } from "../lib/vec";
import { rad, rnd, rndvec3 } from "../lib/math";
import type { Assets } from "../assets/assets";

export class PierScene extends Scene {
	constructor() {
		super();

		this.name = "pier";
		this.resolution = new Vec2(320, 180);
		this.spawnPos = new Vec3(8, 1.8, -0.5);
		this.spawnRot = new Vec3(0, rad(90), 0);

		let postUniforms = new PostPsxFogUniforms();
		postUniforms.fog_start = -8.0;
		postUniforms.fog_end = 14.0;
		postUniforms.fog_color = new Vec4(0.60, 0.60, 0.60, 1.0);
		this.post.uniforms = postUniforms;

		this.preload = {
			shaders: ["shaders/post/psx_fog.frag.wgsl", "shaders/world/psx.frag.wgsl", "shaders/world/psx.vert.wgsl", "shaders/world/skybox.frag.wgsl", "shaders/world/psx_instanced.vert.wgsl"],
			textures: ["textures/materials/wood.jpg", "textures/materials/snow.jpg", "textures/materials/ground.jpg", "textures/default.png", "textures/colors/white.png", "textures/materials/cracked.jpg", "textures/materials/metal.jpg"],
			meshes: ["meshes/pier/pier.obj", "meshes/pier/water.obj", "meshes/pier/ground.obj", "meshes/cube.obj", "meshes/pier/snow.obj", "meshes/pier/lantern_post.obj", "meshes/pier/lantern.obj", "meshes/pier/lantern_holder.obj", "meshes/pier/lantern_chain.obj", "meshes/pier/tree_stem.obj", "meshes/pier/tree_top.obj", "meshes/pier/tree_stem.obj", "meshes/pier/schilf.obj"],
			colliders: ["meshes/pier/pier_collider.obj", "meshes/pier/water_collider.obj", "meshes/pier/ground_collider.obj"],
		};
	}

	async constructorAsync(assets: Assets) {
		this.post.shader = await assets.loadShader("shaders/post/psx_fog.frag.wgsl");
	}

	async init(assets: Assets) {
		let pier = new Object();
		pier.name = "pier";
		pier.mesh = await assets.loadMesh("meshes/pier/pier.obj");
		pier.collider = await assets.loadCollider("meshes/pier/pier_collider.obj");
		pier.frag.textures = [await assets.loadTexture("textures/materials/wood.jpg")];
		pier.frag.shader = await assets.loadShader("shaders/world/psx.frag.wgsl");
		pier.vert.shader = await assets.loadShader("shaders/world/psx.vert.wgsl");
		this.objects.push(pier);

		let water = new Object();
		water.name = "water";
		water.mesh = await assets.loadMesh("meshes/pier/water.obj");
		water.collider = await assets.loadCollider("meshes/pier/water_collider.obj");
		water.frag.textures = [await assets.loadTexture("textures/materials/snow.jpg")];
		water.frag.shader = await assets.loadShader("shaders/world/psx.frag.wgsl");
		water.vert.shader = await assets.loadShader("shaders/world/psx.vert.wgsl");
		this.objects.push(water);

		let ground = new Object();
		ground.name = "ground";
		ground.mesh = await assets.loadMesh("meshes/pier/ground.obj");
		ground.collider = await assets.loadCollider("meshes/pier/ground_collider.obj");
		ground.frag.textures = [await assets.loadTexture("textures/materials/ground.jpg")];
		ground.frag.shader = await assets.loadShader("shaders/world/psx.frag.wgsl");
		ground.vert.shader = await assets.loadShader("shaders/world/psx.vert.wgsl");
		this.objects.push(ground);

		let sky = new Object();
		sky.name = "sky";
		sky.model = Mat4.transform(new Vec3(0, 0, 0), new Vec3(0, 0, 0), 100);
		sky.mesh = await assets.loadMesh("meshes/cube.obj");
		sky.frag.textures = [await assets.loadTexture("textures/default.png")];
		sky.frag.shader = await assets.loadShader("shaders/world/skybox.frag.wgsl");
		sky.color = new Vec4(0.1, 0.1, 0.1, 1.0);
		this.objects.push(sky);

		let snow = new Object();
		snow.name = "snow";
		snow.model = Mat4.transform(new Vec3(0, 0, 0), new Vec3(0, 0, 0), 1);
		snow.mesh = await assets.loadMesh("meshes/pier/snow.obj");
		snow.frag.textures = [await assets.loadTexture("textures/colors/white.png")];
		snow.color = new Vec4(0.9, 0.9, 0.9, 1.0);
		snow.frag.shader = await assets.loadShader("shaders/world/psx.frag.wgsl");
		snow.vert.shader = await assets.loadShader("shaders/world/psx_instanced.vert.wgsl");
		
		let snowUniforms = new InstancedUniforms();
		snowUniforms.instanceCount = 1000;
		for (let i=0; i<snowUniforms.instanceCount; i++) {
			let range = 10;
			let model = Mat4.transform(
				rndvec3(Vec3.splat(-range), Vec3.splat(range)), 
				new Vec3(0, Math.PI * Math.random() * 2, 0), 
				1
			);
			snowUniforms.models.push(model);
			snowUniforms.normals.push(model.inverse().transpose());
		}
		snow.vert.uniforms = snowUniforms;
		this.objects.push(snow);

		for (let [i, [post_pos, lamp_pos]] of [
			[new Vec3(-5.15233, 1.72745, -1.73468), new Vec3(-4.99565, 2.98092, -1.03047)],
			[new Vec3(17.801, 2.22152, -6.09387), new Vec3(17.9509, 3.4786, -5.39742)],
			[new Vec3(34.3454, 2.78749, -5.01153), new Vec3(34.4953, 4.04457, -4.31509)],
		].entries()) {
			let lantern_post = new Object();
			lantern_post.name = `lantern_post_${i}`;
			lantern_post.model = Mat4.translate(post_pos);
			lantern_post.mesh = await assets.loadMesh("meshes/pier/lantern_post.obj");
			lantern_post.frag.textures = [await assets.loadTexture("textures/materials/wood.jpg")];
			lantern_post.frag.shader = await assets.loadShader("shaders/world/psx.frag.wgsl");
			lantern_post.vert.shader = await assets.loadShader("shaders/world/psx.vert.wgsl");
			this.objects.push(lantern_post);

			let lantern = new Object();
			lantern.name = `lantern_${i}`;
			lantern.model = Mat4.translate(lamp_pos);
			lantern.tags = ["sway"];
			lantern.mesh = await assets.loadMesh("meshes/pier/lantern.obj");
			lantern.frag.textures = [await assets.loadTexture("textures/materials/cracked.jpg")];
			lantern.color = new Vec4(1.0, 0.9, 0.0, 1.0);
			lantern.mask = 255;
			lantern.frag.shader = await assets.loadShader("shaders/world/psx.frag.wgsl");
			lantern.vert.shader = await assets.loadShader("shaders/world/psx.vert.wgsl");
			this.objects.push(lantern);

			let lantern_holder = new Object();
			lantern_holder.name = `lantern_holder_${i}`;
			lantern_holder.model = Mat4.translate(lamp_pos);
			lantern_holder.tags = ["sway"];
			lantern_holder.mesh = await assets.loadMesh("meshes/pier/lantern_holder.obj");
			lantern_holder.frag.textures = [await assets.loadTexture("textures/materials/metal.jpg")];
			lantern_holder.color = new Vec4(0.2, 0.2, 0.2, 1.0);
			lantern_holder.frag.shader = await assets.loadShader("shaders/world/psx.frag.wgsl");
			lantern_holder.vert.shader = await assets.loadShader("shaders/world/psx.vert.wgsl");
			this.objects.push(lantern_holder);

			let lantern_chain = new Object();
			lantern_chain.name = `lantern_chain_${i}`;
			lantern_chain.model = Mat4.translate(lamp_pos);
			lantern_chain.tags = ["sway"];
			lantern_chain.mesh = await assets.loadMesh("meshes/pier/lantern_chain.obj");
			lantern_chain.frag.textures = [await assets.loadTexture("textures/materials/metal.jpg")];
			lantern_chain.color = new Vec4(0.4, 0.4, 0.4, 1.0);
			lantern_chain.frag.shader = await assets.loadShader("shaders/world/psx.frag.wgsl");
			lantern_chain.vert.shader = await assets.loadShader("shaders/world/psx.vert.wgsl");
			this.objects.push(lantern_chain);
		}

		let tree_models = [];

		for (let i=0; i<100; i++) {
			let offset = new Vec3(30, 1, 0).add(rndvec3().sub(0.5).mul(2).mul(new Vec3(20, 1, 35)));
			if (Math.abs(offset.z + 3) < 3) continue;

			let model = Mat4.transform(offset, new Vec3(0, Math.PI * Math.random() * 2, 0), rnd(0.9, 1.2));
			tree_models.push(model);
		}

		let tree_stem = new Object();
		tree_stem.name = "tree_stem";
		tree_stem.mesh = await assets.loadMesh("meshes/pier/tree_stem.obj");
		tree_stem.frag.textures = [await assets.loadTexture("textures/materials/wood.jpg")];
		tree_stem.color = new Vec4(0.3, 0.3, 0.3, 1.0);
		tree_stem.uv_scale = new Vec2(0.4, 0.4);
		tree_stem.frag.shader = await assets.loadShader("shaders/world/psx.frag.wgsl");
		tree_stem.vert.shader = await assets.loadShader("shaders/world/psx_instanced.vert.wgsl");
		tree_stem.vert.uniforms = new InstancedUniforms();
		(tree_stem.vert.uniforms as InstancedUniforms).instanceCount = tree_models.length;
		(tree_stem.vert.uniforms as InstancedUniforms).models.push(...tree_models);
		(tree_stem.vert.uniforms as InstancedUniforms).normals.push(...tree_models.map(m => m.inverse().transpose()));
		this.objects.push(tree_stem);

		let tree_top = new Object();
		tree_top.name = "tree_top";
		tree_top.mesh = await assets.loadMesh("meshes/pier/tree_top.obj");
		tree_top.frag.textures = [await assets.loadTexture("textures/materials/leaves.jpg")];
		tree_top.color = new Vec4(0.1, 0.15, 0.1, 1.0);
		tree_top.uv_scale = new Vec2(0.4, 0.4);
		tree_top.frag.shader = await assets.loadShader("shaders/world/psx.frag.wgsl");
		tree_top.vert.shader = await assets.loadShader("shaders/world/psx_instanced.vert.wgsl");
		tree_top.vert.uniforms = new InstancedUniforms();
		(tree_top.vert.uniforms as InstancedUniforms).instanceCount = tree_models.length;
		(tree_top.vert.uniforms as InstancedUniforms).models.push(...tree_models);
		(tree_top.vert.uniforms as InstancedUniforms).normals.push(...tree_models.map(m => m.inverse().transpose()));
		this.objects.push(tree_top);

		let schilf = new Object();
		schilf.name = "schilf";
		schilf.mesh = await assets.loadMesh("meshes/pier/schilf.obj");
		schilf.frag.textures = [await assets.loadTexture("textures/materials/leaves.jpg")];
		schilf.color = new Vec4(0.2, 0.15, 0.15, 1.0);
		schilf.uv_scale = new Vec2(0.1, 0.1);
		schilf.frag.shader = await assets.loadShader("shaders/world/psx.frag.wgsl");
		schilf.vert.shader = await assets.loadShader("shaders/world/psx.vert.wgsl");
		this.objects.push(schilf);
	}

	async update(time: number, deltaTime: number, player: Player, assets: Assets) {
		let snow = this.getObject("snow")!;
		let snowUniforms = snow.vert.uniforms as InstancedUniforms;
		for (let i=0; i<snowUniforms.instanceCount; i++) {
			let model = snowUniforms.models[i];
			let fall = Mat4.translate(new Vec3(0, -0.2 * deltaTime, 0.1 * deltaTime));
			model = model.mul(fall);
			if (model.mulVec(new Vec3()).y < -2) {
				model = model.mul(Mat4.translate(new Vec3(0, 10, -5)));
			}

			let pos = model.translation();
			if (player.position.sub(pos).length() > 10.0) {
				let range = 10;
				model = Mat4.transform(
					player.position.add(rndvec3(Vec3.splat(-range), Vec3.splat(range))), 
					new Vec3(0, Math.PI * Math.random() * 2, 0), 
					1
				);
			}

			snowUniforms.models[i] = model;
			snowUniforms.normals[i] = model.inverse().transpose();
		}
		snow.update = true;

		for (let obj of this.getObjects("sway")!) {
			let origin = obj.model.translation();
			let sway = new Vec3(Math.sin(time*0.5)*0.08, Math.cos(time*0.2)*0.5, 0);
			obj.model = Mat4.transform(origin, sway, 1);
			obj.update = true;
		}
	}

	async handleInput(keys: Set<string>, cursor: Vec2, cursorChange: Vec2, time: number, deltaTime: number, player: Player, assets: Assets) {
        player.moveWalk(keys, deltaTime, this.objects, this.gravity);
        player.rotate(cursorChange);
	}
}
