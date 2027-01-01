import type { Assets } from "../assets/assets";
import type { Player } from "../game/player";
import { Scene } from "../game/scene";
import { Vec2, Vec3 } from "../lib/vec";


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
	}

	async update(time: number, deltaTime: number, player: Player, assets: Assets) {

	}

	async handleInput(keys: Set<string>, cursor: Vec2, cursorChange: Vec2, time: number, deltaTime: number, player: Player, assets: Assets): Promise<void> {
		player.moveWalk(keys, deltaTime, this.objects, this.gravity);
        player.rotate(cursorChange);
	}
}