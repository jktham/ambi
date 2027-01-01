import type { Assets } from "../assets/assets";
import { generateTextMesh } from "../assets/generate";
import { Object } from "../game/object";
import type { Player } from "../game/player";
import { Scene } from "../game/scene";
import { Mat4, Vec2, Vec3 } from "../lib/vec";
import { PhongUniforms, Uniforms } from "../render/uniforms";


export class DebugGltfScene extends Scene {
	constructor() {
		super();

		this.name = "dbg_gltf";
		this.spawnPos = new Vec3(0, 2, 5);

		this.preload = {
			gltfs: ["test/dbg_gltf.gltf"],
		};
	}
	
	async init(assets: Assets) {
		let gltf = await assets.loadGltf("test/dbg_gltf.gltf");
		console.log(gltf);

		for (let obj of gltf.objects) {
			let phong = new PhongUniforms();
			phong.light = gltf.lights[0];

			obj.frag.shader = await assets.loadShader("world/phong.frag.wgsl");
			obj.frag.uniforms = phong;
			this.objects.push(obj);
		}

		let pbrCube = this.getObject("PbrCube")!;
		pbrCube.frag.shader = await assets.loadShader("world/phong_material.frag.wgsl");
		pbrCube.frag.textures = [
			gltf.textures.find(t => t.path.endsWith("brick"))!,
			gltf.textures.find(t => t.path.includes("brick_normal"))!,
			gltf.textures.find(t => t.path.includes("brick_roughness"))!,
			gltf.textures.find(t => t.path.includes("brick_specular"))!,
		];

		for (let [i, mode] of ["base", "uv", "tangent"].entries()) {
			let offset = new Vec3(-4, 1, 8+4*i);

			let tangentCubeLocal = new Object();
			tangentCubeLocal.name = "TangentCubeLocal" + mode;
			tangentCubeLocal.mesh = await assets.loadMesh("cube.obj");
			tangentCubeLocal.model = Mat4.translate(offset)
			tangentCubeLocal.frag.shader = await assets.loadShader(`world/${mode}.frag.wgsl`);
			tangentCubeLocal.frag.uniforms = new Uniforms();
			tangentCubeLocal.frag.textures = [await assets.loadTexture("house.jpg")];
			this.objects.push(tangentCubeLocal);

			offset.x += 4;
			let tangentCubeLocalDefault = new Object();
			tangentCubeLocalDefault.name = "TangentCubeLocalDefault" + mode;
			tangentCubeLocalDefault.mesh = await assets.loadMesh("default_cube.obj");
			tangentCubeLocalDefault.model = Mat4.translate(offset)
			tangentCubeLocalDefault.frag.shader = await assets.loadShader(`world/${mode}.frag.wgsl`);
			tangentCubeLocalDefault.frag.uniforms = new Uniforms();
			tangentCubeLocalDefault.frag.textures = [await assets.loadTexture("house.jpg")];
			tangentCubeLocalDefault.uv_scale = new Vec2(4, 4);
			this.objects.push(tangentCubeLocalDefault);

			offset.x += 4;
			let tangentCubeLocalDefaultGltf = new Object();
			tangentCubeLocalDefaultGltf.name = "TangentCubeLocalDefaultGltf" + mode;
			tangentCubeLocalDefaultGltf.mesh = (await assets.loadGltf("test/default_cube.gltf")).objects[0].mesh;
			tangentCubeLocalDefaultGltf.model = Mat4.translate(offset)
			tangentCubeLocalDefaultGltf.frag.shader = await assets.loadShader(`world/${mode}.frag.wgsl`);
			tangentCubeLocalDefaultGltf.frag.uniforms = new Uniforms();
			tangentCubeLocalDefaultGltf.frag.textures = [await assets.loadTexture("house.jpg")];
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