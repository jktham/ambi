import { Scene } from "../game/scene";
import { Object } from "../game/object";
import { PhongUniforms } from "../render/uniforms";
import { Mat4, Vec3, Vec4 } from "../lib/vec";
import type { Player } from "../game/player";
import type { Assets } from "../assets/assets";

export class DebugMaterialScene extends Scene {
	constructor() {
		super();

		this.name = "dbg_material";
		this.spawnPos = new Vec3(0, 0, 5);

		this.preload = {
			shaders: ["world/phong_material.frag.wgsl", "world/skybox.frag.wgsl", "world/phong.frag.wgsl"],
			textures: ["materials/brick.jpg", "colors/blue.png", "colors/gray.png", "materials/brick_normal.jpg", "materials/brick_roughness.jpg", "materials/brick_specular.jpg", "house.jpg", "test_roughness.png", "test_specular.png", "default.png"],
			meshes: ["test_mat.obj", "cube.obj", "quad.obj"],
			materials: ["test_mat.mtl"],
		};
	}
	
	async init(assets: Assets) {
		let obj = new Object();
		obj.name = "test_mat_blue_normal";
		obj.tags = ["circleLight"];
		obj.model = Mat4.transform(new Vec3(-4.5, 0, 0), new Vec3(), 1);
		obj.mesh = await assets.loadMesh("test_mat.obj");
		obj.frag.textures = [
			await assets.loadTexture("materials/brick.jpg"), 
			await assets.loadTexture("colors/blue.png"), 
			await assets.loadTexture("colors/gray.png"), 
			await assets.loadTexture("colors/gray.png")
		];
		obj.frag.shader = await assets.loadShader("world/phong_material.frag.wgsl");
		obj.frag.uniforms = new PhongUniforms();
		(obj.frag.uniforms as PhongUniforms).material.specular = Vec3.splat(0.6);
		this.objects.push(obj);

		obj = new Object();
		obj.name = "test_mat_brick_normal";
		obj.tags = ["circleLight"];
		obj.model = Mat4.transform(new Vec3(-1.5, 0, 0), new Vec3(), 1);
		obj.mesh = await assets.loadMesh("test_mat.obj");
		obj.frag.textures = [
			await assets.loadTexture("materials/brick.jpg"), 
			await assets.loadTexture("materials/brick_normal.jpg"), 
			await assets.loadTexture("colors/gray.png"), 
			await assets.loadTexture("colors/gray.png")
		];
		obj.frag.shader = await assets.loadShader("world/phong_material.frag.wgsl");
		obj.frag.uniforms = new PhongUniforms();
		(obj.frag.uniforms as PhongUniforms).material.specular = Vec3.splat(0.6);
		this.objects.push(obj);

		let material = await assets.loadMaterial("test_mat.mtl");

		obj = new Object();
		obj.name = "test_mat_material";
		obj.tags = ["circleLight"];
		obj.model = Mat4.transform(new Vec3(1.5, 0, 0), new Vec3(), 1);
		obj.mesh = await assets.loadMesh("test_mat.obj");
		obj.frag.textures = [
			await assets.loadTexture(material.diffuse_map!), 
			await assets.loadTexture(material.normal_map!), 
			await assets.loadTexture(material.roughness_map!), 
			await assets.loadTexture(material.specular_map!)
		];
		obj.frag.shader = await assets.loadShader("world/phong_material.frag.wgsl");
		obj.frag.uniforms = new PhongUniforms();
		(obj.frag.uniforms as PhongUniforms).material.specular = Vec3.splat(0.6);
		this.objects.push(obj);

		obj = new Object();
		obj.name = "test_mat_house";
		obj.tags = ["circleLight"];
		obj.model = Mat4.transform(new Vec3(4.5, 0, 0), new Vec3(), 1);
		obj.mesh = await assets.loadMesh("test_mat.obj");
		obj.frag.textures = [
			await assets.loadTexture("house.jpg"), 
			await assets.loadTexture("materials/brick_normal.jpg"), 
			await assets.loadTexture("test_roughness.png"), 
			await assets.loadTexture("test_specular.png")
		];
		obj.frag.shader = await assets.loadShader("world/phong_material.frag.wgsl");
		obj.frag.uniforms = new PhongUniforms();
		(obj.frag.uniforms as PhongUniforms).material.specular = Vec3.splat(0.6);
		this.objects.push(obj);


		obj = new Object();
		obj.name = "skybox";
		obj.model = Mat4.transform(new Vec3(0, -5, 0), new Vec3(), 20);
		obj.mesh = await assets.loadMesh("cube.obj");
		obj.frag.textures = [await assets.loadTexture("default.png")];
		obj.color = new Vec4(0.8, 0.8, 0.8, 1.0);
		obj.frag.shader = await assets.loadShader("world/skybox.frag.wgsl");
		obj.z = 1000.0;
		this.objects.push(obj);

		obj = new Object();
		obj.name = "floor";
		obj.model = Mat4.transform(new Vec3(0, -5, 0), new Vec3(), 10);
		obj.mesh = await assets.loadMesh("quad.obj");
		obj.frag.textures = [await assets.loadTexture("default.png")];
		obj.color = new Vec4(0.8, 0.8, 0.8, 1.0);
		obj.frag.shader = await assets.loadShader("world/phong.frag.wgsl");
		obj.frag.uniforms = new PhongUniforms();
		obj.z = 900.0;
		this.objects.push(obj);
	}

	async update(time: number, deltaTime: number, player: Player, assets: Assets) {
		let lightOffset = new Vec3(2*Math.cos(time/2), 2, 2*Math.sin(time/2));
		
		for (let obj of this.getObjects("circleLight")) {
			(obj.frag.uniforms as PhongUniforms).light.pos = obj.model.translation().add(lightOffset);
			obj.update = true;
		}

	}
}