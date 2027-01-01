import { Scene } from "../game/scene";
import { Object } from "../game/object";
import { PhongUniforms } from "../render/uniforms";
import { Mat4, Vec3, Vec4 } from "../lib/vec";
import type { Player } from "../game/player";
import { type Assets, type Mesh, type Texture } from "../assets/assets";
import { generateCollider } from "../assets/generate";
import { MESH_STRIDE } from "../assets/constants";

export class DebugDynamicScene extends Scene {
	phong = new PhongUniforms();

	constructor() {
		super();

		this.name = "dbg_dynamic";
		this.spawnPos = new Vec3(0, 0, 5);

		this.phong.light.pos = new Vec3(0, 10, 0);

		this.preload = {
			shaders: ["shaders/world/phong.frag.wgsl", "shaders/world/skybox.frag.wgsl"],
			textures: ["textures/default.png"],
			meshes: ["meshes/quad_v.obj", "meshes/cube.obj", "meshes/quad.obj"],
			colliders: ["meshes/quad_v.obj"],
		};
	}
	
	async init(assets: Assets) {
		let dynMeshData = [ // pos, normal, color, uv, tangent
			[ 1.0,  1.0, 0.0], [0.0, 0.0, 1.0], [1.0, 0.0, 0.0, 1.0], [1.0, 1.0], [0.0, 0.0, 0.0],
			[-1.0, -1.0, 0.0], [0.0, 0.0, 1.0], [0.0, 1.0, 0.0, 1.0], [0.0, 0.0], [0.0, 0.0, 0.0],
			[ 1.0, -1.0, 0.0], [0.0, 0.0, 1.0], [0.0, 0.0, 1.0, 1.0], [1.0, 0.0], [0.0, 0.0, 0.0],
			[ 1.0,  1.0, 0.0], [0.0, 0.0, 1.0], [1.0, 0.0, 0.0, 1.0], [1.0, 1.0], [0.0, 0.0, 0.0],
			[-1.0,  1.0, 0.0], [0.0, 0.0, 1.0], [0.0, 0.0, 1.0, 1.0], [0.0, 1.0], [0.0, 0.0, 0.0],
			[-1.0, -1.0, 0.0], [0.0, 0.0, 1.0], [0.0, 1.0, 0.0, 1.0], [0.0, 0.0], [0.0, 0.0, 0.0],
		].flat();

		let dynMesh: Mesh = {
			path: ":dynMesh",
			data: new Float32Array(dynMeshData),
			size: dynMeshData.length / MESH_STRIDE,
			stride: MESH_STRIDE,
		};
		assets.meshes.set(dynMesh.path, dynMesh);

		let dynCollider = generateCollider(":dynCollider", dynMesh.data);
		assets.colliders.set(dynCollider.path, dynCollider);

		let dynTextureData = [
			[1.0, 1.0, 1.0, 1.0], [0.8, 0.8, 0.8, 1.0],
			[0.8, 0.8, 0.8, 1.0], [1.0, 1.0, 1.0, 0.5],
		].flat().map(f => Math.floor(f*255));

		let dynTexture: Texture = {
			path: ":dynTexture",
			data: new Uint8ClampedArray(dynTextureData),
			width: 2,
			height: 2,
		};
		assets.textures.set(dynTexture.path, dynTexture);

		let obj = new Object();
		obj.name = "quad_static";
		obj.model = Mat4.transform(new Vec3(-3, 0, -5), new Vec3(), 1);
		obj.mesh = await assets.loadMesh("meshes/quad_v.obj");
		obj.collider = await assets.loadCollider("meshes/quad_v.obj");
		obj.frag.textures = [await assets.loadTexture("textures/default.png")];
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		this.objects.push(obj);

		obj = new Object();
		obj.name = "quad_dynamic";
		obj.model = Mat4.transform(new Vec3(0, 0, -5), new Vec3(), 1);
		obj.mesh = dynMesh;
		obj.collider = dynCollider;
		obj.frag.textures = [dynTexture];
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
		this.objects.push(obj);

		obj = new Object();
		obj.name = "quad_dynamic_loaded";
		obj.model = Mat4.transform(new Vec3(3, 0, -5), new Vec3(), 1);
		obj.mesh = await assets.loadMesh(":dynMesh");
		obj.collider = await assets.loadCollider(":dynCollider");
		obj.frag.textures = [await assets.loadTexture(":dynTexture")];
		obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
		obj.frag.uniforms = this.phong;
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
		obj.frag.uniforms = this.phong;
		obj.z = 900.0;
		this.objects.push(obj);
	}

	async update(time: number, deltaTime: number, player: Player, assets: Assets) {

	}
}