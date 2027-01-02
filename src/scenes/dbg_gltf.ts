import type { Assets } from "../assets/assets";
import { Object } from "../game/object";
import type { Player } from "../game/player";
import { Scene } from "../game/scene";
import { Mat4, Vec2, Vec3 } from "../lib/vec";
import { PhongUniforms } from "../render/uniforms";


export class DebugGltfScene extends Scene {
	constructor() {
		super();

		this.name = "dbg_gltf";
		this.spawnPos = new Vec3(0, 2, 5);

		this.preload = {
			shaders: ["shaders/world/phong.frag.wgsl", "shaders/world/phong_material.frag.wgsl", "shaders/world/base.frag.wgsl", "shaders/world/uv.frag.wgsl", "shaders/world/tangent.frag.wgsl"],
			textures: ["textures/house.jpg"],
			meshes: ["meshes/cube.obj", "meshes/default_cube.obj"],
			gltfs: ["gltfs/test/dbg_gltf.gltf", "gltfs/test/default_cube.gltf"],
		};
	}
	
	async init(assets: Assets) {
		let gltf = await assets.loadGltfScene("gltfs/test/dbg_gltf.gltf");
		console.log(gltf);

		for (let obj of gltf.objects) {
			let phong = new PhongUniforms();
			phong.light = gltf.lights[0];

			obj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
			obj.frag.uniforms = phong;
			this.objects.push(obj);
		}

		let pbrCube = this.getObject("PbrCube")!;
		pbrCube.frag.shader = await assets.loadShader("shaders/world/phong_material.frag.wgsl");
		let pbrMat = gltf.assets.materials.find(m => m.path.includes("Material.001"))!;
		pbrCube.frag.textures = [
			pbrMat.diffuse_map!,
			pbrMat.normal_map!,
			pbrMat.roughness_map!,
			pbrMat.specular_map!,
		];

		let roughSphere = this.getObject("SphereRough")!;
		let roughMat = gltf.assets.materials.find(m => m.path.includes("MaterialRough"))!;
		let roughUni = new PhongUniforms();
		roughUni.light = gltf.lights[0];
		roughUni.material = roughMat;
		roughSphere.frag.uniforms = roughUni;
		roughSphere.color = roughMat.base;

		let shinySphere = this.getObject("SphereShiny")!;
		let shinyMat = gltf.assets.materials.find(m => m.path.includes("MaterialShiny"))!;
		let shinyUni = new PhongUniforms();
		shinyUni.light = gltf.lights[0];
		shinyUni.material = shinyMat;
		shinySphere.frag.uniforms = shinyUni;
		shinySphere.color = shinyMat.base;

		let transSphere = this.getObject("SphereTransparent")!;
		let transMat = gltf.assets.materials.find(m => m.path.includes("MaterialTransparent"))!;
		let transUni = new PhongUniforms();
		transUni.light = gltf.lights[0];
		transUni.material = transMat;
		transSphere.frag.uniforms = transUni;
		transSphere.color = transMat.base;
		transSphere.cull = 1;

		for (let [i, mode] of ["base", "uv", "tangent"].entries()) {
			let offset = new Vec3(-4, 1, 8+4*i);

			let tangentCubeLocal = new Object();
			tangentCubeLocal.name = "TangentCubeLocal" + mode;
			tangentCubeLocal.mesh = await assets.loadMesh("meshes/cube.obj");
			tangentCubeLocal.model = Mat4.translate(offset)
			tangentCubeLocal.frag.shader = await assets.loadShader(`shaders/world/${mode}.frag.wgsl`);
			tangentCubeLocal.frag.textures = [await assets.loadTexture("textures/house.jpg")];
			this.objects.push(tangentCubeLocal);

			offset.x += 4;
			let tangentCubeLocalDefault = new Object();
			tangentCubeLocalDefault.name = "TangentCubeLocalDefault" + mode;
			tangentCubeLocalDefault.mesh = await assets.loadMesh("meshes/default_cube.obj");
			tangentCubeLocalDefault.model = Mat4.translate(offset)
			tangentCubeLocalDefault.frag.shader = await assets.loadShader(`shaders/world/${mode}.frag.wgsl`);
			tangentCubeLocalDefault.frag.textures = [await assets.loadTexture("textures/house.jpg")];
			tangentCubeLocalDefault.uv_scale = new Vec2(4, 4);
			this.objects.push(tangentCubeLocalDefault);

			offset.x += 4;
			let tangentCubeLocalDefaultGltf = new Object();
			tangentCubeLocalDefaultGltf.name = "TangentCubeLocalDefaultGltf" + mode;
			tangentCubeLocalDefaultGltf.mesh = (await assets.loadGltfScene("gltfs/test/default_cube.gltf")).objects[0].mesh;
			tangentCubeLocalDefaultGltf.model = Mat4.translate(offset)
			tangentCubeLocalDefaultGltf.frag.shader = await assets.loadShader(`shaders/world/${mode}.frag.wgsl`);
			tangentCubeLocalDefaultGltf.frag.textures = [await assets.loadTexture("textures/house.jpg")];
			tangentCubeLocalDefaultGltf.uv_scale = new Vec2(4, 4);
			this.objects.push(tangentCubeLocalDefaultGltf);
		}
	}

	async update(time: number, deltaTime: number, player: Player, assets: Assets) {

	}

	async handleInput(keys: Set<string>, cursor: Vec2, cursorChange: Vec2, time: number, deltaTime: number, player: Player, assets: Assets): Promise<void> {
		player.moveWalk(keys, deltaTime, this.objects, this.gravity);
        player.rotate(cursorChange);
	}
}