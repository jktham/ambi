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
			shaders: ["shaders/world/phong_material.frag.wgsl", "shaders/world/skybox.frag.wgsl", "shaders/world/phong.frag.wgsl"],
			textures: ["textures/materials/brick.jpg", "textures/colors/blue.png", "textures/colors/gray.png", "textures/materials/brick_normal.jpg", "textures/materials/brick_roughness.jpg", "textures/materials/brick_specular.jpg", "textures/house.jpg", "textures/test_roughness.png", "textures/test_specular.png", "textures/default.png"],
			meshes: ["meshes/test_mat.obj", "meshes/cube.obj", "meshes/quad.obj"],
			materials: ["meshes/test_mat.mtl"],
		};
	}
	
	async init(assets: Assets) {
		let obj = new Object();
		obj.name = "test_mat_blue_normal";
		obj.tags = ["circleLight"];
		obj.model = Mat4.transform(new Vec3(-4.5, 0, 0), new Vec3(), 1);
		obj.mesh = await assets.loadMesh("meshes/test_mat.obj");
		obj.frag.textures = [
			await assets.loadTexture("textures/materials/brick.jpg"), 
			await assets.loadTexture("textures/colors/blue.png"), 
			await assets.loadTexture("textures/colors/gray.png"), 
			await assets.loadTexture("textures/colors/gray.png")
		];
		obj.frag.shader = await assets.loadShader("shaders/world/phong_material.frag.wgsl");
		obj.frag.uniforms = new PhongUniforms();
		(obj.frag.uniforms as PhongUniforms).material.specular = Vec3.splat(0.6);
		this.objects.push(obj);

		obj = new Object();
		obj.name = "test_mat_brick_normal";
		obj.tags = ["circleLight"];
		obj.model = Mat4.transform(new Vec3(-1.5, 0, 0), new Vec3(), 1);
		obj.mesh = await assets.loadMesh("meshes/test_mat.obj");
		obj.frag.textures = [
			await assets.loadTexture("textures/materials/brick.jpg"), 
			await assets.loadTexture("textures/materials/brick_normal.jpg"), 
			await assets.loadTexture("textures/colors/gray.png"), 
			await assets.loadTexture("textures/colors/gray.png")
		];
		obj.frag.shader = await assets.loadShader("shaders/world/phong_material.frag.wgsl");
		obj.frag.uniforms = new PhongUniforms();
		(obj.frag.uniforms as PhongUniforms).material.specular = Vec3.splat(0.6);
		this.objects.push(obj);

		let material = await assets.loadMaterial("meshes/test_mat.mtl");

		obj = new Object();
		obj.name = "test_mat_material";
		obj.tags = ["circleLight"];
		obj.model = Mat4.transform(new Vec3(1.5, 0, 0), new Vec3(), 1);
		obj.mesh = await assets.loadMesh("meshes/test_mat.obj");
		obj.frag.textures = [
			await assets.loadTexture(material.diffuse_map!), 
			await assets.loadTexture(material.normal_map!), 
			await assets.loadTexture(material.roughness_map!), 
			await assets.loadTexture(material.specular_map!)
		];
		obj.frag.shader = await assets.loadShader("shaders/world/phong_material.frag.wgsl");
		obj.frag.uniforms = new PhongUniforms();
		(obj.frag.uniforms as PhongUniforms).material.specular = Vec3.splat(0.6);
		this.objects.push(obj);

		obj = new Object();
		obj.name = "test_mat_house";
		obj.tags = ["circleLight"];
		obj.model = Mat4.transform(new Vec3(4.5, 0, 0), new Vec3(), 1);
		obj.mesh = await assets.loadMesh("meshes/test_mat.obj");
		obj.frag.textures = [
			await assets.loadTexture("textures/house.jpg"), 
			await assets.loadTexture("textures/materials/brick_normal.jpg"), 
			await assets.loadTexture("textures/test_roughness.png"), 
			await assets.loadTexture("textures/test_specular.png")
		];
		obj.frag.shader = await assets.loadShader("shaders/world/phong_material.frag.wgsl");
		obj.frag.uniforms = new PhongUniforms();
		(obj.frag.uniforms as PhongUniforms).material.specular = Vec3.splat(0.6);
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